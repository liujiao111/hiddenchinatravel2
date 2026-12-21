import { createHmac } from "node:crypto";
import { loginUser, currentUser, logoutUser, readToken, listUsers, userInput, createUser, updateUser, actorKey } from "@/lib/crm-accounts";

import { findWhatsAppSource, WHATSAPP_REF_PATTERN } from "@/lib/whatsapp-ref-store";
import { categories, statuses, channels, clean, crmConfigured, createLead, listLeads, dashboard, leadDetail, updateLead, addNote, attachRef, isUuid, optionalDays, optionalDate, CrmTripDateError, crmSql, workTasks, workbench, overviewDashboard, assignmentUsers, assignLeads, resolveImportReview } from "@/lib/crm-store";
import { processLeadAI } from "@/lib/crm-ai";
import { listEnquiryScreening, reviewEnquiry, retryEnquiryDelivery, runDueEnquiryScreening } from "@/lib/enquiry-screening";
import { enquiryIntents, type EnquiryIntent } from "@/lib/enquiry-spam";
import { crmHtml } from "./ui";
import { handleCrmFiles } from "../../../../lib/crm-files";
import { CrmFileError, MAX_FILE_JSON } from "../../../../lib/crm-files-policy";
import { contactFilters, listContactEvents, contactEventDetail, contactCustomerSearch } from "@/lib/contact-events";
import { can, mayList, mayRecord, nextRecord, redactFinance, financialKey, overviewKeys, overviewRange, ownedScope, parseMenus, type Scope, type OverviewKey } from "../../../../lib/crm-permissions";


