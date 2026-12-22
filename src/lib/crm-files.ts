import { createHash, randomUUID } from "node:crypto";
import { GetObjectCommand, PutObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { getR2Client,getR2BucketName,getR2PublicUrl,createR2PrivateDownloadUrl,deleteR2Object } from "./r2-storage";
import { buildR2ObjectKey,isR2Uuid } from "./r2-storage-policy";
import { CHUNK_BYTES,CrmFileError,validateFileInput,signTicket,readTicket,checkChunk,validateDocument,extensions,validateMediaFolder,MEDIA_PRESETS,type MediaPreset,type FileTicket } from "./crm-files-policy";

type Context={actor:string;admin:boolean;finance:boolean;secret:string;allowedLead:(id:string)=>Promise<unknown>};
type Manifest={id:string;kind:FileTicket["kind"];leadId:string|null;name:string;type:string;size:number;originalSize:number;category:string;alt:string;actor:string;createdAt:string;key:string;folder?:string;mediaPreset?:MediaPreset;width?:number;height?:number};
const namespace=()=>process.env.VERCEL_ENV==="production"?"p1/production":process.env.VERCEL_ENV==="preview"?"p1/preview":"p1/development";
const bucket=()=>getR2BucketName("private");
const s3=()=>getR2Client("private");
const prefix=(kind:FileTicket["kind"],leadId:string|null)=>namespace()+"/index/"+(kind==="media"?"media/":"attachments/"+leadId+"/");
const manifestKey=(kind:FileTicket["kind"],leadId:string|null,id:string)=>prefix(kind,leadId)+id+".json";
const chunkKey=(t:FileTicket,n:number)=>namespace()+"/staging/"+t.id+"/"+n;
async function authorize(ctx:Context,kind:unknown,leadId:unknown,category?:unknown){
  if(kind==="media"){if(!ctx.admin)throw new CrmFileError("仅管理员可管理媒体库");return;}
  if(kind!=="attachment"||!isR2Uuid(leadId)||!await ctx.allowedLead(leadId))throw new CrmFileError("没有该客户附件权限");
  if(category==="finance"&&!ctx.finance)throw new CrmFileError("没有财务附件权限");
}
async function putPrivate(key:string,body:Buffer,type="application/octet-stream"){
  await s3().send(new PutObjectCommand({Bucket:bucket(),Key:key,Body:body,ContentType:type,CacheControl:"private, no-store"}));
}
async function readPrivate(key:string,limit:number){
  const r=await s3().send(new GetObjectCommand({Bucket:bucket(),Key:key}));
  if(!r.Body||!r.ContentLength||r.ContentLength>limit){(r.Body as {destroy?:()=>void}|undefined)?.destroy?.();throw new CrmFileError("文件大小异常");}
  const chunks:Buffer[]=[];let size=0;
  for await(const chunk of r.Body as AsyncIterable<Uint8Array>){size+=chunk.length;if(size>limit)throw new CrmFileError("文件大小异常");chunks.push(Buffer.from(chunk));}
  return Buffer.concat(chunks,size);
}
async function readManifest(key:string):Promise<Manifest|null>{
  try{return JSON.parse((await readPrivate(key,8192)).toString()) as Manifest;}
  catch(e){if((e as {$metadata?:{httpStatusCode?:number}}).$metadata?.httpStatusCode===404)return null;throw e;}
}
function view(m:Manifest){
  return {id:m.id,name:m.name,type:m.type,size:m.size,originalSize:m.originalSize,category:m.category,alt:m.alt,actor:m.actor,createdAt:m.createdAt,folder:m.folder??"",mediaPreset:m.mediaPreset,width:m.width,height:m.height,url:m.kind==="media"?getR2PublicUrl(m.key):null};
}
async function cleanup(t:FileTicket){
  await Promise.allSettled(Array.from({length:Math.ceil(t.size/CHUNK_BYTES)},(_,i)=>deleteR2Object("private",chunkKey(t,i))));
}
async function imageBytes(bytes:Buffer,type:string,compress:boolean,preset?:MediaPreset){
  const source=sharp(bytes,{limitInputPixels:40_000_000,failOn:"warning"});
  const meta=await source.metadata();
  const expected=type==="image/avif"?"heif":type.slice(6);
  if(meta.format!==expected||(type==="image/avif"&&meta.compression!=="av1")||!meta.width||!meta.height||(meta.pages??1)>1)throw new CrmFileError("图片格式不符或为动图");
  if(compress&&preset==="original"){
    // Decode for integrity and pixel-limit validation without writing a new image.
    await source.stats();
    return {bytes,width:meta.width,height:meta.height};
  }
  if(compress&&preset&&preset!=="original"){
    const config=MEDIA_PRESETS[preset];let edge:number=config.edge;
    // Decode once; resize from the decoded buffer; keep the original out of permanent storage.
    const resized=await source.rotate().resize({width:edge,height:edge,fit:"inside",withoutEnlargement:true}).raw().toBuffer({resolveWithObject:true});
    let last: {data:Buffer;info:{width:number;height:number}}|undefined;
    for(let attempt=0;attempt<5;attempt++){
      for(const quality of [82,70,58]){
        const output=await sharp(resized.data,{raw:{width:resized.info.width,height:resized.info.height,channels:resized.info.channels}}).resize({width:edge,height:edge,fit:"inside",withoutEnlargement:true}).webp({quality,alphaQuality:75}).toBuffer({resolveWithObject:true});
        if(!last||output.data.length<last.data.length)last=output;
        if(output.data.length<=config.target)return {bytes:output.data,width:output.info.width,height:output.info.height};
      }
      if(edge<=config.minEdge)break;
      edge=Math.max(config.minEdge,Math.floor(edge*0.8));
    }
    if(last&&last.data.length<=config.ceiling)return {bytes:last.data,width:last.info.width,height:last.info.height};
    throw new CrmFileError("图片无法在画质限制内达到目标大小，请选其他压缩模式或缩小原图");
  }
  const output=await source.rotate().resize({width:compress?2400:1,height:compress?2400:1,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer({resolveWithObject:true});
  return {bytes:compress?output.data:bytes,width:compress?output.info.width:meta.width,height:compress?output.info.height:meta.height};
}
export async function handleCrmFiles(data:Record<string,unknown>,ctx:Context){
  const action=data.action;
  if(action==="files_folders"){
    await authorize(ctx,"media",null);
    const folder=validateMediaFolder(data.folder),base=folder?folder+"/":"";
    // Read existing public folder names only; preview writes still stay under p1/preview.
    const folders=new Set<string>();let continuation:string|undefined;
    for(let page=0;page<5;page++){
      const response=await getR2Client("public").send(new ListObjectsV2Command({Bucket:getR2BucketName("public"),Prefix:base,Delimiter:"/",MaxKeys:1000,ContinuationToken:continuation}));
      for(const entry of response.CommonPrefixes??[]){const path=entry.Prefix?.replace(/\/$/,"");if(!path||!path.startsWith(base))continue;try{folders.add(validateMediaFolder(path));}catch{/* Ignore reserved or unsupported legacy keys. */}}
      continuation=response.NextContinuationToken;if(!continuation)break;
    }
    return {folders:[...folders].sort((a,b)=>a.localeCompare(b)),truncated:!!continuation};
  }
  if(action==="files_begin"){
    const input=validateFileInput(data);await authorize(ctx,input.kind,input.leadId,input.category);
    const t:FileTicket={...input,id:randomUUID(),actor:ctx.actor,namespace:namespace(),expires:Date.now()+30*60*1000};
    return {ticket:signTicket(t,ctx.secret),chunkBytes:CHUNK_BYTES};
  }
  if(action==="files_list"||action==="files_download"){
    const kind=data.kind,leadId=kind==="attachment"&&isR2Uuid(data.leadId)?data.leadId.toLowerCase():null;
    await authorize(ctx,kind,leadId);
    const k=kind as FileTicket["kind"];
    if(action==="files_download"){
      if(k!=="attachment"||!isR2Uuid(data.fileId))throw new CrmFileError("附件无效");
      const m=await readManifest(manifestKey(k,leadId,data.fileId));
      if(!m||m.leadId!==leadId||m.kind!==k)throw new CrmFileError("附件不存在");
      await authorize(ctx,k,leadId,m.category);
      return {url:await createR2PrivateDownloadUrl(m.key,m.name,m.type)};
    }
    const cursor=typeof data.cursor==="string"&&data.cursor.length<2500?data.cursor:undefined;
    const result=await s3().send(new ListObjectsV2Command({Bucket:bucket(),Prefix:prefix(k,leadId),MaxKeys:40,ContinuationToken:cursor}));
    const rows=await Promise.all((result.Contents??[]).filter(x=>x.Key?.startsWith(prefix(k,leadId))&&x.Key.endsWith(".json")).map(x=>readManifest(x.Key!)));
    const items=rows.filter((m):m is Manifest=>!!m&&m.kind===k&&m.leadId===leadId&&(ctx.finance||m.category!=="finance")).map(view);
    return {items,next:result.NextContinuationToken??null};
  }
  if(action!=="files_chunk"&&action!=="files_finish"&&action!=="files_cancel")throw new CrmFileError("文件操作无效");
  const t=readTicket(data.ticket,ctx.secret,ctx.actor,namespace());
  await authorize(ctx,t.kind,t.leadId,t.category);
  if(action==="files_cancel"){await cleanup(t);return {ok:true};}
  if(action==="files_chunk"){const bytes=checkChunk(t,data.index,data.bytes);await putPrivate(chunkKey(t,Number(data.index)),bytes);return {ok:true};}
  const mk=manifestKey(t.kind,t.leadId,t.id),existing=await readManifest(mk);
  if(existing){await cleanup(t);return {item:view(existing)};}
  const parts:Buffer[]=[];
  try{
    for(let i=0;i<Math.ceil(t.size/CHUNK_BYTES);i++)parts.push(await readPrivate(chunkKey(t,i),CHUNK_BYTES));
    const original=Buffer.concat(parts);
    if(original.length!==t.size||createHash("sha256").update(original).digest("hex")!==t.sha256)throw new CrmFileError("文件校验失败，请重新上传");
    let bytes:Buffer=original,type=t.type,width:number|undefined,height:number|undefined;
    if(t.type.startsWith("image/")){
      let image;try{image=await imageBytes(original,t.type,t.kind==="media",t.mediaPreset);}catch(e){if(e instanceof CrmFileError)throw e;throw new CrmFileError("图片损坏、格式不符、过大或为动图");}
      bytes=image.bytes;width=image.width;height=image.height;if(t.kind==="media"&&t.mediaPreset!=="original")type="image/webp";
    }else if(!validateDocument(original,t.type))throw new CrmFileError("文件内容与格式不符或包含不支持的内容");
    // Re-check record access before publishing, after potentially long processing.
    await authorize(ctx,t.kind,t.leadId,t.category);
    const visibility=t.kind==="media"?"public":"private";
    const folder=t.kind==="media"?validateMediaFolder(t.folder):"";
    const key=folder?(namespace()==="p1/production"?"":namespace()+"/site/")+folder+"/"+t.id+"."+extensions[type]:namespace()+"/"+buildR2ObjectKey(visibility,t.id,extensions[type],new Date(t.expires-30*60*1000),t.leadId);
    const m:Manifest={id:t.id,kind:t.kind,leadId:t.leadId,name:t.name,type,size:bytes.length,originalSize:t.size,category:t.category,alt:t.alt,actor:t.actor,createdAt:new Date().toISOString(),key,folder,mediaPreset:t.mediaPreset,width,height};
    await getR2Client(visibility).send(new PutObjectCommand({Bucket:getR2BucketName(visibility),Key:key,Body:bytes,ContentType:type,CacheControl:visibility==="public"?"public, max-age=31536000, immutable":"private, no-store"}));
    await putPrivate(mk,Buffer.from(JSON.stringify(m)),"application/json");
    return {item:view(m)};
  }finally{await cleanup(t);}
}

