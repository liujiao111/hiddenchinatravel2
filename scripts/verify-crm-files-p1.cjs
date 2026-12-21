// Synthetic-only integration canary. Never runs in production or other branches.
if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="feat/r2-storage-p1"){console.log("[R2 P1] preview canary skipped");process.exit(0);}
const ts=require("typescript"),fs=require("node:fs"),crypto=require("node:crypto"),assert=require("node:assert/strict");
require.extensions[".ts"]=(mod,filename)=>mod._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
const {handleCrmFiles}=require("../src/lib/crm-files.ts"),{readTicket,CHUNK_BYTES}=require("../src/lib/crm-files-policy.ts"),{buildR2ObjectKey}=require("../src/lib/r2-storage-policy.ts"),{deleteR2Object}=require("../src/lib/r2-storage.ts");
const leadId=crypto.randomUUID(),secret=crypto.randomBytes(32).toString("hex"),admin={actor:"synthetic-preview",admin:true,finance:true,secret,allowedLead:async id=>id===leadId};
const staff={...admin,actor:"synthetic-staff",admin:false,finance:false},denied={...staff,allowedLead:async()=>false};
const tickets=[];
async function upload(kind,bytes,type,category){
 const data={action:"files_begin",kind,leadId:kind==="attachment"?leadId:null,name:"r2-p1-synthetic."+(kind==="media"?"png":"pdf"),type,size:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex"),category,alt:"Synthetic test"};
 const {ticket}=await handleCrmFiles(data,admin);const t=readTicket(ticket,secret,admin.actor,"p1/preview");tickets.push({t,ticket});
 for(let i=0;i*CHUNK_BYTES<bytes.length;i++)await handleCrmFiles({action:"files_chunk",ticket,index:i,bytes:bytes.subarray(i*CHUNK_BYTES,(i+1)*CHUNK_BYTES).toString("base64")},admin);
 return (await handleCrmFiles({action:"files_finish",ticket},admin)).item;
}
(async()=>{
 try{
  const png=await require("sharp")({create:{width:3000,height:1100,channels:3,background:"blue"}}).png().toBuffer();
  const media=await upload("media",png,"image/png","synthetic");
  assert.equal(media.type,"image/webp");assert.equal(media.width,2400);
  let response;for(let i=0;i<4;i++){response=await fetch(media.url,{cache:"no-store",signal:AbortSignal.timeout(10000)});if(response.ok)break;await new Promise(r=>setTimeout(r,1000));}
  assert.equal(response.status,200);assert.equal((await require("sharp")(Buffer.from(await response.arrayBuffer())).metadata()).format,"webp");
  await assert.rejects(handleCrmFiles({action:"files_list",kind:"media"},staff));
  const pdf=Buffer.from("%PDF-1.4\n%%EOF");
  const attachment=await upload("attachment",pdf,"application/pdf","general");
  assert.equal(attachment.url,null);
  const list=await handleCrmFiles({action:"files_list",kind:"attachment",leadId},staff);assert.equal(list.items[0].id,attachment.id);
  const {url}=await handleCrmFiles({action:"files_download",kind:"attachment",leadId,fileId:attachment.id},staff);
  const downloaded=await fetch(url,{signal:AbortSignal.timeout(10000)});assert.equal(downloaded.status,200);assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()),pdf);
  await assert.rejects(handleCrmFiles({action:"files_download",kind:"attachment",leadId,fileId:attachment.id},denied));
  const finance=await upload("attachment",pdf,"application/pdf","finance");await assert.rejects(handleCrmFiles({action:"files_download",kind:"attachment",leadId,fileId:finance.id},staff));
  console.log("[R2 P1] PASS real public WebP, private signed PDF, record and finance isolation");
 }finally{
  for(const {t,ticket} of tickets){
   await handleCrmFiles({action:"files_cancel",ticket},admin);
   const v=t.kind==="media"?"public":"private",key="p1/preview/"+buildR2ObjectKey(v,t.id,t.kind==="media"?"webp":"pdf",new Date(t.expires-30*60*1000),t.leadId);
   await deleteR2Object(v,key);
   await deleteR2Object("private","p1/preview/index/"+(t.kind==="media"?"media/":"attachments/"+t.leadId+"/")+t.id+".json");
  }
  console.log("[R2 P1] synthetic objects removed");
 }
})().catch(()=>{console.error("[R2 P1] integration canary failed");process.exitCode=1;});
