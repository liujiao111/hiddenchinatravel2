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
process.env.WHATSAPP_REF_LOOKUP_SECRET="unrelated-ref-test-secret";
process.env.CRM_ADMIN_SECRET=password;
let attempts=0, dbFailure=false;
const id="aaaaaaaa-1111-4111-8111-111111111111";let saved=null,notes=[],attached=[],listArgs=[];
const native=Module._load;
const sessions=new Map(),users=new Map();
async function mockSql(q,p=[]){
 if(dbFailure)throw Error("test database unavailable");
 if(q.includes("crm_login_limits"))return [{attempts:++attempts}];
 if(q.startsWith("WITH expired")&&q.includes("admin_binding")){sessions.set(p[0],{admin_binding:p[1]});return [];}
 if(q.startsWith("SELECT u.id")){const v=sessions.get(p[0]);if(!v)return [];if(v.admin_binding)return v.admin_binding===p[1]?[v]:[];const u=users.get(v.user_id);return u?.is_active&&u.auth_version===v.auth_version?[u]:[];}
 if(q.startsWith("DELETE FROM crm_sessions")){sessions.delete(p[0]);return [];}
 if(q.startsWith("SELECT username,menu_permissions,auth_version"))return [...users.values()].filter(u=>u.id===p[0]&&u.is_active);
 if(q.startsWith("SELECT id,username,display_name,password_hash"))return [...users.values()].filter(u=>u.username===p[0]);
 if(q.startsWith("WITH expired")&&q.includes("matched AS")){const u=users.get(p[0]);if(!u?.is_active||u.password_hash!==p[1]||u.username!==p[2])return [];sessions.set(p[3],{user_id:u.id,auth_version:u.auth_version});return [u];}
 if(q.startsWith("SELECT id,username,display_name,is_active"))return [...users.values()].map(({password_hash,auth_version,...u})=>u);
 if(q.startsWith("WITH added")&&q.includes("crm_users")){if([...users.values()].some(u=>u.username===p[0]))return [];const u={id,username:p[0],display_name:p[1],password_hash:p[2],is_active:p[3]==="true",auth_version:1,menu_permissions:JSON.parse(p[4]),finance_access:p[5]==="true",export_access:p[6]==="true",own_records_only:p[7]===null||p[7]==="true"};users.set(id,u);return [{id}];}
 if(q.startsWith("WITH changed")&&q.includes("crm_users")){const u=users.get(p[0]);if(!u)return [];Object.assign(u,{username:p[1],display_name:p[2],password_hash:p[3]||u.password_hash,is_active:p[4]==="true",auth_version:u.auth_version+1,menu_permissions:JSON.parse(p[5]),finance_access:p[6]==="true",export_access:p[7]==="true",own_records_only:p[8]===null?u.own_records_only:p[8]==="true"});for(const [key,v] of sessions)if(v.user_id===u.id)sessions.delete(key);return [{id:u.id}];}
 throw Error("Unexpected SQL: "+q);
}
Module._load=function(request,parent,isMain){
 if(request==="@/lib/crm-store")return {CrmTripDateError:class CrmTripDateError extends Error{},channels:["form","email","whatsapp","wechat","manual"],isUuid:v=>v===id,optionalDays:v=>v?Number(v):null,optionalDate:v=>{if(!v)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)throw Error('invalid date');return v;},assignmentUsers:async()=>[{id:"admin",username:"admin",is_active:true},...users.values()],assignLeads:async(ids,target)=>{if(!ids.includes(id))return false;saved.assigned_to=target;return true;},createLead:async v=>{saved={...v,assigned_to:v.assignedTo,id,status:"new",updated_at:"2026-12-14T01:00:00Z"};return id;},leadDetail:async v=>v===id?saved:null,resolveImportReview:async(v,updatedAt,actor)=>{if(v!==id||saved.updated_at!==updatedAt||saved.category!=="travel"||typeof saved.details?.review!=="string")return false;const reason=saved.details.review;delete saved.details.review;saved.details.import_review_resolutions=[...(saved.details.import_review_resolutions||[]),{reason,resolved_by:actor,resolved_at:"2026-12-18T01:00:00Z"}];saved.updated_at="2026-12-18T01:00:00Z";return true;},updateLead:async(v,p,actor,guard,assignment)=>{if(v!==id)return false;Object.assign(saved,p);if(assignment)saved.assigned_to=assignment.target;return true;},addNote:async(v,n)=>{notes.push(n);return true;},attachRef:async(v,ref)=>{attached.push(ref);return true;},clean:v=>typeof v==="string"?v.trim():"",categories:["travel","business","spam","review","invalid"],statuses:["new","booked"],crmConfigured:()=>true,crmSql:mockSql,workTasks:["new","overdue","depart7"],workbench:async()=>({counts:{new:1}}),dashboard:async()=>({travel:1,finance:[]}),overviewDashboard:async(scope,key,from,to)=>({stats:{travel:3},rows:[{currency:"CNY",booked_amount:200,ground_cost:100,estimated_profit:100}],range:{from,to},testScope:scope,testOverview:key}),listLeads:async(...args)=>{listArgs=args;return {items:saved&&(!args[12]?.ownerKey||saved.assigned_to===args[12].ownerKey)&&(!args[13]||saved.assigned_to===args[13])?[{...saved,ground_cost:"100",total_profit:"50"}]:[],hasMore:false};}};
 if(request==="@/lib/crm-accounts")return native.call(this,path.join(root,"src/lib/crm-accounts.ts"),parent,isMain);
 if(request==="@/lib/whatsapp-ref-store")return {WHATSAPP_REF_PATTERN:/^HCT-\d{8}-[A-F0-9]{16}$/,findWhatsAppSource:async()=>({status:"form_submitted"})};
 if(request==="@/lib/contact-events")return {contactFilters:v=>v.channel==="bad"?null:v,listContactEvents:async()=>({items:[],total:0,linked:0}),contactEventDetail:async()=>null,contactCustomerSearch:async()=>[]};
 if(request==="@/lib/crm-ai")return {};
 if(request==="@/lib/enquiry-screening")return {listEnquiryScreening:async()=>({items:[],counts:[],hasMore:false}),reviewEnquiry:async()=>true,retryEnquiryDelivery:async()=>true,runDueEnquiryScreening:async()=>({processed:0,workerErrors:0})};
 if(request==="@/lib/enquiry-spam")return native.call(this,path.join(root,"src/lib/enquiry-spam.ts"),parent,isMain);
 return native.call(this,request,parent,isMain);
};
const {POST,GET}=require("../src/app/api/admin/crm/route.ts");
Module._load=native;
const origin="https://crm.example.test",url=origin+"/api/admin/crm";
function post(body,cookie="",from=origin){return POST(new Request(url,{method:"POST",headers:{"content-type":"application/json",origin:from,"sec-fetch-site":"same-origin",cookie},body:JSON.stringify(body)}));}
test("CRM login succeeds with dedicated administrator secret even without driver credentials, authenticates dashboard, and logs out",async()=>{
 attempts=0;
 const unauth=await post({action:"summary"});assert.equal(unauth.status,401);
 const bad=await post({action:"login",password:"unrelated-ref-test-secret"});assert.equal(bad.status,401);
 const good=await post({action:"login",password});assert.equal(good.status,200);
 const header=good.headers.get("set-cookie");assert.match(header,/HttpOnly/);assert.match(header,/Secure/);assert.match(header,/SameSite=Strict/);
 const cookie=header.split(";")[0];
 const dashboard=await post({action:"summary"},cookie);assert.equal(dashboard.status,200);assert.equal((await dashboard.json()).travel,1);
 const list=await post({action:"list"},cookie);assert.equal(list.status,200);
 assert.equal((await post({action:"summary"},cookie+"tampered")).status,401);
 assert.equal((await post({action:"summary"},cookie,"https://other.example.test")).status,403);
 assert.match((await post({action:"logout"},cookie)).headers.get("set-cookie"),/Max-Age=0/);assert.equal((await post({action:"summary"},cookie)).status,401);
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
 const r=await GET(new Request(url));assert.equal(r.status,200);const html=await r.text();assert.match(html,/loginForm/);assert.match(html,/profitPreview/);assert.match(html,/期间经营数据/);assert.match(html,/私家团经营概览/);assert.match(html,/私人包车经营概览/);assert.match(html,/服务天数/);assert.match(html,/id="fromDate"/);assert.match(html,/id="toDate"/);assert.match(html,/id="resetFilter"/);assert.match(html,/咨询时间 ↓/);assert.match(html,/editBtn/);const script=html.match(/<script[^>]*>([\s\S]*?)<\/script>/);assert.ok(script);new (require("node:vm").Script)(script[1]);
});
test.after(()=>{if(previous===undefined)delete process.env.WHATSAPP_REF_LOOKUP_SECRET;else process.env.WHATSAPP_REF_LOOKUP_SECRET=previous;if(previousCrm!==undefined)process.env.CRM_ADMIN_SECRET=previousCrm;else delete process.env.CRM_ADMIN_SECRET;});

