const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),Module=require("node:module"),ts=require("typescript");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const track=require("../src/lib/qualified-tracking.ts");
const ref="HCT-20261217-ABCDEF1234567890",id="11111111-1111-4111-8111-111111111111",lead="22222222-2222-4222-8222-222222222222";
const calls=[],ledger=new Map(),requests=[];
let source=[],mode="success";
const native=Module._load;
Module._load=function(request,parent,main){
 if(parent?.filename.endsWith("/qualified-conversions.ts")&&request==="./crm-store")return {crmSql:async(q,p=[])=>{
   calls.push({q,p});
   if(q.startsWith("SELECT row_to_json(i)"))return source.filter(i=>i.status==="delivered"&&i.intent==="travel_enquiry"&&i.payload.conversion&&i.payload.intake?.category!=="business"&&!ledger.size).map(i=>({data:JSON.stringify(i)}));
   if(q.startsWith("INSERT INTO conversion_events")){for(const plan of JSON.parse(p[5])){const key=p[0]+":"+plan.platform;if(!ledger.has(key))ledger.set(key,{event_id:p[0],platform:plan.platform,ref:p[3],qualified_at:p[4],attempts:0,...plan});}return [];}
   if(q.startsWith("UPDATE conversion_events SET status='uncertain'")||q.startsWith("UPDATE conversion_events SET status='expired'"))return [];
   if(q.startsWith("SELECT event_id FROM"))return [...ledger.values()].filter(r=>r.platform==="ga4"&&["pending","awaiting_config"].includes(r.status)&&r.attempts<5).map(r=>({event_id:r.event_id}));
   if(q.startsWith("WITH claimed")){const r=ledger.get(p[0]+":ga4");if(!r||!["pending","awaiting_config"].includes(r.status))return [];r.status="sending";r.attempts++;return [{data:JSON.stringify(r)}];}
   if(q.startsWith("UPDATE conversion_events SET status=$3")){const r=ledger.get(p[0]+":ga4");r.status=p[2];r.reason=p[3];return [];}
   throw Error("unexpected SQL "+q);
 }};
 return native.call(this,request,parent,main);
};
const conv=require("../src/lib/qualified-conversions.ts");Module._load=native;
const oldFetch=global.fetch,keys=["QUALIFIED_LEAD_CONVERSIONS_ENABLED","NEXT_PUBLIC_GA_MEASUREMENT_ID","GA4_MP_API_SECRET"],old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
const context={analytics_storage:"granted",ad_storage:"granted",ad_user_data:"granted",ad_personalization:"denied",client_id:"1234567890.1234567890",session_id:String(Math.floor(Date.now()/1000)-60)};
function payload(extra={}){return {intake:{name:"Test Person",email:"guest@example.test",requirements:"Private personal details"},conversion:{...context},formRecord:{ref,session:{params:{gclid:"test_click"}},last:{params:{msclkid:"older_click"}}},...extra};}
function intake(p=payload()){return {id,crm_lead_id:lead,status:"delivered",intent:"travel_enquiry",updated_at:new Date(Date.now()-5000).toISOString(),payload:p};}
test.beforeEach(()=>{calls.length=0;requests.length=0;ledger.clear();source=[];mode="success";process.env.QUALIFIED_LEAD_CONVERSIONS_ENABLED="true";process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID="G-TEST123";delete process.env.GA4_MP_API_SECRET;global.fetch=async(u,o)=>{requests.push({url:String(u),body:JSON.parse(o.body)});if(mode==="timeout")throw Error("timeout");return {ok:mode==="success",status:mode==="retry"?429:mode==="server"?503:204};};});
test.after(()=>{global.fetch=oldFetch;for(const k of keys){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}});
test("consent validation, GA1/GS2 session cookies, no invented or contact identifiers",()=>{
 assert.equal(track.parseGaSessionCookie("GS1.1.1797470000.2.1"),"1797470000");
 assert.equal(track.parseGaSessionCookie("GS2.1.s1797470000$o1$g1"),"1797470000");
 assert.equal(track.parseGaSessionCookie("invalid"),undefined);
 assert.deepEqual(track.parseQualifiedTracking({analytics_storage:"denied",client_id:context.client_id,session_id:context.session_id,email:"private@example.test"}),{analytics_storage:"denied",ad_storage:"unknown",ad_user_data:"unknown",ad_personalization:"unknown"});
 assert.equal(track.parseQualifiedTracking({client_id:"email@example.test"}).client_id,undefined);
});
test("platform planning keeps identifiers separate; denied or unknown ad consent never creates offline-ready click records",()=>{
 const rows=conv.planQualifiedConversions(payload());
 assert.equal(rows[0].status,"awaiting_config");assert.equal(rows[1].attribution.gclid,"test_click");assert.equal(rows[1].status,"awaiting_config");assert.equal(rows[2].status,"skipped");
 assert.doesNotMatch(JSON.stringify(rows),/older_click|guest@example\.test|Private personal details/);
 const denied=conv.planQualifiedConversions(payload({conversion:{...context,analytics_storage:"denied"}}));assert.ok(denied.every(r=>r.status==="skipped"));assert.doesNotMatch(JSON.stringify(denied),/test_click|1234567890/);
 const unknown=conv.planQualifiedConversions(payload({conversion:{client_id:context.client_id}}));assert.equal(unknown[0].status,"awaiting_config");assert.equal(unknown[1].status,"skipped");
 const ms=conv.planQualifiedConversions(payload({formRecord:{ref,session:{params:{msclkid:"ms_123"}}}}));assert.equal(ms[2].attribution.msclkid,"ms_123");assert.equal(ms[2].status,"awaiting_config");
});
test("approved intake discovery persists all platforms once and missing secret never sends",async()=>{
 source=[intake()];const result=await conv.runQualifiedConversions();assert.equal(result.discovered,1);assert.equal(result.configured,false);assert.equal(ledger.size,3);assert.equal(requests.length,0);await conv.runQualifiedConversions();assert.equal(ledger.size,3);
 assert.match(calls.find(c=>c.q.startsWith("SELECT row_to_json(i)")).q,/i.status='delivered' AND i.intent='travel_enquiry'/);
});
test("configured GA4 sends only qualify_lead once; no raw data, historical timestamp and consent are preserved",async()=>{
 source=[intake()];process.env.GA4_MP_API_SECRET="mock_secret";const result=await conv.runQualifiedConversions();assert.equal(result.submitted,1);assert.equal(requests.length,1);
 const body=requests[0].body;assert.equal(body.events[0].name,"qualify_lead");assert.equal(body.events[0].params.lead_id,ref);assert.equal(body.events[0].params.session_id,Number(context.session_id));assert.equal(body.consent.ad_personalization,"DENIED");
 assert.doesNotMatch(JSON.stringify(body),/generate_lead|test_click|guest@example\.test|Test Person|Private personal details/);
 await conv.runQualifiedConversions();assert.equal(requests.length,1);
});
test("explicit 429 retry reuses event identity; ambiguous network delivery never retries blindly",async()=>{
 source=[intake()];process.env.GA4_MP_API_SECRET="mock_secret";mode="retry";await conv.runQualifiedConversions();const first=requests[0].body;mode="timeout";await conv.runQualifiedConversions();assert.deepEqual(requests[1].body,first);await conv.runQualifiedConversions();assert.equal(requests.length,2);assert.equal([...ledger.values()].find(r=>r.platform==="ga4").status,"uncertain");
});
test("old session omitted; 71-hour-old qualified events expire instead of fabricating a new timestamp",()=>{
 const row={event_id:"hct-q-test",ref,attribution:{...context,session_id:String(Math.floor(Date.now()/1000)-90000)},qualified_at:new Date(Date.now()-1000).toISOString()};
 assert.equal(conv.ga4Body(row).events[0].params.session_id,undefined);row.qualified_at=new Date(Date.now()-72*3600000).toISOString();assert.equal(conv.ga4Body(row),null);
});
test("no qualified conversion for business, support, rejected or awaiting review, and feature flag is inert",async()=>{
 for(const [status,intent] of [["ready","travel_enquiry"],["review","uncertain"],["rejected","malicious_spam"],["delivered","customer_support"],["delivered","business_partnership"]]){source=[{...intake(),status,intent}];await conv.runQualifiedConversions();assert.equal(ledger.size,0);}
 process.env.QUALIFIED_LEAD_CONVERSIONS_ENABLED="false";const previous=calls.length;await conv.runQualifiedConversions();assert.equal(calls.length,previous);
});

