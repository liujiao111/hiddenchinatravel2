import { createHmac, timingSafeEqual } from "node:crypto";
import { sanitizeR2Filename, isR2Uuid } from "./r2-storage-policy";

export const CHUNK_BYTES = 2 * 1024 * 1024;
export const MAX_FILE_JSON = 2_810_000;
export const IMAGE_TYPES = ["image/jpeg","image/png","image/webp","image/avif"];
export const ATTACHMENT_TYPES = [...IMAGE_TYPES,"application/pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","text/plain","text/csv"];
export const extensions: Record<string,string> = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif","application/pdf":"pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document":"docx","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"xlsx","text/plain":"txt","text/csv":"csv"};
export class CrmFileError extends Error {}
export const MEDIA_PRESETS={standard:{edge:1600,target:200*1024,ceiling:250*1024,minEdge:800},high:{edge:2400,target:400*1024,ceiling:500*1024,minEdge:1200},small:{edge:1000,target:80*1024,ceiling:120*1024,minEdge:480}} as const;
export type MediaPreset=keyof typeof MEDIA_PRESETS|"original";
// Public object keys are immutable; reserve p1 for application-managed paths.
export function validateMediaFolder(value:unknown):string{
  if(value===undefined||value==="")return "";
  if(typeof value!=="string"||Buffer.byteLength(value,"utf8")>400)throw new CrmFileError("文件夹路径过长或无效");
  const segments=value.replace(/\/$/,"").split("/");
  if(segments.length>10||segments.some(s=>!s||s!==s.trim()||s.length>80||!/^[\p{L}\p{N}_]/u.test(s)||!/^[-\p{L}\p{M}\p{N}_. ]+$/u.test(s)||s==="."||s===".."))throw new CrmFileError("文件夹路径无效：请使用字母、数字、中文、空格、下划线或短横线");
  if(segments[0].toLowerCase()==="p1")throw new CrmFileError("p1 是系统目录，请选择业务文件夹");
  return segments.join("/");
}
export type FileTicket = {id:string; actor:string; kind:"media"|"attachment"; leadId:string|null; name:string; type:string; size:number; sha256:string; category:string; alt:string; expires:number; namespace:string;folder?:string;mediaPreset?:MediaPreset};
export function validateFileInput(data:Record<string,unknown>) {
  const kind=data.kind;
  if(kind!=="media"&&kind!=="attachment")throw new CrmFileError("文件用途无效");
  const leadId=kind==="attachment"&&isR2Uuid(data.leadId)?data.leadId.toLowerCase():null;
  if(kind==="attachment"&&!leadId)throw new CrmFileError("请选择客户或订单");
  const name=sanitizeR2Filename(data.name),type=typeof data.type==="string"?data.type:"",size=Number(data.size);
  if(!(kind==="media"?IMAGE_TYPES:ATTACHMENT_TYPES).includes(type))throw new CrmFileError("不支持的文件格式");
  if(!Number.isSafeInteger(size)||size<=0||size>(type.startsWith("image/")?20:50)*1024*1024)throw new CrmFileError("图片最多20MB，文档最多50MB");
  if(typeof data.sha256!=="string"||!/^[0-9a-f]{64}$/.test(data.sha256))throw new CrmFileError("文件校验信息无效");
  const category=typeof data.category==="string"?data.category.trim().slice(0,60):"";
  if(kind==="attachment"&&!["general","finance"].includes(category))throw new CrmFileError("请选择附件权限");
  const alt=kind==="media"&&typeof data.alt==="string"?data.alt.trim().slice(0,250):"";
  const folder=kind==="media"?validateMediaFolder(data.folder):"";
  const mediaPreset=kind==="media"&&data.mediaPreset!==undefined?data.mediaPreset:undefined;
  if(mediaPreset!==undefined&&(typeof mediaPreset!=="string"||(mediaPreset!=="original"&&!Object.hasOwn(MEDIA_PRESETS,mediaPreset))))throw new CrmFileError("图片压缩模式无效");
  if(kind==="attachment"&&(data.folder!==undefined||data.mediaPreset!==undefined))throw new CrmFileError("附件不能设置公开文件夹");
  return {kind,leadId,name,type,size,sha256:data.sha256,category,alt,...(folder?{folder}:{}),...(mediaPreset?{mediaPreset:mediaPreset as MediaPreset}:{})} as const;
}
export function signTicket(t:FileTicket,secret:string){
  const payload=Buffer.from(JSON.stringify(t)).toString("base64url");
  return payload+"."+createHmac("sha256",secret).update("crm-file-v1:"+payload).digest("base64url");
}
export function readTicket(value:unknown,secret:string,actor:string,namespace:string,now=Date.now()):FileTicket{
  if(typeof value!=="string"||value.length>4000)throw new CrmFileError("上传凭据无效");
  const [p,s,...rest]=value.split(".");
  if(!p||!s||rest.length)throw new CrmFileError("上传凭据无效");
  const expected=createHmac("sha256",secret).update("crm-file-v1:"+p).digest();
  const got=Buffer.from(s,"base64url");
  if(got.length!==expected.length||!timingSafeEqual(got,expected))throw new CrmFileError("上传凭据无效");
  let t:FileTicket;
  try{t=JSON.parse(Buffer.from(p,"base64url").toString());}catch{throw new CrmFileError("上传凭据无效");}
  if(t.actor!==actor||t.namespace!==namespace||!Number.isFinite(t.expires)||t.expires<now||!isR2Uuid(t.id))throw new CrmFileError("上传凭据已失效，请重新选择文件");
  return t;
}
export function expectedChunkSize(t:FileTicket,index:unknown){
  if(typeof index!=="number"||!Number.isInteger(index)||index<0||index>=Math.ceil(t.size/CHUNK_BYTES))throw new CrmFileError("文件分片无效");
  return Math.min(CHUNK_BYTES,t.size-index*CHUNK_BYTES);
}
export function checkChunk(t:FileTicket,index:unknown,data:unknown){
  const size=expectedChunkSize(t,index);
  if(typeof data!=="string"||data.length!==4*Math.ceil(size/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))throw new CrmFileError("文件分片大小无效");
  const bytes=Buffer.from(data,"base64");
  if(bytes.length!==size)throw new CrmFileError("文件分片大小无效");
  return bytes;
}
export function validateDocument(bytes:Buffer,type:string){
  if(type==="application/pdf")return bytes.subarray(0,5).toString()==="%PDF-"&&bytes.subarray(-2048).includes(Buffer.from("%%EOF"));
  if(type==="text/plain"||type==="text/csv"){try{return !bytes.includes(0)&&!!new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{return false;}}
  // Check ZIP central-directory structure and the expected OOXML package entries.
  if(type.endsWith("document")||type.endsWith("sheet")){
    const start=Math.max(0,bytes.length-65557);let end=-1;
    for(let i=bytes.length-22;i>=start;i--)if(bytes.readUInt32LE(i)===0x06054b50&&i+22+bytes.readUInt16LE(i+20)===bytes.length){end=i;break;}
    if(end<0||bytes.readUInt16LE(end+4)!==0||bytes.readUInt16LE(end+6)!==0)return false;
    const count=bytes.readUInt16LE(end+10),length=bytes.readUInt32LE(end+12),offset=bytes.readUInt32LE(end+16);
    if(!count||count>10000||offset+length!==end)return false;
    const names=new Set<string>();let pos=offset,total=0;
    for(let n=0;n<count;n++){
      if(pos+46>end||bytes.readUInt32LE(pos)!==0x02014b50)return false;
      const nameLength=bytes.readUInt16LE(pos+28),next=pos+46+nameLength+bytes.readUInt16LE(pos+30)+bytes.readUInt16LE(pos+32);
      if(next>end||!nameLength||(bytes.readUInt16LE(pos+8)&1))return false;
      total+=bytes.readUInt32LE(pos+24);if(total>250*1024*1024)return false;
      const name=bytes.subarray(pos+46,pos+46+nameLength).toString("utf8");
      if(name.includes("..")||name.startsWith("/")||name.includes("\\")||/vbaProject|activeX|embeddings\//i.test(name)||names.has(name))return false;
      names.add(name);pos=next;
    }
    return pos===end&&names.has("[Content_Types].xml")&&names.has("_rels/.rels")&&names.has(type.endsWith("document")?"word/document.xml":"xl/workbook.xml");
  }
  return false;
}

