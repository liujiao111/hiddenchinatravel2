const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ts=require("typescript"),Module=require("node:module"),crypto=require("node:crypto");
require.extensions[".ts"]=(mod,filename)=>mod._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
const policy=require("../src/lib/crm-files-policy.ts");
const {validateFileInput,readTicket,signTicket,checkChunk,validateDocument,MAX_FILE_JSON,CHUNK_BYTES}=policy;
const leadId="aaaaaaaa-1111-4111-8111-111111111111",otherLead="bbbbbbbb-1111-4111-8111-111111111111";
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const input=(kind,bytes,type,category=kind==="media"?"Yunnan":"general")=>({kind,leadId:kind==="media"?null:leadId,name:"../file",type,size:bytes.length,sha256:hash(bytes),category,alt:"mountains"});
test("ticket is actor and environment bound, tamper resistant and expires",()=>{
 const b=Buffer.from("hello"),t={...validateFileInput(input("attachment",b,"text/plain")),id:leadId,actor:"staff",namespace:"p1/preview",expires:1000};
 const ticket=signTicket(t,"secret");
 assert.deepEqual(readTicket(ticket,"secret","staff","p1/preview",999),t);
 for(const args of [[ticket+"x","secret","staff","p1/preview",999],[ticket,"secret","other","p1/preview",999],[ticket,"secret","staff","p1/production",999],[ticket,"secret","staff","p1/preview",1001]])assert.throws(()=>readTicket(...args));
 assert.deepEqual(checkChunk(t,0,b.toString("base64")),b);assert.throws(()=>checkChunk(t,1,"a"));assert.throws(()=>checkChunk(t,0,"AAAA"));
 assert.ok(Math.ceil(CHUNK_BYTES/3)*4+4000<MAX_FILE_JSON);
});
test("unsafe types and mismatched content are refused",()=>{
 assert.throws(()=>validateFileInput(input("media",Buffer.from("x"),"image/svg+xml")));
 assert.throws(()=>validateFileInput(input("attachment",Buffer.from("x"),"application/msword")));
 assert.equal(validateDocument(Buffer.from("%PDF-1.4\n%%EOF"),"application/pdf"),true);
 assert.equal(validateDocument(Buffer.from("fake"),"application/pdf"),false);
 assert.equal(validateDocument(Buffer.from([0xff,0xff]),"text/plain"),false);
 assert.equal(validateDocument(Buffer.from("x"),"application/vnd.openxmlformats-officedocument.wordprocessingml.document"),false);
});
const objects=new Map();
const missing=()=>Object.assign(Error("not found"),{$metadata:{httpStatusCode:404}});
const mock={
 getR2BucketName:v=>v,getR2PublicUrl:k=>"https://img.hiddenchinatravel.com/"+k,
 createR2PrivateDownloadUrl:async(k,name)=>"https://private.example/"+k+"?name="+name,
 deleteR2Object:async(v,k)=>{objects.delete(v+"/"+k);},
 getR2Client:()=>({send:async command=>{
  const {Bucket,Key,Body,Prefix,Delimiter}=command.input,k=Bucket+"/"+Key;
  switch(command.constructor.name){
   case "GetObjectCommand":{const b=objects.get(k);if(!b)throw missing();return {ContentLength:b.length,Body:(async function*(){yield b;})()};}
   case "PutObjectCommand":objects.set(k,Buffer.from(Body));return {};
   case "ListObjectsV2Command":{
    const keys=[...objects.keys()].filter(x=>x.startsWith(Bucket+"/"+Prefix)).map(x=>x.slice(Bucket.length+1));
    if(Delimiter)return {CommonPrefixes:[...new Set(keys.map(k=>k.slice(Prefix.length)).filter(k=>k.includes(Delimiter)).map(k=>Prefix+k.split(Delimiter)[0]+Delimiter))].map(Prefix=>({Prefix}))};
    return {Contents:keys.map(Key=>({Key}))};
   }
   default:throw Error("unexpected "+command.constructor.name);
  }
 }})
};
const native=Module._load;Module._load=function(id,parent,...rest){if(id==="./r2-storage")return mock;return native.call(this,id,parent,...rest);};
const {handleCrmFiles}=require("../src/lib/crm-files.ts");Module._load=native;
const admin={actor:"admin",admin:true,finance:true,secret:"secret",allowedLead:async()=>true};
const staff={actor:"staff",admin:false,finance:false,secret:"secret",allowedLead:async id=>id===leadId};
async function upload(ctx,data,bytes){const {ticket}=await handleCrmFiles({action:"files_begin",...data},ctx);for(let index=0;index*CHUNK_BYTES<bytes.length;index++)await handleCrmFiles({action:"files_chunk",ticket,index,bytes:bytes.subarray(index*CHUNK_BYTES,(index+1)*CHUNK_BYTES).toString("base64")},ctx);return handleCrmFiles({action:"files_finish",ticket},ctx);}
test("real image is re-encoded, private files remain private, permissions rechecked",async()=>{
 process.env.VERCEL_ENV="preview";
 const sharp=require("sharp"),png=await sharp({create:{width:3000,height:1200,channels:3,background:"red"}}).png().toBuffer();
 const media=await upload(admin,input("media",png,"image/png"),png);
 assert.equal(media.item.type,"image/webp");assert.equal(media.item.width,2400);
 assert.ok(media.item.url.includes("/p1/preview/site/"));assert.equal((await sharp([...objects.entries()].find(([k])=>k.startsWith("public/"))[1]).metadata()).format,"webp");
 await assert.rejects(handleCrmFiles({action:"files_list",kind:"media"},staff));
 const pdf=Buffer.from("%PDF-1.4\n%%EOF");
 const attachment=await upload(staff,input("attachment",pdf,"application/pdf"),pdf);
 assert.equal(attachment.item.url,null);
 assert.equal((await handleCrmFiles({action:"files_list",kind:"attachment",leadId},staff)).items.length,1);
 assert.match((await handleCrmFiles({action:"files_download",kind:"attachment",leadId,fileId:attachment.item.id},staff)).url,/private.example/);
 await assert.rejects(handleCrmFiles({action:"files_list",kind:"attachment",leadId:otherLead},staff));
 await assert.rejects(handleCrmFiles({action:"files_begin",...input("attachment",pdf,"application/pdf","finance")},staff));
 const finance=await upload(admin,input("attachment",pdf,"application/pdf","finance"),pdf);
 await assert.rejects(handleCrmFiles({action:"files_download",kind:"attachment",leadId,fileId:finance.item.id},staff));
 assert.equal((await handleCrmFiles({action:"files_list",kind:"attachment",leadId},staff)).items.length,1);
 assert.equal([...objects.keys()].some(k=>k.includes("/staging/")),false);
 process.env.VERCEL_ENV="production";
 assert.equal((await handleCrmFiles({action:"files_list",kind:"attachment",leadId},admin)).items.length,0);
 delete process.env.VERCEL_ENV;
});