test("Staff accounts have distinct credentials, cannot manage users, and lose sessions on reset or disable",async()=>{
 attempts=0;users.clear();
 const adminLogin=await post({action:"login",username:"admin",password});
 const adminCookie=adminLogin.headers.get("set-cookie").split(";")[0];
 const input={username:"staff01",display_name:"Synthetic Staff",password:"test-staff-password-1",is_active:true,menu_permissions:["driverCustomers","driverOrders"],finance_access:false,export_access:false,own_records_only:false};
 assert.equal((await post({action:"user_create",...input},adminCookie)).status,201);
 assert.equal((await post({action:"user_create",...input},adminCookie)).status,409);
 assert.equal((await post({action:"user_create",...input,username:"admin"},adminCookie)).status,400);
 const accounts=await (await post({action:"users_list"},adminCookie)).json();
 assert.equal(accounts.items[0].username,"staff01");assert.ok(!Object.hasOwn(accounts.items[0],"password_hash"));assert.notEqual(users.get(id).password_hash,input.password);
 const staffLogin=await post({action:"login",username:"staff01",password:input.password});assert.equal(staffLogin.status,200);
 const staffCookie=staffLogin.headers.get("set-cookie").split(";")[0];
 assert.equal((await staffLogin.json()).user.role,"staff");
 assert.equal((await post({action:"list",view:"customers",serviceFilter:"private_driver"},staffCookie)).status,200);
 assert.equal((await post({action:"list"},staffCookie)).status,403);
 for(const action of ["users_list","user_create","user_update"])assert.equal((await post({action,...input,id},staffCookie)).status,403);
 assert.equal((await post({action:"user_update",id,...input,password:"test-staff-password-2"},adminCookie)).status,200);
 assert.equal((await post({action:"summary"},staffCookie)).status,401);
 assert.equal((await post({action:"login",username:"staff01",password:input.password})).status,401);
 const second=await post({action:"login",username:"staff01",password:"test-staff-password-2"});assert.equal(second.status,200);
 const secondCookie=second.headers.get("set-cookie").split(";")[0];
 assert.equal((await post({action:"user_update",id,...input,password:"",is_active:false},adminCookie)).status,200);
 assert.equal((await post({action:"summary"},secondCookie)).status,401);
 assert.equal((await post({action:"login",username:"staff01",password:"test-staff-password-2"})).status,401);
});