// Amounts are cumulative, in the order currency. Unknown is not zero.
function preparePaymentPatch(old:Record<string,unknown>,patch:Record<string,unknown>){
  const has=(key:string)=>Object.hasOwn(patch,key);
  const amount=(v:unknown)=>{if(v==null||v==="")return null;if((typeof v!=="string"&&typeof v!=="number")||!/^\d{1,10}(\.\d{1,2})?$/.test(String(v)))throw Error("金额必须为非负数字，最多两位小数");return Number(v);};
  const quote=amount(has("quote_amount")?patch.quote_amount:old.quote_amount);
  let received=amount(old.received_amount);
  if(has("currency")&&patch.currency!==old.currency&&received!==null&&received>0&&!has("received_amount"))throw Error("更改币种时，请同时核实并重新填写累计已收款");
  if(has("received_amount")){received=amount(patch.received_amount);patch.received_amount=received===null?null:String(received);}
  else if(has("payment_status")&&received===null){
    if(patch.payment_status==="paid_confirmed"&&quote!==null){received=quote;patch.received_amount=String(quote);}
    else if(patch.payment_status==="unpaid"){received=0;patch.received_amount="0";}
  }
  if(has("received_amount")||received!==null&&(has("quote_amount")||has("payment_status"))){
    patch.payment_status=received===null?"unknown":quote!==null&&received>=quote?"paid_confirmed":received===0?"unpaid":"deposit_confirmed";
  }
}

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store, no-cache, max-age=0, must-revalidate","CDN-Cache-Control":"no-store","Cloudflare-CDN-Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"};
const cookie="hct_crm_session";
const base="/api/admin/crm";
const json=(body:unknown,status=200,extra:Record<string,string>={})=>Response.json(body,{status,headers:{...headers,...extra}});
const secret=()=>process.env.CRM_ADMIN_SECRET || "";
async function loginLimit(request:Request) {
  const now=Date.now(), bucket=Math.floor(now/600000);
  const addr=(request.headers.get("x-vercel-forwarded-for")||request.headers.get("x-real-ip")||"unknown").trim().slice(0,100);
  const hash=createHmac("sha256",secret()).update("crm-login:"+addr).digest("hex");
  const rows=await crmSql("WITH expired AS (DELETE FROM crm_login_limits WHERE bucket<$1::bigint-2), attempt AS (INSERT INTO crm_login_limits(bucket,client_hash) VALUES($1::bigint,$2) ON CONFLICT(bucket,client_hash) DO UPDATE SET attempts=LEAST(crm_login_limits.attempts+1,7) RETURNING attempts) SELECT attempts FROM attempt",[bucket,hash]);
  if(!rows.length)throw Error("CRM login rate limit returned no row");
  return {allowed:Number(rows[0].attempts)<=6,retryAfter:Math.max(1,Math.ceil(((bucket+1)*600000-now)/1000))};
}
function sessionCookie(value:string,age:number){return cookie+"="+value+"; Path="+base+"; HttpOnly; Secure; SameSite=Strict; Max-Age="+age;}
export async function GET(request:Request){
  if(new URL(request.url).searchParams.get("health")==="1"){
    try{
      if(!crmConfigured()||secret().length<6)throw Error("config");
      await crmSql("SELECT 1 FROM crm_login_limits LIMIT 1");
      await crmSql("SELECT menu_permissions,finance_access,export_access,own_records_only FROM crm_users LIMIT 1");
      await crmSql("SELECT 1 FROM crm_sessions LIMIT 1");
      await crmSql("SELECT 1 FROM crm_audit_logs LIMIT 1");
      await dashboard();
      const range=overviewRange("month",null,null);if(!range)throw Error("overview date");
      for(const key of overviewKeys){await overviewDashboard(undefined,key,range.from,range.to);await workbench(undefined,key);}
      const list=await listLeads("","","",0);
      if(list.items.length && typeof list.items[0]?.id==="string" && !(await leadDetail(list.items[0].id)))throw Error("detail");
      // Protected Preview only: exercise the real login handler and database limiter.
      // Never return the session, credentials or customer data from this probe.
      if(process.env.VERCEL_ENV==="preview"){
        const url=new URL(request.url);url.search="";
        const probe=(body:unknown,cookieValue="")=>POST(new Request(url,{method:"POST",headers:{"content-type":"application/json",origin:url.origin,"sec-fetch-site":"same-origin","x-vercel-forwarded-for":"crm-preview-readiness-probe",cookie:cookieValue},body:JSON.stringify(body)}));
        const denied=await probe({action:"list"});if(denied.status!==401)throw Error("unauthenticated list");
        const login=await probe({action:"login",username:"admin",password:secret()});if(login.status!==200)throw Error("login probe "+login.status);
        const session=login.headers.get("set-cookie")?.split(";")[0];if(!session)throw Error("session");
        const authList=await probe({action:"list"},session);if(authList.status!==200)throw Error("authenticated list");
        if((await probe({action:"list"},session+"tampered")).status!==401)throw Error("tampered session");
        if((await probe({action:"users_list"},session)).status!==200)throw Error("admin users");
        if((await probe({action:"logout"},session)).status!==200 || (await probe({action:"list"},session)).status!==401)throw Error("logout revocation");
        return json({ready:true,login:true,list:true,detail:true,accounts:true});
      }
      return json({ready:true});
    }catch(error){console.error("[crm] readiness failed",error instanceof Error?error.message:"unknown");return json({ready:false},503);}
  }
  return new Response(crmHtml,{headers:{...headers,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; img-src 'self' https://img.hiddenchinatravel.com; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}});
}
export async function POST(request:Request){
  const origin=request.headers.get("origin"), site=request.headers.get("sec-fetch-site");
  if(origin!==new URL(request.url).origin || (site&&site!=="same-origin"))return json({error:"Forbidden"},403);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return json({error:"Invalid content type"},415);
  if(!crmConfigured()||secret().length<6)return json({error:"CRM 暂未配置"},503);
  let data:Record<string,unknown>;
  try{const length=Number(request.headers.get("content-length")||0);if(length>MAX_FILE_JSON)return json({error:"请求过长"},413);const raw=await request.text();if(raw.length>MAX_FILE_JSON)return json({error:"请求过长"},413);data=JSON.parse(raw);if(!data||typeof data!=="object"||Array.isArray(data))throw Error();if(raw.length>30000&&data.action!=="files_chunk")return json({error:"请求过长"},413);}catch{return json({error:"Invalid JSON"},400);}
  if(data.action==="login"){
    try{const limit=await loginLimit(request);if(!limit.allowed)return json({error:"尝试次数过多，请稍后再试"},429,{"Retry-After":String(limit.retryAfter)});}catch(error){console.error("[crm] login limit unavailable",error instanceof Error?error.message:"unknown");return json({error:"登录服务数据库连接异常"},503);}
    try {
      // Missing username is compatible with existing admin-only clients; new UI sends it explicitly.
      const login=await loginUser(data.username===undefined?"admin":data.username,data.password,secret());
      if(!login)return json({error:"账号或密码错误"},401);
      return json({ok:true,user:login.user},200,{"Set-Cookie":sessionCookie(login.token,8*3600)});
    }catch{console.error("[crm] authentication unavailable");return json({error:"登录服务暂不可用"},503);}
  }
  const token=readToken(request,cookie);
  if(data.action==="logout"){
    try{await logoutUser(token);return json({ok:true},200,{"Set-Cookie":sessionCookie("",0)});}
    catch{return json({error:"退出失败，请重试"},503,{"Set-Cookie":sessionCookie("",0)});}
  }
  let user;
  try{user=await currentUser(token,secret());}catch{return json({error:"登录验证暂不可用"},503);}
  if(!user)return json({error:"请登录"},401);
  const ownKey=user.role==="admin"?"admin":String(user.id);
  const scope:Scope=user.role==="admin"?undefined:user.own_records_only?ownedScope(user.menu_permissions,ownKey):user.menu_permissions;
  const finance=user.role==="admin"||user.finance_access;
  const exportAccess=user.role==="admin"||user.export_access;
  const safeData=<T>(value:T)=>finance?value:redactFinance(value);
  const forbidden=()=>json({error:"没有此项操作权限"},403);
  const allowedLead=async(id:string)=>{const lead=await leadDetail(id);return lead&&mayRecord(scope,lead)?lead:null;};
  try{
    if(typeof data.action==="string"&&data.action.startsWith("files_"))return json(await handleCrmFiles(data,{actor:actorKey(user),admin:user.role==="admin",finance,secret:secret(),allowedLead}));
    if(data.action==="users_list"||data.action==="user_create"||data.action==="user_update"){
      if(user.role!=="admin")return json({error:"仅管理员可操作"},403);
      if(data.action==="users_list")return json({items:await listUsers()});
      const creating=data.action==="user_create",input=userInput(data,creating);
      if(!input)return json({error:"账号格式、姓名或密码无效（账号3–40字符，密码至少6字符）"},400);
      if(creating){const id=await createUser(input);return id?json({id},201):json({error:"账号已存在"},409);}
      if(!isUuid(data.id))return json({error:"Invalid ID"},400);
      return await updateUser(data.id,input)?json({ok:true}):json({error:"账号已存在或用户不存在"},409);
    }
    switch(data.action){
      case "identity":return json({user});
      case "contact_list": {
        if(user.role!=="admin")return forbidden();
        const filter=contactFilters(data);if(!filter)return json({error:"筛选无效"},400);
        return json(await listContactEvents(filter));
      }
      case "contact_detail": {
        if(user.role!=="admin")return forbidden();
        const ref=clean(data.ref,60).toUpperCase();
        const result=await contactEventDetail(ref);return result?json(result):json({error:"未找到记录"},404);
      }
      case "contact_customers": {
        if(user.role!=="admin")return forbidden();
        return json({items:await contactCustomerSearch(clean(data.search,120))});
      }
      case "contact_attach": {
        if(user.role!=="admin")return forbidden();
        if(!isUuid(data.id)||!(await allowedLead(data.id)))return json({error:"未找到客户"},404);
        const ref=clean(data.ref,60).toUpperCase();
        if(!WHATSAPP_REF_PATTERN.test(ref))return json({error:"REF 格式无效"},400);
        const record=await findWhatsAppSource(ref);
        if(!record)return json({error:"来源记录不存在"},404);
        return await attachRef(data.id,ref,{...record,match_method:"manual"},actorKey(user),scope)?json({ok:true}):json({error:"该 REF 已关联其他客户"},409);
      }
      case "screening_list":{
        if(user.role!=="admin")return forbidden();
        const filter=data.filter??"",page=Number(data.page??0);
        if(typeof filter!=="string"||!["","pending","review","rejected","ready","delivered"].includes(filter)||!Number.isInteger(page)||page<0||page>2000)return json({error:"筛选无效"},400);
        return json(await listEnquiryScreening(filter,page));
      }
      case "screening_review":{
        if(user.role!=="admin")return forbidden();
        if(!isUuid(data.id)||typeof data.intent!=="string"||!enquiryIntents.includes(data.intent as EnquiryIntent)||data.intent==="uncertain")return json({error:"审核参数无效"},400);
        return await reviewEnquiry(data.id,data.intent as EnquiryIntent,actorKey(user))?json({ok:true}):json({error:"记录正在处理或状态已改变，请刷新"},409);
      }
      case "screening_retry":{
        if(user.role!=="admin")return forbidden();
        if(!isUuid(data.id))return json({error:"记录无效"},400);
        return await retryEnquiryDelivery(data.id,actorKey(user))?json({ok:true}):json({error:"任务正在处理或已超出邮件幂等窗口，请人工核实发送状态"},409);
      }
      case "screening_run":{
        if(user.role!=="admin")return forbidden();
        return json(await runDueEnquiryScreening());
      }
      case "assignment_users":return json({items:await assignmentUsers()});
      case "assign": {
        if(user.role!=="admin")return forbidden();
        if(!Array.isArray(data.ids)||data.ids.length<1||data.ids.length>100||data.ids.some(id=>!isUuid(id))||new Set(data.ids).size!==data.ids.length||!(data.target===null||data.target==="admin"||isUuid(data.target)))return json({error:"分配参数无效"},400);
        return await assignLeads(data.ids as string[],data.target as string|null,actorKey(user))?json({ok:true}):json({error:"分配失败：账号已停用、无对应业务权限或记录已变化，请刷新"},409);
      }
      case "summary": {
        const personal=data.overview==="myWork";
        const key=personal?"overview":data.overview??"overview";
        if(typeof key!=="string"||!(overviewKeys as readonly string[]).includes(key))return json({error:"经营概览无效"},400);
        const overview=key as OverviewKey;
        if(!personal&&!can(scope,overview))return forbidden();
        const readScope=personal?ownedScope(scope,ownKey):scope;
        // Keep existing clients compatible; new dashboard always supplies a period.
        if(!personal&&data.period===undefined&&overview==="overview")return json(safeData({...await dashboard(scope),workbench:await workbench(scope)}));
        const range=overviewRange(data.period??"month",data.from,data.to);
        if(!range)return json({error:"请选择有效日期范围，结束日期不得晚于今日"},400);
        const [metrics,work]=await Promise.all([overviewDashboard(readScope,overview,range.from,range.to),workbench(readScope,overview)]);
        return json(safeData({...metrics,workbench:work,overview,period:data.period??"month"}));
      }
      case "list": case "export_list": {
        if(data.action==="export_list"&&!exportAccess)return forbidden();
        const category=clean(data.category,20),status=clean(data.status,30),page=Number(data.page||0),view=clean(data.view,20),task=clean(data.task,30),serviceFilter=clean(data.serviceFilter,30);
        if(!["","private_tour","private_driver","unknown"].includes(serviceFilter)||(task&&!workTasks.includes(task as typeof workTasks[number]))||(category&&!categories.includes(category as typeof categories[number]))||(status&&!statuses.includes(status as typeof statuses[number])&&!["active","converted"].includes(status))||!["","customers","orders","business"].includes(view)||(data.reviewOnly!=null&&typeof data.reviewOnly!=="boolean")||!Number.isInteger(page)||page<0||page>2000)return json({error:"筛选条件无效"},400);
        if(!mayList(scope,view,serviceFilter))return forbidden();
        let from:string|null=null,to:string|null=null,bookedFrom:string|null=null,bookedTo:string|null=null;
        try{
          if([data.from,data.to,data.bookedFrom,data.bookedTo].some(v=>v!=null&&typeof v!=="string"))throw Error("Invalid date");
          from=optionalDate(data.from);to=optionalDate(data.to);bookedFrom=optionalDate(data.bookedFrom);bookedTo=optionalDate(data.bookedTo);
        }catch{return json({error:"日期格式无效"},400);}
        if((from&&to&&from>to)||(bookedFrom&&bookedTo&&bookedFrom>bookedTo))return json({error:"开始日期不能晚于结束日期"},400);
        const args=[clean(data.search,120),category,status,page,from,to,view,data.reviewOnly===true,task,serviceFilter,bookedFrom,bookedTo] as const;
        const ownerFilter=data.ownerFilter??"";
        if(typeof ownerFilter!=="string"||!(["","admin","unassigned"].includes(ownerFilter)||isUuid(ownerFilter)))return json({error:"负责人筛选无效"},400);
        return json(safeData(await (scope===undefined&&!ownerFilter?listLeads(...args):listLeads(...args,scope,ownerFilter))));
      }
      case "detail": {
        if(!isUuid(data.id))return json({error:"Invalid ID"},400);
        const lead=await allowedLead(data.id);if(!lead)return json({error:"未找到客户"},404);
        // Derive editor capabilities from the authenticated session on every
        // detail request, rather than relying on a cached browser identity.
        const details=lead.details as Record<string,unknown>|null;
        const editor={can_assign:user.role==="admin",assignment_users:user.role==="admin"?await assignmentUsers():[],can_resolve_import_review:finance&&lead.category==="travel"&&typeof details?.review==="string"};
        return json({...safeData(lead),editor});
      }
      case "create":{
        const channel=clean(data.channel,20),category=clean(data.category,20)||"review";
        if(!channels.includes(channel as typeof channels[number])||!categories.includes(category as typeof categories[number]))return json({error:"分类或渠道无效"},400);
        if(data.service!=null&&!["","private_tour","private_driver"].includes(String(data.service)))return json({error:"旅行方式无效"},400);
        if(!mayRecord(scope,{category,status:"new",service:data.service,assigned_to:ownKey}))return forbidden();
        if(scope!==undefined&&data.ref&&!can(scope,"ref"))return forbidden();
        const requirements=clean(data.requirements,12000),name=clean(data.name,120),email=clean(data.email,254),whatsapp=clean(data.whatsapp,40);
        if(!requirements&&!name&&!email&&!whatsapp)return json({error:"请填写客户信息或原始咨询"},400);
        if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"邮箱格式无效"},400);
        const extracted=Array.from(new Set((requirements.match(/(?:Ref:\s*)HCT-\d{8}-[A-F0-9]{16}/gi)||[]).map(v=>v.match(/HCT-\d{8}-[A-F0-9]{16}/i)![0].toUpperCase())));
        const ref=clean(data.ref,60).toUpperCase()||((can(scope,"ref")&&extracted.length===1)?extracted[0]:"");if(ref&&!WHATSAPP_REF_PATTERN.test(ref))return json({error:"REF 格式无效"},400);
        const attribution=ref?await findWhatsAppSource(ref).catch(()=>null):null;
        const id=await createLead({channel:channel as typeof channels[number],category:category as typeof categories[number],name,email,whatsapp,requirements,ref,attribution,details:{operator_created:true},actor:actorKey(user),assignedTo:user.role==="staff"?ownKey:undefined,travelTiming:clean(data.travel_timing,180),party:clean(data.party,100),service:clean(data.service,200),country:clean(data.country,100),tripDays:optionalDays(data.trip_days),departureDate:clean(data.departure_date,10),returnDate:clean(data.return_date,10),source:clean(data.source_override,200),notes:clean(data.internal_notes,4000)});
        if(id&&scope!==undefined&&!(await allowedLead(id)))return json({error:"客户保存结果待核实，请先搜索再重试"},409);
        return id?json({id}):json({error:"客户保存结果待核实，请先搜索再重试"},409);
      }
      case "edit": {
        if(!isUuid(data.id)||!data.patch||typeof data.patch!=="object"||Array.isArray(data.patch))return json({error:"Invalid edit"},400);
        const patch={...data.patch as Record<string,unknown>};
        if(["assigned_at","assigned_name"].some(k=>Object.hasOwn(patch,k)))return json({error:"负责人名称与分配时间由系统维护，请刷新后台后重试",code:"READ_ONLY_ASSIGNMENT_FIELD"},403);
        if((Object.hasOwn(patch,"assigned_to")||Object.hasOwn(patch,"owner"))&&user.role!=="admin")return json({error:"仅管理员可以分配负责人",code:"ADMIN_REQUIRED"},403);
        if(!finance&&Object.keys(patch).some(financialKey))return forbidden();
        if(Object.hasOwn(patch,"internal_notes")&&(typeof patch.internal_notes!=="string"||patch.internal_notes.length>4000))return json({error:"备注最多4000字，请检查内容"},400);
        const old=await allowedLead(data.id);if(!old)return json({error:"未找到客户"},404);
        const changingPayment=["quote_amount","received_amount","currency","payment_status"].some(k=>Object.hasOwn(patch,k));
        if(Object.hasOwn(patch,"balance_due"))return json({error:"待收款余额由系统计算"},400);
        if(Object.hasOwn(patch,"followup_channel")&&!["","whatsapp","email","wechat"].includes(String(patch.followup_channel)))return json({error:"跟进渠道无效"},400);
        if(Object.hasOwn(patch,"extra_cost")){if(patch.extra_cost!==null&&patch.extra_cost!==""&&Number(patch.extra_cost)!==0)return json({error:"额外成本已停用"},400);delete patch.extra_cost;}
        if(changingPayment){
          if(data.updated_at!=null&&data.updated_at!==String(old.updated_at))return json({error:"金额记录已变化，请刷新后再登记"},409);
          try{preparePaymentPatch(old,patch);}catch(e){return json({error:e instanceof Error?e.message:"金额无效"},400);}
        }
        // Cached legacy admin clients may submit the historical free-text
        // owner field. Preserve an unchanged legacy value; otherwise resolve
        // an exact active username or ID to the canonical assignment key.
        // Staff may never use either field to assign records.
        if(Object.hasOwn(patch,"owner")){
          const legacy=patch.owner;
          delete patch.owner;
          if(typeof legacy!=="string")return json({error:"旧版负责人格式无效，请刷新后台",code:"STALE_OWNER_FIELD"},400);
          const value=legacy.trim();
          if(!Object.hasOwn(patch,"assigned_to")&&value!==String(old.owner??"").trim()&&value!==String(old.assigned_name??"").trim()){
            if(value==="未分配"||value==="unassigned")patch.assigned_to=null;
            else if(value==="admin")patch.assigned_to="admin";
            else if(isUuid(value))patch.assigned_to=value;
            else {
              const matches=(await assignmentUsers()).filter(u=>String(u.username).toLowerCase()===String(value).toLowerCase()&&(u.is_active===true||u.is_active==="true"||u.is_active==="t"));
              if(matches.length!==1)return json({error:"旧版负责人无法对应启用员工，请刷新后台并使用下拉选择",code:"STALE_OWNER_FIELD"},400);
              patch.assigned_to=matches[0].id;
            }
          }
        }
        if(!mayRecord(scope,nextRecord(old,patch)))return forbidden();
        if(Object.hasOwn(patch,"service")&&(typeof patch.service!=="string"||!["","private_tour","private_driver"].includes(patch.service)))return json({error:"旅行方式无效"},400);
        const changingTravelDates=Object.hasOwn(patch,"departure_date")||Object.hasOwn(patch,"return_date");
        if(changingTravelDates){
          let departure:string|null,returnDate:string|null;
          try{
            for(const key of ["departure_date","return_date"]){if(Object.hasOwn(patch,key)&&patch[key]!=null&&typeof patch[key]!=="string")throw Error("Invalid date");}
            departure=optionalDate(Object.hasOwn(patch,"departure_date")?patch.departure_date:old.departure_date);
            returnDate=optionalDate(Object.hasOwn(patch,"return_date")?patch.return_date:old.return_date);
          }catch{return json({error:"出发日期或结束日期无效，请填写正确日期",code:"INVALID_TRIP_DATE"},400);}
          if(departure&&returnDate){
            if(returnDate<departure)return json({error:"结束日期（"+returnDate+"）不能早于出发日期（"+departure+"）。请同时核对两个日期。",code:"INVALID_TRIP_DATE_RANGE"},400);
            const span=(Date.parse(returnDate)-Date.parse(departure))/86400000+1;
            if(span>366)return json({error:"旅行日期跨度不能超过366天，请核对出发日期和结束日期",code:"INVALID_TRIP_DATE_RANGE"},400);
          }
        }
        if(Object.hasOwn(patch,"booked_date")){try{const date=optionalDate(patch.booked_date);if(!date||date>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Shanghai"}))throw Error("Invalid booked date");}catch{return json({error:"成交日期必须为有效日期且不能晚于今天"},400);}}
        let assignment:Parameters<typeof updateLead>[4];
        if(Object.hasOwn(patch,"assigned_to")){
          const target=patch.assigned_to;
          if(target!==null&&target!=="admin"&&!isUuid(target))return json({error:"负责人无效"},400);
          delete patch.assigned_to;
          if(target!==(old.assigned_to??null)){
            let label=target??"未分配",version:string|null=null;
            if(target&&target!=="admin"){
              const [u]=await crmSql("SELECT username,menu_permissions,auth_version FROM crm_users WHERE id=$1::uuid AND is_active",[target]);
              if(!u||!mayRecord(parseMenus(u.menu_permissions)||[],nextRecord(old,patch)))return json({error:"负责人账号已停用或无对应业务权限"},409);
              label=String(u.username);version=String(u.auth_version);
            }
            assignment={target,label,version,previous:String(old.assigned_name||old.owner||"未分配")};
          }
        }
        if(!assignment&&!Object.keys(patch).length)return json({ok:true});
        return (await updateLead(data.id,patch,actorKey(user),scope===undefined&&!assignment&&!Object.hasOwn(patch,"internal_notes")&&!changingTravelDates&&!changingPayment?undefined:{scope,updatedAt:String(old.updated_at)},assignment,String(old.internal_notes||""),old))?json({ok:true}):json({error:"记录已变化、没有更新字段或无权操作，请刷新"},409);
      }
      case "resolve_import_review": {
        if(!finance)return forbidden();
        if(!isUuid(data.id)||typeof data.updated_at!=="string")return json({error:"核对请求无效，请刷新后重试"},400);
        const lead=await allowedLead(data.id);if(!lead)return json({error:"未找到客户"},404);
        const details=lead.details as Record<string,unknown>|null;
        if(lead.category!=="travel"||typeof details?.review!=="string")return json({error:"没有可清除的历史待核对标记"},409);
        if(data.updated_at!==String(lead.updated_at))return json({error:"记录已变化，请刷新详情并重新核对"},409);
        return await resolveImportReview(data.id,data.updated_at,actorKey(user),scope)?json({ok:true}):json({error:"记录已变化，请刷新详情并重新核对"},409);
      }
      case "note": {
        if(!isUuid(data.id)||!clean(data.note,12000))return json({error:"请填写跟进记录"},400);
        if(!(await allowedLead(data.id)))return json({error:"未找到客户"},404);
        return await addNote(data.id,clean(data.note,12000),actorKey(user),scope)?json({ok:true}):json({error:"未找到客户"},404);
      }
      case "ref": case "attach": {
        if(!can(scope,"ref"))return forbidden();
        if(data.action==="ref"&&scope?.ownerKey)return forbidden();
        if(data.action==="attach"&&(!isUuid(data.id)||!(await allowedLead(data.id))))return json({error:"未找到客户"},404);
        const ref=clean(data.ref,60).toUpperCase();if(!WHATSAPP_REF_PATTERN.test(ref))return json({error:"REF 格式无效"},400);
        const record=await findWhatsAppSource(ref);
        if(data.action==="ref")return record?json(record):json({error:"未找到来源记录"},404);
        if(!isUuid(data.id))return json({error:"Invalid ID"},400);
        return await attachRef(data.id,ref,record,actorKey(user),scope)?json({ok:true}):json({error:"该 REF 已关联其他客户"},409);
      }
      case "ai":{
        // Re-analysis can reclassify business/category. Keep this operation with Admin in P0.
        if(scope!==undefined)return forbidden();
        if(!isUuid(data.id))return json({error:"Invalid ID"},400);
        return json(await processLeadAI(data.id,true));
      }
      default:return json({error:"Unknown action"},400);
    }
  }catch(error){if(error instanceof CrmFileError)return json({error:error.message},400);if(error instanceof CrmTripDateError)return json({error:error.message,code:"INVALID_TRIP_DATE_RANGE"},400);console.error("[crm] admin request failed");return json({error:"操作失败，请核对输入或稍后重试"},500);}
}
