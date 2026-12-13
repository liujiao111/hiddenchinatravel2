const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Module=require("node:module");
const ts=require("typescript");
const root=path.resolve(__dirname,"..");
require.extensions[".ts"]=(mod,filename)=>mod._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
const previous=process.env.WHATSAPP_REF_LOOKUP_SECRET, previousCrm=process.env.CRM_ADMIN_SECRET;
delete process.env.CRM_ADMIN_SECRET;
const password="crm-test-secret-not-a-real-password";
process.env.WHATSAPP_REF_LOOKUP_SECRET=password;
let attempts=0, dbFailure=false;
const id="aaaaaaaa-1111-4111-8111-111111111111";let saved=null,notes=[],attached=[],listArgs=[];
const native=Module._load;
Module._load=function(request,parent,isMain){
 if(request==="@/lib/crm-store")return {channels:["form","email","whatsapp","wechat","manual"],isUuid:v=>v===id,optionalDays:v=>v?Number(v):null,optionalDate:v=>{if(!v)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)throw Error('invalid date');return v;},createLead:async v=>{saved={...v,id};return id;},leadDetail:async v=>v===id?saved:null,updateLead:async(v,p)=>{if(v!==id)return false;Object.assign(saved,p);return true;},addNote:async(v,n)=>notes.push(n),attachRef:async(v,ref)=>{attached.push(ref);return true;},clean:v=>typeof v==="string"?v.trim():"",categories:["travel","business","spam","review","invalid"],statuses:["new","booked"],crmConfigured:()=>true,crmSql:async()=>{if(dbFailure)throw Error("test database unavailable");return [{attempts:++attempts}];},workTasks:["new","overdue","depart7"],workbench:async()=>({counts:{new:1}}),dashboard:async()=>({travel:1,finance:[]}),listLeads:async(...args)=>{listArgs=args;return {items:[],hasMore:false};}};
 if(request==="@/lib/whatsapp-ref-store")return {WHATSAPP_REF_PATTERN:/^HCT-\d{8}-[A-F0-9]{16}$/,findWhatsAppSource:async()=>({status:"form_submitted"})};
 if(request==="@/lib/crm-ai")return {};
 return native.call(this,request,parent,isMain);
};
const {POST,GET}=require("../src/app/api/admin/crm/route.ts");
Module._load=native;
const origin="https://crm.example.test",url=origin+"/api/admin/crm";
function post(body,cookie="",from=origin){return POST(new Request(url,{method:"POST",headers:{"content-type":"application/json",origin:from,"sec-fetch-site":"same-origin",cookie},body:JSON.stringify(body)}));}
test("CRM login succeeds with existing REF secret even without driver credentials, authenticates dashboard, and logs out",async()=>{
 attempts=0;
 const unauth=await post({action:"summary"});assert.equal(unauth.status,401);
 const bad=await post({action:"login",password:"bad"});assert.equal(bad.status,401);
 const good=await post({action:"login",password});assert.equal(good.status,200);
 const header=good.headers.get("set-cookie");assert.match(header,/HttpOnly/);assert.match(header,/Secure/);assert.match(header,/SameSite=Strict/);
 const cookie=header.split(";")[0];
 const dashboard=await post({action:"summary"},cookie);assert.equal(dashboard.status,200);assert.equal((await dashboard.json()).travel,1);
 const list=await post({action:"list"},cookie);assert.equal(list.status,200);
 assert.equal((await post({action:"summary"},cookie+"tampered")).status,401);
 assert.equal((await post({action:"summary"},cookie,"https://other.example.test")).status,403);
 assert.match((await post({action:"logout"},cookie)).headers.get("set-cookie"),/Max-Age=0/);
});
test("CRM rate limit blocks seventh attempt and fails closed on database outage",async()=>{
 attempts=0;
 for(let i=0;i<6;i++)assert.equal((await post({action:"login",password:"wrong"})).status,401);
 assert.equal((await post({action:"login",password})).status,429);
 dbFailure=true;assert.equal((await post({action:"login",password})).status,503);dbFailure=false;
});
test("Authenticated CRM record creation, edit, detail, note and REF association",async()=>{
 attempts=0;
 const login=await post({action:"login",password});const cookie=login.headers.get("set-cookie").split(";")[0];
 const created=await post({action:"create",channel:"manual",category:"travel",name:"Synthetic guest",requirements:"Two travelers",trip_days:"7"},cookie);
 assert.equal(created.status,200);assert.equal((await created.json()).id,id);assert.equal(saved.tripDays,7);
 const patch={status:"booked",ground_cost:"25000",quote_amount:"29300",personal_profit_ratio:"50"};
 assert.equal((await post({action:"edit",id,patch},cookie)).status,200);
 const detail=await post({action:"detail",id},cookie);assert.equal(detail.status,200);assert.equal((await detail.json()).quote_amount,"29300");
 assert.equal((await post({action:"note",id,note:"Synthetic follow-up"},cookie)).status,200);assert.equal(notes.length,1);
 assert.equal((await post({action:"attach",id,ref:"HCT-20261211-0123456789ABCDEF"},cookie)).status,200);assert.equal(attached.length,1);
 assert.equal((await post({action:"edit",id,patch},cookie+"tampered")).status,401);
});
test("CRM accepts inclusive consultation range, rejects invalid and reversed dates",async()=>{
 attempts=0;const login=await post({action:"login",password});const cookie=login.headers.get("set-cookie").split(";")[0];
 assert.equal((await post({action:"list",from:"2026-11-01",to:"2026-11-30",page:0},cookie)).status,200);
 assert.deepEqual(listArgs.slice(3),[0,"2026-11-01","2026-11-30","",false,"","",null,null]);
 assert.equal((await post({action:"list",from:"2026-11-01"},cookie)).status,200);assert.equal(listArgs[5],null);
 assert.equal((await post({action:"list",from:"2026-12-01",to:"2026-11-30"},cookie)).status,400);
 assert.equal((await post({action:"list",from:"2026-02-30"},cookie)).status,400);
 assert.equal((await post({action:"list",from:123},cookie)).status,400);
 assert.equal((await post({action:"list",view:"orders",status:"converted",reviewOnly:true},cookie)).status,200);assert.deepEqual(listArgs.slice(1),["","converted",0,null,null,"orders",true,"","",null,null]);
 assert.equal((await post({action:"list",view:"unknown"},cookie)).status,400);assert.equal((await post({action:"list",task:"unknown"},cookie)).status,400);assert.equal((await post({action:"list",task:"depart7",view:"orders"},cookie)).status,200);assert.equal(listArgs[8],"depart7");assert.equal((await post({action:"list",serviceFilter:"private_driver"},cookie)).status,200);assert.equal(listArgs[9],"private_driver");assert.equal((await post({action:"list",bookedFrom:"2026-11-01",bookedTo:"2026-11-30"},cookie)).status,200);assert.deepEqual(listArgs.slice(10),["2026-11-01","2026-11-30"]);assert.equal((await post({action:"list",bookedFrom:"2026-12-01",bookedTo:"2026-11-30"},cookie)).status,400);assert.equal((await post({action:"list",serviceFilter:"random"},cookie)).status,400);
});
test("CRM HTML returns login and finance UI; embedded JS parses",async()=>{
 const r=await GET(new Request(url));assert.equal(r.status,200);const html=await r.text();assert.match(html,/loginForm/);assert.match(html,/profitPreview/);assert.match(html,/累计经营数据/);assert.match(html,/服务天数/);assert.match(html,/id="fromDate"/);assert.match(html,/id="toDate"/);assert.match(html,/id="resetFilter"/);assert.match(html,/咨询时间 ↓/);assert.match(html,/editBtn/);const script=html.match(/<script[^>]*>([\s\S]*?)<\/script>/);assert.ok(script);new (require("node:vm").Script)(script[1]);
});
test.after(()=>{if(previous===undefined)delete process.env.WHATSAPP_REF_LOOKUP_SECRET;else process.env.WHATSAPP_REF_LOOKUP_SECRET=previous;if(previousCrm!==undefined)process.env.CRM_ADMIN_SECRET=previousCrm;});