test("CRM accepts six-character admin and staff passwords and rejects shorter passwords",async()=>{
 const prior=process.env.CRM_ADMIN_SECRET;attempts=0;users.clear();
 try{
  process.env.CRM_ADMIN_SECRET="abc123";
  const admin=await post({action:"login",username:"admin",password:"abc123"});assert.equal(admin.status,200);
  const cookie=admin.headers.get("set-cookie").split(";")[0];
  const input={username:"shortstaff",display_name:"Synthetic Staff",is_active:true};
  assert.equal((await post({action:"user_create",...input,password:"abc12"},cookie)).status,400);
  assert.equal((await post({action:"user_create",...input,password:"abc123"},cookie)).status,201);
  assert.equal((await post({action:"login",username:"shortstaff",password:"abc123"})).status,200);
  process.env.CRM_ADMIN_SECRET="abc12";
  assert.equal((await post({action:"login",username:"admin",password:"abc12"})).status,503);
 }finally{process.env.CRM_ADMIN_SECRET=prior;}
});

test("Restricted driver employee cannot read or mutate tour records, view overview, export, query REF, or access cost",async()=>{
 attempts=0;users.clear();saved={id,category:"travel",status:"new",service:"private_driver",updated_at:"2026-12-14T01:00:00Z",ground_cost:"100",total_profit:"50",quote_amount:"150",details:{ground_cost:"100"}};
 const a=await post({action:"login",username:"admin",password});const ac=a.headers.get("set-cookie").split(";")[0];
 const input={username:"driver01",display_name:"Driver staff",password:"abc123",is_active:true,menu_permissions:["driverCustomers"],finance_access:false,export_access:false,own_records_only:false};
 assert.equal((await post({action:"user_create",...input},ac)).status,201);
 const b=await post({action:"login",username:"driver01",password:"abc123"});const sc=b.headers.get("set-cookie").split(";")[0];
 const identity=await (await post({action:"identity"},sc)).json();assert.deepEqual(identity.user.menu_permissions,["driverCustomers"]);
 const list=await post({action:"list",view:"customers",serviceFilter:"private_driver"},sc);assert.equal(list.status,200);const rows=(await list.json()).items;assert.equal(rows[0].ground_cost,undefined);assert.equal(rows[0].total_profit,undefined);
 assert.deepEqual(listArgs[12],["driverCustomers"]);
 const detail=await (await post({action:"detail",id},sc)).json();assert.equal(detail.quote_amount,"150");assert.equal(detail.ground_cost,undefined);assert.equal(detail.details.ground_cost,undefined);
 for(const payload of [{action:"list",view:"customers",serviceFilter:"private_tour"},{action:"list",view:"orders",serviceFilter:"private_driver"},{action:"summary"},{action:"export_list",view:"customers",serviceFilter:"private_driver"},{action:"ref",ref:"HCT-20261211-0123456789ABCDEF"},{action:"ai",id},{action:"edit",id,patch:{ground_cost:"1"}},{action:"edit",id,patch:{service:"private_tour"}},{action:"edit",id,patch:{status:"booked"}},{action:"edit",id,patch:{payment_status:"deposit_confirmed"}}])assert.equal((await post(payload,sc)).status,403,JSON.stringify(payload));
 saved.service="private_tour";
 for(const payload of [{action:"detail",id},{action:"edit",id,patch:{name:"x"}},{action:"note",id,note:"x"}])assert.equal((await post(payload,sc)).status,404);
 saved.service="private_driver";saved.status="booked";
 assert.equal((await post({action:"detail",id},sc)).status,404);
 assert.equal((await post({action:"user_update",id,...input,password:"",menu_permissions:["driverCustomers","driverOrders"]},ac)).status,200);
 assert.equal((await post({action:"identity"},sc)).status,401);
 const p=await post({action:"login",username:"driver01",password:"abc123"});const c=p.headers.get("set-cookie").split(";")[0];
 assert.equal((await post({action:"detail",id},c)).status,200);
 assert.equal((await post({action:"list",view:"orders",serviceFilter:"private_driver"},c)).status,200);
});