test("Google-only permission cannot grant other platforms, override a refusal or revive an unchecked form",()=>{
 const conversion={google_measurement:"google-v1"};
 for(const kind of ["gclid","wbraid","gbraid"]){
   const time="2026-12-21T01:00:00.000Z";
   const rows=conv.planQualifiedConversions(payload({conversion,formRecord:{ref,session:{time,params:{[kind]:"synthetic_test"}}}}));
   assert.equal(rows[1].attribution[kind],"synthetic_test");
   assert.equal(rows[1].attribution.click_at,time);
   assert.equal(rows[1].attribution.google_measurement,"google-v1");
   assert.equal(rows[1].reason,"awaiting_crm_confirmation");
   assert.equal(rows[0].status,"skipped");assert.equal(rows[2].status,"skipped");
   assert.equal(rows[1].attribution.ad_user_data,"unknown");
 }
 for(const key of ["analytics_storage","ad_storage","ad_user_data"]){
   const g=conv.planQualifiedConversions(payload({conversion:{...conversion,[key]:"denied"}}))[1];
   assert.equal(g.status,"skipped");assert.equal(g.attribution.gclid,undefined);
 }
 for(const value of ["off",true,"yes"]){
   assert.equal(conv.planQualifiedConversions(payload({conversion:{...context,google_measurement:value}}))[1].status,"skipped");
 }
});
