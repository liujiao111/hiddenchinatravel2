import { randomUUID } from "node:crypto";
import { crmSql } from "./crm-store";
import { getEnquiryMailConfig } from "./enquiry-mail";
import type { SpamReason } from "./enquiry-spam";

const adminUrl="https://hiddenchinatravel.com/api/admin/crm";
const prefix="[HCT INTERNAL]";
const reasons:Record<SpamReason,string>={
 known_sender_domain:"已确认垃圾发送域名",
 transfer_claim:"虚假转账领取诱导",
 link_in_name_lure:"姓名字段含奖励链接诱导",
 unrelated_application_lure:"与旅游无关的申请照片链接诱导",
 reward_lure:"虚假奖品或奖励领取诱导"
};
const intents:Record<string,string>={unsolicited_promotion:"无关商业推销",malicious_spam:"恶意垃圾咨询"};
export const internalNotificationsEnabled=()=>process.env.ENQUIRY_INTERNAL_NOTIFICATIONS_ENABLED==="true";
// Fixed labels only: never copy contact information, submitted URLs or
// untrusted free text into the internal notification email.
export function ruleReasonLabel(reason:string){return reasons[reason as SpamReason]||"其他基础安全规则";}
export function intentLabel(intent:string){return intents[intent]||"其他隔离原因";}
export function buildReviewNotice(id:string,reason:string){
 const failure=/超时|暂不可用/.test(reason);
 return {subject:prefix+" 待人工审核咨询",body:[
 "有一条官网咨询需要人工审核，尚未进入正常销售或自动回复流程。",
 "原因："+(failure?"AI 暂不可用或任务超时":"AI 无法可靠确认业务意图或证据不足"),
 "审核编号："+id,"请登录 CRM → 咨询审核，查看原始咨询并确认是否有效。",
 adminUrl,"此为系统内部通知，不是客户来信，请勿自动回复。"
 ].join("\n")};
}
type Group={label:string;count:number};
export function buildSpamDigest(day:string,ruleGroups:Group[],aiGroups:Group[],pending:number){
 const total=(a:Group[])=>a.reduce((n,r)=>n+r.count,0);
 const section=(a:Group[])=>a.length?a.map(r=>"- "+r.label+"："+r.count+" 条").join("\n"):"- 无";
 return {subject:prefix+" 垃圾咨询日报 · "+day,body:[
 "统计日期："+day+"（日本时间，00:00–24:00）",
 "垃圾拦截 / 隔离合计："+(total(ruleGroups)+total(aiGroups))+" 条",
 "基础规则拦截："+total(ruleGroups)+" 条",section(ruleGroups),
 "AI / 人工隔离："+total(aiGroups)+" 条",section(aiGroups),
 "当前待人工审核："+pending+" 条（不计入垃圾合计）",
 "基础规则只记录脱敏计数；AI 隔离按统计日内提交且当前仍被隔离的咨询计算。",
 "内容摘要使用固定分类描述，不附原始链接、邮箱或电话。详细原文请在 CRM 咨询审核查看。",
 adminUrl,"此为系统内部通知，不是客户来信，请勿自动回复。"
 ].join("\n")};
}
export async function recordRuleRejection(source:"contact"|"business"|"journey"|"checkout",reason:SpamReason){
 if(!internalNotificationsEnabled())return;
 try{
  await crmSql("INSERT INTO enquiry_rule_daily(day,source,reason,hits) VALUES((now() AT TIME ZONE 'Asia/Tokyo')::date,$1,$2,1) ON CONFLICT(day,source,reason) DO UPDATE SET hits=enquiry_rule_daily.hits+1",[source,reason]);
 }catch{console.error("[enquiry-internal] rule count unavailable");}
}
async function queue(key:string,mail:{subject:string;body:string}){
 await crmSql("INSERT INTO enquiry_internal_notifications(notification_key,subject,body) VALUES($1,$2,$3) ON CONFLICT(notification_key) DO NOTHING",[key,mail.subject,mail.body]);
}
async function prepareNotifications(){
 // Review notices are generated on the next scheduled pass, including
 // exhausted AI retries. Existing rows receive at most one alert.
 const reviews=await crmSql("SELECT id,reason FROM enquiry_intakes i WHERE status='review' AND NOT EXISTS(SELECT 1 FROM enquiry_internal_notifications n WHERE n.notification_key='review:'||i.id::text) ORDER BY updated_at,id LIMIT 12");
 for(const r of reviews){const id=String(r.id);await queue("review:"+id,buildReviewNotice(id,String(r.reason||"")));}
 // Reuse the five-minute cron. At/after 09:00 JST snapshot the prior day
 // once, and keep the exact body in the outbox for idempotent retries.
 const dates=await crmSql("SELECT ((now() AT TIME ZONE 'Asia/Tokyo')::date-1)::text AS day WHERE extract(hour FROM now() AT TIME ZONE 'Asia/Tokyo')>=9");
 const day=dates[0]?.day;
 if(typeof day!=="string")return;
 const key="digest:"+day;
 if((await crmSql("SELECT 1 AS present FROM enquiry_internal_notifications WHERE notification_key=$1",[key])).length)return;
 const rules=await crmSql("SELECT reason,sum(hits)::int AS count FROM enquiry_rule_daily WHERE day=$1::date GROUP BY reason ORDER BY reason",[day]);
 const quarantined=await crmSql("SELECT intent,count(*)::int AS count FROM enquiry_intakes WHERE status='rejected' AND created_at>=($1::date::timestamp AT TIME ZONE 'Asia/Tokyo') AND created_at<(($1::date+1)::timestamp AT TIME ZONE 'Asia/Tokyo') AND COALESCE(payload#>>'{intake,name}','') NOT LIKE 'HCT QA TEST - %' GROUP BY intent ORDER BY intent",[day]);
 const pending=await crmSql("SELECT count(*)::int AS count FROM enquiry_intakes WHERE status='review'");
 await queue(key,buildSpamDigest(day,rules.map(r=>({label:ruleReasonLabel(String(r.reason)),count:Number(r.count)})),quarantined.map(r=>({label:intentLabel(String(r.intent)),count:Number(r.count)})),Number(pending[0]?.count||0)));
}
async function deliver(key:string){
 const token=randomUUID();
 const rows=await crmSql("UPDATE enquiry_internal_notifications SET attempts=attempts+1,first_attempt_at=COALESCE(first_attempt_at,now()),lease_token=$2::uuid,lease_until=now()+interval '5 minutes' WHERE notification_key=$1 AND sent_at IS NULL AND next_run_at<=now() AND (lease_until IS NULL OR lease_until<now()) AND attempts<8 AND (first_attempt_at IS NULL OR first_attempt_at>now()-interval '23 hours') RETURNING subject,body",[key,token]);
 if(!rows.length)return false;
 try{
  const {apiKey,from}=getEnquiryMailConfig();
  const to=process.env.ENQUIRY_INTERNAL_TO_EMAIL?.trim();
  if(!apiKey||!from||!to)throw Error("internal mail config missing");
  const response=await fetch("https://api.resend.com/emails",{method:"POST",redirect:"error",signal:AbortSignal.timeout(8000),headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json","Idempotency-Key":"hct-internal-"+key},body:JSON.stringify({from,to:[to],subject:rows[0].subject,text:rows[0].body})});
  if(!response.ok||typeof (await response.json()).id!=="string")throw Error("internal notification unavailable");
  await crmSql("UPDATE enquiry_internal_notifications SET sent_at=now(),lease_token=NULL,lease_until=NULL WHERE notification_key=$1 AND lease_token=$2::uuid",[key,token]);
  return true;
 }catch{
  await crmSql("UPDATE enquiry_internal_notifications SET next_run_at=now()+interval '5 minutes',lease_token=NULL,lease_until=NULL WHERE notification_key=$1 AND lease_token=$2::uuid",[key,token]);
  console.error("[enquiry-internal] notification deferred");
  return false;
 }
}
export async function runEnquiryInternalNotifications(){
 if(!internalNotificationsEnabled())return {sent:0};
 await prepareNotifications();
 const rows=await crmSql("SELECT notification_key FROM enquiry_internal_notifications WHERE sent_at IS NULL AND next_run_at<=now() AND (lease_until IS NULL OR lease_until<now()) AND attempts<8 AND (first_attempt_at IS NULL OR first_attempt_at>now()-interval '23 hours') ORDER BY created_at LIMIT 8");
 const results=await Promise.allSettled(rows.map(r=>deliver(String(r.notification_key))));
 return {sent:results.filter(r=>r.status==="fulfilled"&&r.value).length};
}