test("overview authorization is independent and period inputs are validated",async()=>{
 attempts=0;users.clear();
 const admin=await post({action:"login",username:"admin",password:process.env.CRM_ADMIN_SECRET});const ac=admin.headers.get("set-cookie").split(";")[0];
 const input={username:"driver01",display_name:"Driver staff",password:"abc123",is_active:true,menu_permissions:["driverOverview","driverCustomers","driverOrders"],finance_access:false,export_access:false,own_records_only:false};
 const created=await post({action:"user_create",...input},ac);assert.equal(created.status,201);
 const logged=await post({action:"login",username:"driver01",password:"abc123"});const sc=logged.headers.get("set-cookie").split(";")[0];
 for(const overview of ["overview","tourOverview"])assert.equal((await post({action:"summary",overview,period:"month"},sc)).status,403);
 assert.equal((await post({action:"summary",overview:"invalid",period:"month"},sc)).status,400);
 for(const payload of [{period:"invalid"},{period:"custom",from:"2026-02-30",to:"2026-03-01"},{period:"custom",from:"2026-12-12",to:"2026-12-01"},{period:"custom",from:"2026-12-01",to:"2099-01-01"}])assert.equal((await post({action:"summary",overview:"driverOverview",...payload},sc)).status,400);
 const result=await post({action:"summary",overview:"driverOverview",period:"custom",from:"2020-12-01",to:"2020-12-02"},sc);assert.equal(result.status,200);const data=await result.json();assert.equal(data.testOverview,"driverOverview");assert.deepEqual(data.testScope,input.menu_permissions);assert.deepEqual(data.range,{from:"2020-12-01",to:"2020-12-02"});assert.equal(data.rows[0].booked_amount,200);assert.equal(Object.hasOwn(data.rows[0],"ground_cost"),false);assert.equal(Object.hasOwn(data.rows[0],"estimated_profit"),false);
});