test("public target paths and compression presets are validated",()=>{
 assert.equal(policy.validateMediaFolder("destinations/大理/古城/"),"destinations/大理/古城");
 for(const folder of ["../private","destinations/../x","p1/preview","P1","destinations//x","/foo","a%2Fb","a\\b"])assert.throws(()=>policy.validateMediaFolder(folder),folder);
 const bytes=Buffer.from("x");
 assert.throws(()=>validateFileInput({...input("media",bytes,"image/png"),mediaPreset:"unknown"}));
 assert.throws(()=>validateFileInput({...input("attachment",bytes,"text/plain"),folder:"business"}));
 assert.throws(()=>validateFileInput({...input("attachment",bytes,"text/plain"),mediaPreset:"standard"}));
});
test("folder browsing, bounded image compression, one permanent image and preview isolation",async()=>{
 const sharp=require("sharp");
 const old=Buffer.from("old");objects.set("public/destinations/dali/old.webp",old);objects.set("public/business/logo.webp",old);
 process.env.VERCEL_ENV="production";
 try {
  assert.deepEqual((await handleCrmFiles({action:"files_folders",folder:""},admin)).folders,["business","destinations"]);
  assert.deepEqual((await handleCrmFiles({action:"files_folders",folder:"destinations"},admin)).folders,["destinations/dali"]);
  await assert.rejects(handleCrmFiles({action:"files_folders",folder:""},staff));
  const jpeg=await sharp(crypto.randomBytes(1700*1200*3),{raw:{width:1700,height:1200,channels:3}}).jpeg({quality:95}).toBuffer();
  const data={...input("media",jpeg,"image/jpeg"),folder:"destinations/dali/古城",mediaPreset:"standard"};
  const count=()=>[...objects.keys()].filter(k=>k.startsWith("public/")).length;
  const before=count(),prod=(await upload(admin,data,jpeg)).item;
  assert.equal(count(),before+1);assert.equal(prod.folder,data.folder);assert.equal(prod.mediaPreset,"standard");assert.ok(prod.size<=250*1024);assert.ok(Math.max(prod.width,prod.height)<=1600);
  const key="public/"+data.folder+"/"+prod.id+".webp";assert.ok(objects.has(key));assert.deepEqual(objects.get("public/destinations/dali/old.webp"),old);
  assert.equal((await sharp(objects.get(key)).metadata()).format,"webp");
  process.env.VERCEL_ENV="preview";
  const preview=(await upload(admin,{...data,mediaPreset:"small"},jpeg)).item;
  assert.ok(preview.size<=120*1024);assert.ok(preview.url.includes("/p1/preview/site/"));assert.ok(objects.has("public/p1/preview/site/"+data.folder+"/"+preview.id+".webp"));
  assert.equal(objects.has("public/"+data.folder+"/"+preview.id+".webp"),false);
  assert.equal([...objects.keys()].some(k=>k.includes("/staging/")),false);
 } finally {delete process.env.VERCEL_ENV;}
});
test("original upload keeps exact bytes, dimensions, MIME and file extension",async()=>{
 const sharp=require("sharp");
 process.env.VERCEL_ENV="production";
 try{
  const raw=sharp({create:{width:1800,height:1100,channels:3,background:"blue"}});
  for(const [type,ext,bytes] of [["image/jpeg","jpg",await raw.clone().jpeg().toBuffer()],["image/png","png",await raw.clone().png().toBuffer()],["image/webp","webp",await raw.clone().webp().toBuffer()],["image/avif","avif",await raw.clone().avif().toBuffer()]]){
   const before=[...objects.keys()].filter(k=>k.startsWith("public/")).length;
   const {item}=await upload(admin,{...input("media",bytes,type),mediaPreset:"original",folder:"business/raw"},bytes);
   assert.equal(item.type,type);assert.equal(item.originalSize,bytes.length);assert.equal(item.size,bytes.length);assert.equal(item.width,1800);assert.equal(item.height,1100);assert.equal(item.mediaPreset,"original");
   assert.ok(item.url.endsWith("."+ext));assert.deepEqual(objects.get("public/business/raw/"+item.id+"."+ext),bytes);
   assert.equal([...objects.keys()].filter(k=>k.startsWith("public/")).length,before+1);
  }
  const png=await raw.clone().png().toBuffer();
  const {item}=await upload(admin,{...input("media",png,"image/png"),mediaPreset:"original"},png);
  assert.ok(item.url.endsWith(".png"));assert.deepEqual(objects.get("public/"+item.url.split("https://img.hiddenchinatravel.com/")[1]),png);
  await assert.rejects(upload(admin,{...input("media",png,"image/jpeg"),mediaPreset:"original",folder:"business/raw"},png));
  const bad=Buffer.from("fake image");await assert.rejects(upload(admin,{...input("media",bad,"image/png"),mediaPreset:"original",folder:"business/raw"},bad));
  assert.equal([...objects.keys()].some(k=>k.includes("/staging/")),false);
 }finally{delete process.env.VERCEL_ENV;}
});
