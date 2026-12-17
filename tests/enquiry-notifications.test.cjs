const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),Module=require("node:module"),ts=require("typescript");
require.extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const records=new Map(),calls=[],mails=[];let fail=false;
const native=Module._load;
Module._load=function(request,parent,main){
 if(parent?.filename.endsWith("/enquiry-notifications.ts")){
  if(request==="./crm-store")return {crmSql:async(q,p=[])=>{
   calls.push({q,p});
   if(q.startsWith("INSERT INTO enquiry_rule_daily"))return [];
   if(q.startsWith("SELECT id,reason")){assert.match(q,/notification_key=\x27review:\x27\|\|i\.id::text/);return records.has("review:synthetic-id")?[]:[{id:"synthetic-id",reason:"AI 暂不可用 https://bad.test"}];}
   if(q.startsWith("SELECT (("))return [{day:"2026-12-16"}];
   if(q.startsWith("SELECT 1 AS present"))return records.has(p[0])?[{present:1}]:[];
   if(q.startsWith("SELECT reason,sum"))return [{reason:"transfer_claim",count:3}];
   if(q.startsWith("SELECT intent,count"))return [{intent:"unsolicited_promotion",count:2}];
   if(q.startsWith("SELECT count(*)"))return [{count:1}];
   if(q.startsWith("INSERT INTO enquiry_internal_notifications")){if(!records.has(p[0]))records.set(p[0],{subject:p[1],body:p[2],sent:false});return [];}
   if(q.startsWith("SELECT notification_key"))return [...records].filter(([,r])=>!r.sent).map(([notification_key])=>({notification_key}));
   if(q.startsWith("UPDATE enquiry_internal_notifications SET attempts")){const r=records.get(p[0]);return r&&!r.sent?[r]:[];}
   if(q.startsWith("UPDATE enquiry_internal_notifications SET sent_at")){records.get(p[0]).sent=true;return [];}
   if(q.startsWith("UPDATE enquiry_internal_notifications SET next_run_at"))return [];
   throw Error("Unexpected SQL "+q);
  }};
  if(request==="./enquiry-mail")return {getEnquiryMailConfig:()=>({apiKey:"synthetic",from:"ops@example.test"})};
 }
 return native.call(this,request,parent,main);
};
const n=require("../src/lib/enquiry-notifications.ts");Module._load=native;
const oldFetch=global.fetch,flag=process.env.ENQUIRY_INTERNAL_NOTIFICATIONS_ENABLED,to=process.env.ENQUIRY_INTERNAL_TO_EMAIL;
test.beforeEach(()=>{records.clear();calls.length=0;mails.length=0;fail=false;process.env.ENQUIRY_INTERNAL_NOTIFICATIONS_ENABLED="true";process.env.ENQUIRY_INTERNAL_TO_EMAIL="owner@example.test";global.fetch=async(u,o)=>{mails.push({key:o.headers["Idempotency-Key"],body:JSON.parse(o.body)});return {ok:!fail,json:async()=>({id:"mock"})};};});
test.after(()=>{global.fetch=oldFetch;for(const [k,v] of [["ENQUIRY_INTERNAL_NOTIFICATIONS_ENABLED",flag],["ENQUIRY_INTERNAL_TO_EMAIL",to]])if(v===undefined)delete process.env[k];else process.env[k]=v;});
test("internal review alert and daily digest are separate from customer mails; no raw links or contacts",async()=>{
 assert.equal((await n.runEnquiryInternalNotifications()).sent,2);
 assert.equal(mails.length,2);
 assert.ok(mails.every(m=>m.body.subject.startsWith("[HCT INTERNAL]")&&m.body.to[0]==="owner@example.test"&&!m.body.reply_to));
 assert.doesNotMatch(mails[0].body.text,/bad\.test/);
 const digest=mails.find(m=>m.key.includes("digest:"));assert.match(digest.body.text,/合计：5 条/);assert.match(digest.body.text,/虚假转账领取诱导：3 条/);assert.match(digest.body.text,/无关商业推销：2 条/);
 assert.equal((await n.runEnquiryInternalNotifications()).sent,0);assert.equal(mails.length,2);
});
test("failed delivery retries same idempotency key and stored message",async()=>{fail=true;assert.equal((await n.runEnquiryInternalNotifications()).sent,0);const first=mails.slice();fail=false;assert.equal((await n.runEnquiryInternalNotifications()).sent,2);assert.deepEqual(mails.slice(2),first);});
test("hard rejection stores only date, source and fixed rule reason",async()=>{await n.recordRuleRejection("contact","transfer_claim");assert.deepEqual(calls[0].p,["contact","transfer_claim"]);assert.match(calls[0].q,/hits=enquiry_rule_daily.hits\+1/);});
test("disabled flag avoids all database and email activity",async()=>{process.env.ENQUIRY_INTERNAL_NOTIFICATIONS_ENABLED="false";await n.recordRuleRejection("contact","transfer_claim");assert.equal((await n.runEnquiryInternalNotifications()).sent,0);assert.equal(calls.length,0);assert.equal(mails.length,0);});