test("CRM displays the official brand wordmark and derived monogram favicon",()=>{
 const root=path.resolve(__dirname,"..");
 const html=fs.readFileSync(path.join(root,"src/app/api/admin/crm/ui.ts"),"utf8");
 assert.match(html,/rel="icon" type="image\/svg\+xml" sizes="any" href="\/brand\/crm-icon\.svg\?v=1"/);
 assert.equal((html.match(/<img class="logo" src="\/brand\/logo\.webp"/g)||[]).length,2);
 const icon=fs.readFileSync(path.join(root,"public/brand/crm-icon.svg"),"utf8");
 const embedded=icon.match(/href="data:image\/webp;base64,([^"]+)"/);
 assert.ok(embedded);
 assert.deepEqual(Buffer.from(embedded[1],"base64"),fs.readFileSync(path.join(root,"public/brand/logo.webp")));
 assert.match(icon,/clip-path="url\(#monogram\)"/);
});

test("assigned-only employee cannot access another owner's records or bypass assignment API; booking retains owner",async()=>{attempts=0;users.clear();saved={id,category:"travel",status:"new",service:"private_driver",updated_at:"2026-12-14T01:00:00Z",assigned_to:"admin"};const a=await post({action:"login",username:"admin",password});const ac=a.headers.get("set-cookie").split(";")[0];const input={username:"owner01",display_name:"Owner",password:"abc123",is_active:true,menu_permissions:["driverCustomers","driverOrders","ref"],finance_access:false,export_access:true,own_records_only:true};assert.equal((await post({action:"user_create",...input},ac)).status,201);const b=await post({action:"login",username:"owner01",password:"abc123"});const sc=b.headers.get("set-cookie").split(";")[0];assert.equal((await b.json()).user.own_records_only,true);for(const payload of [{action:"detail",id},{action:"edit",id,patch:{name:"x"}},{action:"note",id,note:"x"},{action:"attach",id,ref:"HCT-20261211-0123456789ABCDEF"}])assert.equal((await post(payload,sc)).status,404);for(const action of ["list","export_list"])assert.equal((await (await post({action,view:"customers",serviceFilter:"private_driver"},sc)).json()).items.length,0);assert.equal((await post({action:"assign",ids:[id],target:id},sc)).status,403);assert.equal((await post({action:"edit",id,patch:{assigned_to:id}},ac)).status,200);assert.equal((await post({action:"detail",id},sc)).status,200);assert.equal((await post({action:"edit",id,patch:{assigned_to:"admin"}},sc)).status,403);assert.equal((await post({action:"edit",id,patch:{status:"booked"}},sc)).status,200);assert.equal(saved.assigned_to,id);assert.equal((await (await post({action:"list",view:"orders",serviceFilter:"private_driver"},sc)).json()).items.length,1);assert.equal((await post({action:"edit",id,patch:{assigned_to:"admin"}},ac)).status,200);assert.equal((await post({action:"detail",id},sc)).status,404);});

