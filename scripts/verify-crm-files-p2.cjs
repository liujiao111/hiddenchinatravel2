// Synthetic preview only: never write to production destination folders.
if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="feat/r2-media-folders-p2"){console.log("[R2 P2] preview canary skipped");process.exit(0);}
const ts=require("typescript"),fs=require("node:fs"),crypto=require("node:crypto"),assert=require("node:assert/strict"),sharp=require("sharp");
require.extensions[".ts"]=(mod,filename)=>mod._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
const {handleCrmFiles}=require("../src/lib/crm-files.ts"),{readTicket,CHUNK_BYTES}=require("../src/lib/crm-files-policy.ts"),{deleteR2Object}=require("../src/lib/r2-storage.ts");
const secret=crypto.randomBytes(32).toString("hex"),admin={actor:"synthetic-p2",admin:true,finance:true,secret,allowedLead:async()=>false};
const folder="synthetic-p2/"+crypto.randomUUID()+"/child";
(async()=>{
 const tickets=[];
 try{
  const list=await handleCrmFiles({action:"files_folders",folder:""},admin);
  assert.ok(Array.isArray(list.folders));assert.ok(!list.folders.includes("p1"));
  await assert.rejects(handleCrmFiles({action:"files_folders",folder:""},{...admin,admin:false}));
  const bytes=await sharp(crypto.randomBytes(1700*1200*3),{raw:{width:1700,height:1200,channels:3}}).jpeg({quality:95}).toBuffer();
  for(const mode of ["standard","original"]){
  const {ticket}=await handleCrmFiles({action:"files_begin",kind:"media",name:"synthetic.jpg",type:"image/jpeg",size:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex"),category:"synthetic",folder,mediaPreset:mode},admin);
  const t=readTicket(ticket,secret,admin.actor,"p1/preview");tickets.push({t,ticket,ext:mode==="original"?"jpg":"webp"});
  for(let i=0;i*CHUNK_BYTES<bytes.length;i++)await handleCrmFiles({action:"files_chunk",ticket,index:i,bytes:bytes.subarray(i*CHUNK_BYTES,(i+1)*CHUNK_BYTES).toString("base64")},admin);
  const {item}=await handleCrmFiles({action:"files_finish",ticket},admin);
  assert.equal(item.folder,folder);if(mode==="standard"){assert.equal(item.type,"image/webp");assert.ok(item.size<=250*1024);assert.ok(Math.max(item.width,item.height)<=1600);}else{assert.equal(item.type,"image/jpeg");assert.equal(item.size,bytes.length);assert.equal(item.width,1700);assert.equal(item.height,1200);assert.ok(item.url.endsWith(".jpg"));}
  assert.ok(item.url.includes("/p1/preview/site/"+folder+"/"));
  let response;for(let i=0;i<4;i++){response=await fetch(item.url,{cache:"no-store",signal:AbortSignal.timeout(10000)});if(response.ok)break;await new Promise(r=>setTimeout(r,1000));}
  assert.equal(response.status,200);const out=Buffer.from(await response.arrayBuffer());assert.equal(out.length,item.size);if(mode==="standard")assert.equal((await sharp(out).metadata()).format,"webp");else assert.deepEqual(out,bytes);
  console.log("[R2 P2] PASS "+mode+" real public image:",item.size,"bytes; "+(mode==="original"?"byte-for-byte identical":"compressed WebP"));
  }
 }finally{
  for(const {t,ticket,ext} of tickets){await handleCrmFiles({action:"files_cancel",ticket},admin);await deleteR2Object("public","p1/preview/site/"+folder+"/"+t.id+"."+ext);await deleteR2Object("private","p1/preview/index/media/"+t.id+".json");console.log("[R2 P2] synthetic objects removed");}
 }
})().catch(()=>{console.error("[R2 P2] integration canary failed");process.exitCode=1;});
