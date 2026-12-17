const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Module=require("node:module");
const ts=require("typescript");
require.extensions[".ts"]=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
const spam=require("../src/lib/enquiry-spam.ts");
const sqlCalls=[],created=[],notified=[],enriched=[],saved=[],deferred=[];
let state=null,decision=null,aiFailure=false,mailFailure=false;
const id="11111111-1111-4111-8111-111111111111",leadId="22222222-2222-4222-8222-222222222222";
const native=Module._load;
const db={
 crmSql:async(q,p=[])=>{
  sqlCalls.push({q,p});
  if(q.startsWith("INSERT INTO enquiry_intakes")){state={id,payload:JSON.parse(p[2]),status:"pending",intent:null,classification_attempts:0,delivery_attempts:0};return [{id}];}
  if(q.includes("SET status='classifying'")&&q.includes("WITH claimed")){
   if(state?.status!=="pending")return [];
   state.status="classifying";state.classification_attempts++;return [{data:JSON.stringify(state)}];
  }
  if(q.startsWith("UPDATE enquiry_intakes SET status=$3,intent=$4")){
   Object.assign(state,{status:p[2],intent:p[3],reason:p[4],evidence:p[5]});return [];
  }
  if(q.includes("classification_attempts>=5 THEN 'review'")){
   state.status=state.classification_attempts>=5?"review":"pending";return [];
  }
  if(q.includes("SET status='delivering'")&&q.includes("WITH claimed")){
   if(state?.status!=="ready")return [];
   state.status="delivering";state.delivery_attempts++;return [{data:JSON.stringify(state)}];
  }
  if(q.includes("SET status='delivered'")){state.status="delivered";return [{id}];}
  if(q.includes("SET status='ready'")&&q.includes("status='delivering'")){state.status="ready";return [];}
  throw Error("Unexpected SQL "+q);
 },
 createLead:async input=>{created.push(input);return leadId;}
};
Module._load=function(request,parent,main){
 if(parent?.filename.endsWith("/enquiry-screening.ts")){
  if(request==="./crm-store")return db;
  if(request==="./crm-ai")return {redact:(s,known)=>{for(const v of known)if(typeof v==="string"&&v.length>=3)s=s.split(v).join("[redacted]");return s.replace(/https?:\/\/[^\s]+/gi,"[link]").replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,"[email]");},processLeadAI:async id=>{enriched.push(id);}};
  if(request==="./enquiry-mail")return {getEnquiryMailConfig:()=>({apiKey:"synthetic",from:"team@example.test",to:"ops@example.test"})};
  if(request==="./lead-ref")return {saveFormRecord:async r=>saved.push(r)};
  if(request==="next/server")return {after:fn=>{deferred.push(fn);}};
 }
 return native.call(this,request,parent,main);
};
const s=require("../src/lib/enquiry-screening.ts");
// Restore after the dynamic import is exercised; enqueue can also safely defer
// if the test runner does not support Next after().
Module._load=native;
const input=(requirements,extra={})=>({channel:"form",name:"Synthetic Guest",email:"guest@example.test",whatsapp:"+12025550123",service:"Yunnan Journey",requirements,...extra});
const valid=(intent,evidence,confidence="high")=>({intent,evidence,confidence,reason:"测试分类"});
const payload=(requirements,extra={})=>({intake:input(requirements,extra),mail:{subject:"Synthetic enquiry",text:"Original mail",replyTo:"guest@example.test"}});
const oldFetch=global.fetch,oldKey=process.env.DEEPSEEK_API_KEY;
test.beforeEach(()=>{state=null;decision=null;aiFailure=false;mailFailure=false;for(const a of [sqlCalls,created,notified,enriched,saved,deferred])a.length=0;process.env.DEEPSEEK_API_KEY="synthetic";global.fetch=async(url,init)=>{
 const body=JSON.parse(init.body);
 if(String(url).includes("deepseek.com")){
  assert.equal(body.messages[0].role,"system");
  assert.doesNotMatch(body.messages[1].content,/guest@example\.test|12025550123|Synthetic Guest|https?:\/\//);
  return aiFailure?{ok:false,status:503}:{ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(decision)}}]})};
 }
 if(String(url).includes("resend.com")){notified.push({body,key:init.headers["Idempotency-Key"]});return mailFailure?{ok:false,status:503}:{ok:true,json:async()=>({id:"mock-mail"})};}
 throw Error("unexpected fetch");
};});
test.after(()=>{global.fetch=oldFetch;if(oldKey===undefined)delete process.env.DEEPSEEK_API_KEY;else process.env.DEEPSEEK_API_KEY=oldKey;});
test("high-confidence rules catch link lures in body/name without blanket language or URL blocking",()=>{
 const check=(i,domains)=>spam.detectEnquirySpam({name:i.name,email:i.email,message:i.requirements},domains);
 assert.equal(check(input("Photos for my escort application are uploaded. Preview: https://example.test/a")),"unrelated_application_lure");
 assert.equal(check(input("x",{name:"Вам перевод 100 руб. получить тут https://example.test/a"})),"transfer_claim");
 assert.equal(check(input("Please quote a private tour",{email:"person@blocked.example"}),"blocked.example"),"known_sender_domain");
 for(const msg of ["Здравствуйте! Мы хотим тур в Юньнань.","您好，想去云南旅游","Hi, can you help?","How much for 2 people?","Our itinerary: https://example.test/plan","We require an escort for our travel application and a guide; photos at https://example.test/plan","We are a DMC partner in Malaysia."])assert.equal(check(input(msg),""),null,msg);
});
test("six intent decisions require evidence; weak and fabricated evidence stay in review",()=>{
 for(const [intent,msg] of [["travel_enquiry","Please arrange a private Yunnan tour"],["business_partnership","We seek a local DMC partner"],["customer_support","Please amend my existing booking"],["unsolicited_promotion","Buy 100 backlinks"],["malicious_spam","Claim your fake transfer"],["uncertain","Hello"]]){
  const d=s.validateScreeningDecision(valid(intent,msg),s.screeningContext(input(msg)));assert.equal(d.intent,intent);
 }
 for(const raw of [valid("travel_enquiry","invented quote"),valid("travel_enquiry","Yunnan Journey"),valid("business_partnership","Hello","low"),valid("malicious_spam","[link]"),{intent:"unknown"}])assert.equal(s.validateScreeningDecision(raw,s.screeningContext(input("Hello https://example.test"))).intent,"uncertain");
});
test("privacy-filtered classifier does not forward full contacts or URLs",async()=>{
 const i=input("Synthetic Guest guest@example.test +12025550123 wants a private tour. https://example.test/a www.example.test/b");
 const ctx=s.screeningContext(i);assert.doesNotMatch(JSON.stringify(ctx),/guest@example\.test|12025550123|Synthetic Guest|example\.test\/a|www\.example\.test/);
 decision=valid("travel_enquiry","private tour");assert.equal((await s.classifyEnquiry(i)).intent,"travel_enquiry");
});
test("receipt is durable before any CRM or mail effects; rejected and uncertain items are isolated",async()=>{
 await s.enqueueEnquiry(payload("Buy 100 backlinks"));
 assert.equal(state.status,"pending");assert.equal(created.length,0);assert.equal(notified.length,0);
 decision=valid("unsolicited_promotion","Buy 100 backlinks");
 await s.processEnquiryIntake(id);
 assert.equal(state.status,"rejected");assert.equal(created.length,0);assert.equal(notified.length,0);
 await s.enqueueEnquiry(payload("Hello there"));
 decision=valid("travel_enquiry","Hello there","low");
 await s.processEnquiryIntake(id);
 assert.equal(state.status,"review");assert.equal(created.length,0);assert.equal(notified.length,0);
});
test("approved travel, business and support route to distinct intents; only travel sends guest acknowledgement",async()=>{
 for(const [intent,msg,category] of [["travel_enquiry","Please arrange a tour","travel"],["business_partnership","Local DMC partnership","business"],["customer_support","Change existing booking","review"]]){
  const p=payload(msg);p.acknowledgement={to:"guest@example.test",subject:"Synthetic acknowledgement",text:"Received"};
  await s.enqueueEnquiry(p);decision=valid(intent,msg);const before=notified.length;
  await s.processEnquiryIntake(id);
  assert.equal(state.status,"delivered");assert.equal(created.at(-1).category,category);assert.equal(created.at(-1).details.screening_intent,intent);
  assert.equal(notified.length-before,intent==="travel_enquiry"?2:1);
  assert.match(notified[before].key,/^enquiry-screening-.*-operator$/);
 }
});
test("AI failure preserves intake and prevents side effects; delivery retries keep stable idempotency key",async()=>{
 await s.enqueueEnquiry(payload("Please arrange a tour"));aiFailure=true;
 await s.processEnquiryIntake(id);assert.equal(state.status,"pending");assert.equal(created.length,0);assert.equal(notified.length,0);
 aiFailure=false;decision=valid("travel_enquiry","Please arrange a tour");mailFailure=true;
 await s.processEnquiryIntake(id);assert.equal(state.status,"ready");assert.equal(notified.length,1);
 const key=notified[0].key;mailFailure=false;await s.processEnquiryIntake(id);
 assert.equal(state.status,"delivered");assert.equal(notified[1].key,key);
});
test("source routes stage before CRM and mail, payment checkout keeps its separate path, and accepted pending receipt uses the legacy-compatible conversion dispatcher",()=>{
 const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
 const contact=read("src/app/api/enquiry/route.ts");assert.ok(contact.indexOf("await enqueueEnquiry")<contact.indexOf("await captureCrm(intake)"));assert.match(contact,/screeningPending:true/);
 const custom=read("src/app/api/custom-journey/route.ts");assert.ok(custom.indexOf("await createDirectDriverCheckout")<custom.indexOf("await enqueueEnquiry"));assert.match(custom,/screeningPending:true/);
 for(const p of ["contact-form","custom-journey-form","package-enquiry-form","preview-enquiry-form","quick-ask","yunnan-private-driver-booking"])assert.match(read("src/components/"+p+".tsx"),/trackAcceptedEnquiry\((?:result|data),/);
});

test("driver enquiry screening prioritizes the visitor narrative over generated metadata",()=>{
 const raw=["Day 1: Xizhou + Zhoucheng walking day; Day 2: Cangshan hike (Zhonghe chairlift / Jade Belt Road)","PRODUCT ID: custom-multi-day","CATEGORY: custom","Service: Custom & Multi-Day Driver","Travel date: 2026-12-19","Pickup: Yupin Villa, Dali","Passengers: 3 adults, 0 children","Requirements: Hello! We are 3 adults (siblings) in Dali 18-21 Dec. We would like a car plus an ENGLISH-SPEAKING GUIDE for two day trips from our villa: Sat 19 Dec, a relaxed walking day in Xizhou and Zhoucheng (Saturday market, Bai courtyards, rice fields, tie-dye if possible). Sun 20 Dec, a Cangshan hike, ideally Zhonghe chairlift and the Jade Belt Road, starting early because of the afternoon wind; a moderate walk is fine. Could you quote for one or both days? We also travel to Xishuangbanna and Jingmai from 23-29 Dec and may need help there too. We arrive in Dali tomorrow evening, so a quick reply by email would be great. Thank you!"].join("\n");
 const ctx=s.screeningContext(input(raw,{service:"Private driver",travelTiming:"2026-12-19",party:"3 adults, 0 children"}));
 assert.match(ctx.message,/car plus an ENGLISH-SPEAKING GUIDE/);
 assert.match(ctx.message,/Could you quote for one or both days/);
 assert.match(ctx.message,/Xizhou \+ Zhoucheng/);
 assert.doesNotMatch(ctx.message,/PRODUCT ID:|CATEGORY:|Pickup:|Passengers:/);
 const evidence="car plus an ENGLISH-SPEAKING GUIDE";
 assert.equal(s.validateScreeningDecision(valid("travel_enquiry",evidence),ctx).intent,"travel_enquiry");
 const sparse=s.screeningContext(input("Travelers selected: 3–4\nPRODUCT ID: custom-journey\nEnquiry page: https://example.test/?gclid=secret",{service:"Custom journey",travelTiming:"2026-12",party:"3–4"}));
 assert.match(sparse.message,/Travelers selected/);
 assert.doesNotMatch(sparse.message,/gclid|example\.test|PRODUCT ID/);
 assert.equal(s.validateScreeningDecision(valid("travel_enquiry","Travelers selected"),sparse).intent,"uncertain");
});