test("screening inbox and decisions are administrator only",async()=>{attempts=0;users.clear();const login=await post({action:"login",username:"admin",password});const ac=login.headers.get("set-cookie").split(";")[0];assert.equal((await post({action:"screening_list",filter:"review",page:0},ac)).status,200);assert.equal((await post({action:"screening_list",filter:"bad",page:0},ac)).status,400);assert.equal((await post({action:"screening_review",id,intent:"uncertain"},ac)).status,400);assert.equal((await post({action:"screening_review",id,intent:"travel_enquiry"},ac)).status,200);await post({action:"user_create",username:"reviewstaff",display_name:"Staff",password:"abc123",is_active:true,menu_permissions:["tourCustomers","business"],finance_access:false,export_access:false},ac);const staff=await post({action:"login",username:"reviewstaff",password:"abc123"});const sc=staff.headers.get("set-cookie").split(";")[0];for(const payload of [{action:"screening_list"},{action:"screening_run"},{action:"screening_review",id,intent:"travel_enquiry"},{action:"screening_retry",id}])assert.equal((await post(payload,sc)).status,403);});

test("admin owner editor receives fresh candidates and legacy owner payloads cannot bypass permissions",async()=>{
 attempts=0;users.clear();saved={id,category:"travel",status:"new",service:"private_driver",updated_at:"2026-12-14T01:00:00Z",owner:"Historical owner",assigned_to:null};
 const a=await post({action:"login",username:"admin",password});const ac=a.headers.get("set-cookie").split(";")[0];
 const employee={username:"assignstaff",display_name:"Staff",password:"abc123",is_active:true,menu_permissions:["driverCustomers","driverOrders"],finance_access:false,export_access:false,own_records_only:false};
 assert.equal((await post({action:"user_create",...employee},ac)).status,201);
 const detail=await (await post({action:"detail",id},ac)).json();assert.equal(detail.editor.can_assign,true);assert.ok(detail.editor.assignment_users.some(u=>u.username==="assignstaff"));
 assert.equal((await post({action:"edit",id,patch:{owner:"Historical owner",name:"Changed"}},ac)).status,200);assert.equal(saved.name,"Changed");assert.equal(saved.assigned_to,null);
 assert.equal((await post({action:"edit",id,patch:{owner:"assignstaff"}},ac)).status,200);assert.equal(saved.assigned_to,id);
 assert.equal((await post({action:"edit",id,patch:{owner:"not-an-account"}},ac)).status,400);
 const login=await post({action:"login",username:"assignstaff",password:"abc123"});const sc=login.headers.get("set-cookie").split(";")[0];
 const staff=await (await post({action:"detail",id},sc)).json();assert.equal(staff.editor.can_assign,false);assert.deepEqual(staff.editor.assignment_users,[]);
 for(const patch of [{owner:"admin"},{assigned_to:"admin"}])assert.equal((await post({action:"edit",id,patch},sc)).status,403);
 assert.equal((await post({action:"edit",id,patch:{assigned_to:"admin"}},ac)).status,200);assert.equal(saved.assigned_to,"admin");
});

test("order date edits reject conflicts with unchanged date, allow valid paired corrections and clearing",async()=>{
 attempts=0;
 const login=await post({action:"login",password});const cookie=login.headers.get("set-cookie").split(";")[0];
 saved={id,name:"Synthetic completed order",category:"travel",status:"completed",service:"private_driver",departure_date:"2026-11-30",return_date:"2026-12-01",trip_days:2,updated_at:"2026-12-11T01:00:00Z"};
 for(const patch of [{departure_date:"2026-12-02"},{return_date:"2026-11-29"},{return_date:"2027-12-01"}]){
  const response=await post({action:"edit",id,patch},cookie);
  assert.equal(response.status,400);assert.equal((await response.json()).code,"INVALID_TRIP_DATE_RANGE");
  assert.equal(saved.departure_date,"2026-11-30");assert.equal(saved.return_date,"2026-12-01");
 }
 const invalid=await post({action:"edit",id,patch:{return_date:"2026-02-30"}},cookie);assert.equal(invalid.status,400);assert.equal((await invalid.json()).code,"INVALID_TRIP_DATE");
 assert.equal((await post({action:"edit",id,patch:{departure_date:"2026-12-03",return_date:"2026-12-04"}},cookie)).status,200);
 assert.equal(saved.departure_date,"2026-12-03");assert.equal(saved.return_date,"2026-12-04");
 assert.equal((await post({action:"edit",id,patch:{return_date:""}},cookie)).status,200);
 assert.equal(saved.return_date,"");
 assert.equal((await post({action:"edit",id,patch:{internal_notes:"Confirmed change"}},cookie)).status,200);
});

test("database date constraint yields a safe actionable error without leaking row details",async()=>{
 const {crmSql,CrmTripDateError}=require("../src/lib/crm-store.ts");
 const originalFetch=global.fetch,originalUrl=process.env.CRM_DATABASE_URL,originalLog=console.error;
 const logs=[];
 try{
  process.env.CRM_DATABASE_URL="postgresql://synthetic:synthetic@test.neon.tech/hct_crm";
  console.error=(...args)=>logs.push(args.join(" "));
  global.fetch=async()=>({ok:false,status:400,json:async()=>({code:"23514",constraint:"leads_trip_dates_check",detail:"private synthetic row"})});
  await assert.rejects(()=>crmSql("SELECT 1"),error=>error instanceof CrmTripDateError&&error.message.includes("结束日期"));
  assert.match(logs.join(" "),/leads_trip_dates_check/);assert.doesNotMatch(logs.join(" "),/private synthetic row/);
 }finally{
  global.fetch=originalFetch;console.error=originalLog;
  if(originalUrl===undefined)delete process.env.CRM_DATABASE_URL;else process.env.CRM_DATABASE_URL=originalUrl;
 }
});

test("manual historical review confirmation requires finance access and record scope, preserves original reason and financial values",async()=>{
 attempts=0;users.clear();
 const timestamp="2026-12-14T01:00:00Z";
 saved={id,category:"travel",status:"booked",service:"private_driver",assigned_to:"admin",updated_at:timestamp,quote_amount:850,ground_cost:600,total_profit:250,legacy_reported_profit:600,details:{review:"Original import warning",original_trip_days:"1"}};
 const admin=await post({action:"login",username:"admin",password});const ac=admin.headers.get("set-cookie").split(";")[0];
 assert.equal((await (await post({action:"detail",id},ac)).json()).editor.can_resolve_import_review,true);
 const input={username:"reviewer",display_name:"Reviewer",password:"abc123",is_active:true,menu_permissions:["driverOrders"],finance_access:false,export_access:false,own_records_only:false};
 assert.equal((await post({action:"user_create",...input},ac)).status,201);
 const staff=await post({action:"login",username:"reviewer",password:"abc123"});const sc=staff.headers.get("set-cookie").split(";")[0];
 assert.equal((await (await post({action:"detail",id},sc)).json()).editor.can_resolve_import_review,false);
 const payload={action:"resolve_import_review",id,updated_at:timestamp};
 assert.equal((await post(payload,sc)).status,403);
 assert.equal((await post({...payload,updated_at:"stale"},ac)).status,409);
 assert.equal(saved.details.review,"Original import warning");
 assert.equal((await post(payload,ac)).status,200);
 assert.equal(saved.details.review,undefined);
 assert.equal(saved.details.import_review_resolutions[0].reason,"Original import warning");
 assert.equal(saved.details.original_trip_days,"1");
 assert.deepEqual([saved.quote_amount,saved.ground_cost,saved.total_profit,saved.legacy_reported_profit],[850,600,250,600]);
 assert.equal((await post(payload,ac)).status,409);
 assert.equal((await (await post({action:"detail",id},ac)).json()).editor.can_resolve_import_review,false);
 const detail=await (await post({action:"detail",id},sc)).json();assert.equal(detail.details.import_review_resolutions,undefined);
 saved.details.review="Separate classification review";saved.category="review";saved.updated_at=timestamp;
 assert.equal((await post(payload,ac)).status,409);
 assert.equal(saved.details.review,"Separate classification review");
});
test("review resolution SQL is atomic, versioned, scoped and preserves audit history",async()=>{
 const {resolveImportReview}=require("../src/lib/crm-store.ts");
 const originalFetch=global.fetch,originalUrl=process.env.CRM_DATABASE_URL;
 let statement;
 try{
  process.env.CRM_DATABASE_URL="postgresql://synthetic:synthetic@test.neon.tech/hct_crm";
  global.fetch=async(_url,opts)=>{statement=JSON.parse(opts.body);return {ok:true,json:async()=>({rows:[{id}]})};};
  assert.equal(await resolveImportReview(id,"2026-12-14T01:00:00Z","admin",["driverOrders"]),true);
  assert.match(statement.query,/details-'review'/);
  assert.match(statement.query,/jsonb_build_object\('reason',l.details->>'review'/);
  assert.match(statement.query,/l\.updated_at=\$2::timestamptz/);
  assert.match(statement.query,/INSERT INTO lead_activities/);
  assert.match(statement.query,/private_driver/);
  assert.doesNotMatch(statement.query,/SET quote_amount|SET ground_cost|SET legacy_reported_profit|SET status/);
 }finally{global.fetch=originalFetch;if(originalUrl===undefined)delete process.env.CRM_DATABASE_URL;else process.env.CRM_DATABASE_URL=originalUrl;}
});

test("receipts derive state from confirmed cumulative amount, validate stale edits and keep channel independent",async()=>{attempts=0;const login=await post({action:"login",password});const cookie=login.headers.get("set-cookie").split(";")[0];const version="2026-12-15T00:00:00Z";saved={id,category:"travel",status:"booked",service:"private_driver",quote_amount:1000,received_amount:null,payment_status:"deposit_confirmed",currency:"CNY",channel:"form",updated_at:version};const edit=async(patch,updated_at=version)=>post({action:"edit",id,patch,updated_at},cookie);assert.equal((await edit({followup_channel:"wechat"})).status,200);assert.equal(saved.channel,"form");assert.equal(saved.followup_channel,"wechat");assert.equal(saved.received_amount,null);assert.equal(saved.payment_status,"deposit_confirmed");assert.equal((await edit({received_amount:"200"})).status,200);assert.equal(saved.payment_status,"deposit_confirmed");assert.equal((await edit({received_amount:"1000"})).status,200);assert.equal(saved.payment_status,"paid_confirmed");assert.equal((await edit({quote_amount:"1200"})).status,200);assert.equal(saved.payment_status,"deposit_confirmed");assert.equal((await edit({received_amount:"-1"})).status,400);assert.equal((await edit({received_amount:"12.345"})).status,400);assert.equal((await edit({balance_due:0})).status,400);assert.equal((await edit({extra_cost:10})).status,400);assert.equal((await edit({followup_channel:"telegram"})).status,400);assert.equal((await edit({currency:"USD"})).status,400);assert.equal((await edit({received_amount:"1200"},"stale")).status,409);assert.equal((await edit({received_amount:""})).status,200);assert.equal(saved.received_amount,null);assert.equal(saved.payment_status,"unknown");});


test("contact tracking requires administrator role even for staff with Ref permissions",async()=>{
 attempts=0;users.clear();
 const a=await post({action:"login",username:"admin",password});const ac=a.headers.get("set-cookie").split(";")[0];
 assert.equal((await post({action:"contact_list"},ac)).status,200);
 assert.equal((await post({action:"contact_list",channel:"bad"},ac)).status,400);
 assert.equal((await post({action:"contact_customers",search:"test"},ac)).status,200);
 assert.equal((await post({action:"contact_detail",ref:"HCT-20261211-0123456789ABCDEF"},ac)).status,404);
 await post({action:"user_create",username:"trackingstaff",display_name:"Staff",password:"abc123",is_active:true,menu_permissions:["ref","tourCustomers"],finance_access:false,export_access:false},ac);
 const staff=await post({action:"login",username:"trackingstaff",password:"abc123"});const sc=staff.headers.get("set-cookie").split(";")[0];
 for(const action of ["contact_list","contact_detail","contact_customers","contact_attach"]){assert.equal((await post({action},sc)).status,403);assert.equal((await post({action})).status,401);}
});
