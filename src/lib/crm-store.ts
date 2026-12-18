import { createHash } from "node:crypto";
import { normalizeService, serviceTypes, serviceReadSql } from "./crm-service";
import { scopeSql, overviewScopeSql, ownerSql, parseMenus, type Scope, type OverviewKey } from "./crm-permissions";

type Params = (string | number | null)[];
type Row = Record<string, unknown>;
const assignedLabel="CASE WHEN l.assigned_to=\x27admin\x27 THEN \x27admin\x27 WHEN l.assigned_to IS NOT NULL THEN COALESCE((SELECT u.username || CASE WHEN u.is_active THEN \x27\x27 ELSE \x27（已停用）\x27 END FROM crm_users u WHERE u.id::text=l.assigned_to),\x27账号已停用/缺失\x27) ELSE NULL END";
export const categories = ["travel","business","spam","review","invalid"] as const;
export const statuses = ["new","following","quote_pending","quoted","payment_pending","booked","in_progress","completed","paused","lost","cancelled"] as const;
export const channels = ["form","email","whatsapp","wechat","manual"] as const;
export const paymentStatuses = ["unknown","unpaid","deposit_confirmed","paid_confirmed"] as const;
export const currencies = ["CNY","USD","EUR","GBP","JPY","MYR","SGD","AUD","THB"] as const;
export class CrmTripDateError extends Error {}
export const crmConfigured = () => !!process.env.CRM_DATABASE_URL && !process.env.NODE_TEST_CONTEXT;
export const clean = (v: unknown, max = 4000) => typeof v === "string" ? v.replace(/\u0000/g,"").trim().slice(0,max) : "";
export const isUuid = (v: unknown): v is string => typeof v === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);

// Neon SQL-over-HTTPS; only server-configured Neon hosts and parameterized SQL.
// Return raw text for deterministic decoding without another runtime dependency.
export async function crmSql(query: string, params: Params = []): Promise<Row[]> {
  const connection = process.env.CRM_DATABASE_URL || "";
  const url = new URL(connection);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname.endsWith(".neon.tech")) throw Error("CRM database not configured");
  const response = await fetch("https://" + url.hostname + "/sql", {
    method:"POST", cache:"no-store", redirect:"error",
    headers:{"Content-Type":"application/json","Neon-Connection-String":connection,"Neon-Raw-Text-Output":"true","Neon-Array-Mode":"false"},
    body:JSON.stringify({query,params:params.map(v=>v === null ? null : String(v))}),
    signal:AbortSignal.timeout(9000)
  });
  if (!response.ok) {
    let code="unknown",constraint="";
    try{
      const error=await response.json() as {code?:unknown;constraint?:unknown};
      if(typeof error.code==="string"&&/^[0-9A-Z]{5}$/.test(error.code))code=error.code;
      if(typeof error.constraint==="string"&&/^[a-z][a-z0-9_]{0,62}$/.test(error.constraint))constraint=error.constraint;
    }catch{}
    // Never log the database error message or row detail: these can contain customer information.
    console.error("[crm] database SQLSTATE",code,"HTTP",response.status,"constraint",constraint||"unknown");
    if(code==="23514"&&constraint==="leads_trip_dates_check")throw new CrmTripDateError("结束日期不能早于出发日期，且旅行跨度不能超过366天。请同时核对两个日期。");
    throw Error("CRM database request failed: "+response.status);
  }
  const data = await response.json() as {rows?: Row[]};
  if (!Array.isArray(data.rows)) throw Error("CRM database response invalid");
  return data.rows;
}
function unpack(row: Row | undefined): Row | null {
  if (!row) return null;
  const data = row.data;
  return typeof data === "string" ? JSON.parse(data) as Row : data as Row;
}
export type Intake = {
  actor?: string; assignedTo?:string;
  channel: typeof channels[number]; category?: typeof categories[number];
  name?: string; email?: string; whatsapp?: string; travelTiming?: string; party?: string;
  service?: string; requirements: string; ref?: string; attribution?: unknown;
  requestId?: string; details?: Record<string,unknown>; country?: string; tripDays?: number | null; departureDate?: string; returnDate?: string; source?: string; notes?: string;
};
export function tripDaysFromText(value: unknown): number | null {
  const text=clean(value,100);
  const m=text.match(/^\s*(\d{1,3})\s*(?:days?\b|天|日|D(?:\b|\d))/i)||text.match(/^\s*(\d{1,3})\s*$/);
  const n=m?Number(m[1]):0;
  return Number.isInteger(n)&&n>=1&&n<=366?n:null;
}
export function optionalDate(value:unknown): string | null {
  const d=clean(value,30);
  if(!d)return null;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d))throw Error("Invalid date");
  const parsed=new Date(d+"T00:00:00Z");
  if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==d)throw Error("Invalid date");
  return d;
}
export function optionalDays(value:unknown): number | null {
  if(value===null||value===undefined||value==="")return null;
  const n=Number(value);
  if(!Number.isInteger(n)||n<1||n>366)throw Error("Invalid trip days");
  return n;
}
export async function createLead(input: Intake): Promise<string | null> {
  const ref = clean(input.ref,60).toUpperCase();
  if (ref && !/^HCT-\d{8}-[A-F0-9]{16}$/.test(ref)) throw Error("Invalid Ref");
  const name=clean(input.name,120), email=clean(input.email,254).toLowerCase(), whatsapp=clean(input.whatsapp,40);
  const timing=clean(input.travelTiming,180), party=clean(input.party,100), serviceOriginal=clean(input.service,200), service=normalizeService(serviceOriginal), requirements=clean(input.requirements,12000);
  const country=clean(input.country,100), tripDays=optionalDays(input.tripDays??tripDaysFromText(input.details?.tripLength)), departure=optionalDate(input.departureDate), returnDate=optionalDate(input.returnDate), source=clean(input.source,200), notes=clean(input.notes,4000);
  const intakeOriginal={travel_timing:timing,party,service:serviceOriginal,country,trip_days:tripDays,departure_date:departure,return_date:returnDate};
  const details=JSON.stringify({...input.details,intake_original:intakeOriginal,ai_locked_fields:input.channel==="form"&&!input.details?.operator_created?[]:Object.keys(intakeOriginal).filter(k=>{const v=intakeOriginal[k as keyof typeof intakeOriginal];return v!==""&&v!==null;})});
  const digest=createHash("sha256").update(JSON.stringify([input.channel,name,email,whatsapp,timing,party,serviceOriginal,requirements,details,country,tripDays,departure,returnDate])).digest("hex");
  const key=ref?"ref:"+ref:input.channel+":"+(clean(input.requestId,100)||digest);
  if(ref){const existing=await crmSql("SELECT lead_id AS id FROM lead_refs WHERE ref=$1",[ref]);if(typeof existing[0]?.id==="string")return existing[0].id;}
  const rows=await crmSql(
    "WITH added AS (INSERT INTO leads(intake_key,channel,category,name,email,whatsapp,travel_timing,party,service,requirements,details,ai_status,country,trip_days,departure_date,return_date,source_override,internal_notes"+(input.assignedTo?",assigned_to,assigned_at":"")+") VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,'pending',$14,$15::int,$16::date,$17::date,$18,$19"+(input.assignedTo?",$"+(input.actor?21:20)+",now()":"")+") ON CONFLICT(intake_key) DO NOTHING RETURNING id), event AS (INSERT INTO lead_activities(lead_id,kind,body"+(input.actor?",actor":"")+") SELECT id,'intake',$10"+(input.actor?",$20":"")+" FROM added), refs AS (INSERT INTO lead_refs(ref,lead_id,attribution) SELECT $12,id,$13::jsonb FROM added WHERE $12 <> '' ON CONFLICT(ref) DO NOTHING), job AS (INSERT INTO crm_jobs(lead_id,kind) SELECT id,'classify' FROM added) SELECT id FROM added UNION ALL SELECT id FROM leads WHERE intake_key=$1 LIMIT 1",
    [key,input.channel,input.category||"review",name,email,whatsapp,timing,party,service,requirements,details,ref,JSON.stringify(input.attribution||null),country,tripDays,departure,returnDate,source,notes,...(input.actor?[input.actor]:[]),...(input.assignedTo?[input.assignedTo]:[])]);
  return typeof rows[0]?.id==="string"?rows[0].id:null;
}

// Existing form email delivery is the fail-open fallback; no PII in error logs.
export async function captureCrm(input: Intake): Promise<string | null> {
  if (!crmConfigured()) return null;
  try {
    const id=await createLead(input);
    if(id && process.env.DEEPSEEK_API_KEY) {
      try {
        const {after}=await import("next/server");
        after(async()=>{ try { const {processLeadAI}=await import("./crm-ai"); await processLeadAI(id); } catch { console.error("[crm] AI job deferred"); } });
      } catch { /* durable pending job remains available for retry */ }
    }
    return id;
  } catch { console.error("[crm] intake unavailable; existing mail path retained"); return null; }
}

export const workTasks=["new","overdue","today","quote","waiting","payment","depart7","depart30","traveling","missing_date","ai","review","receivables"] as const;
const chinaToday="(now() AT TIME ZONE 'Asia/Shanghai')::date";
const activeTravel="l.category IN ('travel','review') AND l.status NOT IN ('completed','lost','cancelled','paused')";
const activeOrder="l.category='travel' AND l.status IN ('booked','in_progress')";
const openSales="l.category IN ('travel','review') AND l.status IN ('new','following','quote_pending','quoted','payment_pending')";
const predicates:Record<typeof workTasks[number],string>={
 new:openSales+" AND l.status='new'",
 overdue:activeTravel+" AND l.followup_date<"+chinaToday,
 today:activeTravel+" AND l.followup_date="+chinaToday,
 quote:openSales+" AND l.status='quote_pending'",
 waiting:openSales+" AND l.status='quoted' AND l.followup_date<="+chinaToday,
 payment:activeTravel+" AND (l.status='payment_pending' OR ("+activeOrder+" AND l.payment_status IN ('unknown','unpaid')))",
 depart7:activeOrder+" AND l.departure_date BETWEEN "+chinaToday+" AND "+chinaToday+"+7",
 depart30:activeOrder+" AND l.departure_date BETWEEN "+chinaToday+"+8 AND "+chinaToday+"+30",
 traveling:activeOrder+" AND (l.status='in_progress' OR (l.departure_date<"+chinaToday+" AND l.return_date>="+chinaToday+"))",
 missing_date:activeOrder+" AND l.departure_date IS NULL",
 ai:activeTravel+" AND (l.ai_status='failed' OR (l.ai_status IN ('pending','processing') AND l.updated_at<now()-interval '10 minutes'))",
 review:activeTravel+" AND (l.category='review' OR l.details->>'review' IS NOT NULL)",
 receivables:"l.category='travel' AND l.status IN ('booked','in_progress','completed') AND (l.balance_due IS NULL OR l.balance_due>0)"
};
const taskArray="array_remove(ARRAY["+workTasks.map(k=>"CASE WHEN "+predicates[k]+" THEN '"+k+"'::text END").join(",")+"],NULL)";
const urgent="(("+predicates.new+") AND l.created_at<now()-interval '24 hours') OR ("+predicates.overdue+") OR (("+predicates.depart7+") AND (l.departure_date="+chinaToday+" OR (l.departure_date<="+chinaToday+"+3 AND l.payment_status IN ('unknown','unpaid'))))";
const actionLevel="CASE WHEN "+urgent+" THEN 'urgent' WHEN "+taskArray+" && ARRAY['new','today','quote','payment','missing_date','ai','review']::text[] OR (("+predicates.depart7+") AND l.departure_date<="+chinaToday+"+3) THEN 'attention' WHEN l.status IN ('completed','lost','cancelled','paused') OR l.category NOT IN ('travel','review') THEN 'quiet' WHEN l.status='quoted' THEN 'waiting' WHEN l.status IN ('booked','in_progress') THEN 'normal' ELSE 'quiet' END";
export async function workbench(scope?:Scope,overview:OverviewKey="overview"){
 const sql="WITH tagged AS (SELECT l.id,l.name,l.party,"+serviceReadSql+" AS service,l.status,l.payment_status,l.owner,l.assigned_to,l.assigned_at,"+assignedLabel+" AS assigned_name,l.departure_date,l.return_date,l.followup_date,l.created_at,l.next_action,l.currency,l.quote_amount,l.received_amount,l.balance_due,l.followup_channel,"+taskArray+" AS tasks,"+actionLevel+" AS action_level,l.departure_date-"+chinaToday+" AS days_to_departure FROM leads l WHERE l.category IN ('travel','review') AND "+overviewScopeSql(scope,overview)+"), counts AS (SELECT "+workTasks.map(k=>"count(*) FILTER(WHERE '"+k+"'=ANY(tasks)) AS "+k).join(",")+", count(*) FILTER(WHERE 'depart7'=ANY(tasks) AND days_to_departure=0) AS depart_today,count(*) FILTER(WHERE 'depart7'=ANY(tasks) AND days_to_departure=1) AS depart_tomorrow FROM tagged), collection_groups AS (SELECT departure_date,currency,count(*) AS count,count(*) FILTER(WHERE balance_due IS NULL) AS unknown_count,sum(balance_due) FILTER(WHERE balance_due>0) AS amount FROM tagged WHERE 'receivables'=ANY(tasks) GROUP BY departure_date,currency) SELECT json_build_object('today',"+chinaToday+",'counts',(SELECT row_to_json(counts) FROM counts),'departures',COALESCE((SELECT json_agg(t) FROM (SELECT * FROM tagged WHERE 'depart7'=ANY(tasks) OR 'depart30'=ANY(tasks) ORDER BY departure_date,id LIMIT 50)t),'[]'::json),'traveling',COALESCE((SELECT json_agg(t) FROM (SELECT * FROM tagged WHERE 'traveling'=ANY(tasks) ORDER BY departure_date NULLS LAST,id LIMIT 20)t),'[]'::json),'collection_groups',COALESCE((SELECT json_agg(t ORDER BY departure_date NULLS LAST,currency) FROM collection_groups t),'[]'::json),'receivables',COALESCE((SELECT json_agg(t) FROM (SELECT * FROM tagged WHERE 'receivables'=ANY(tasks) ORDER BY departure_date NULLS LAST,id LIMIT 200)t),'[]'::json),'actions',COALESCE((SELECT json_agg(t) FROM (SELECT * FROM tagged WHERE tasks && ARRAY['new','overdue','today','quote','waiting','payment','missing_date','ai','review']::text[] ORDER BY CASE action_level WHEN 'urgent' THEN 0 ELSE 1 END,followup_date NULLS LAST,created_at,id LIMIT 20)t),'[]'::json))::text AS data";
 return unpack((await crmSql(sql))[0])||{};
}

export async function listLeads(search: string, category: string, status: string, page: number, from: string | null = null, to: string | null = null, view: string = '', reviewOnly = false, task = '', serviceFilter = '', bookedFrom: string | null = null, bookedTo: string | null = null, scope?:Scope, ownerFilter="") {
  const rows=await crmSql("SELECT row_to_json(t)::text AS data FROM (SELECT "+taskArray+" AS tasks,"+actionLevel+" AS action_level,l.departure_date-"+chinaToday+" AS days_to_departure,count(*) OVER() AS match_count,l.id,l.name,l.email,l.whatsapp,l.channel,l.category,l.status,l.country,l.travel_timing,l.departure_date,l.return_date,l.trip_days,l.effective_trip_days,l.details->>'original_trip_days' AS original_trip_days,l.details->>'review' AS import_review,l.party,"+serviceReadSql+" AS service,l.summary,l.internal_notes,l.owner,l.assigned_to,l.assigned_at,"+assignedLabel+" AS assigned_name,l.followup_date,l.quote_amount,l.received_amount,l.balance_due,l.followup_channel,l.ground_cost,l.extra_cost,l.total_profit,l.legacy_reported_profit,l.personal_profit,l.personal_profit_mode,l.personal_profit_ratio,l.personal_profit_fixed,l.actual_profit,l.actual_personal_profit,l.settled_on,l.booked_at,(l.booked_at AT TIME ZONE 'Asia/Shanghai')::date AS booked_date,l.currency,l.payment_status,l.ai_status,l.created_at,l.updated_at,COALESCE(NULLIF(l.source_override,''),(SELECT COALESCE(NULLIF(attribution#>>'{last,source_label}',''),NULLIF(attribution#>>'{last,source}',''),NULLIF(attribution#>>'{session,source_label}','')) FROM lead_refs WHERE lead_id=l.id AND attribution IS NOT NULL ORDER BY created_at DESC,ref LIMIT 1),'未知') AS source,(SELECT min(ref) FROM lead_refs WHERE lead_id=l.id) AS ref FROM leads l WHERE ($1='' OR concat_ws(' ',l.name,l.email,l.whatsapp,l.country,l.travel_timing,l.service,l.requirements,l.summary,l.internal_notes,l.source_override) ILIKE '%'||$1||'%' OR EXISTS(SELECT 1 FROM lead_refs r WHERE r.lead_id=l.id AND r.ref ILIKE '%'||$1||'%')) AND ($2='' OR category=$2) AND ($3='' OR status=$3 OR ($3='active' AND status IN ('new','following','quote_pending','quoted','payment_pending','paused')) OR ($3='converted' AND status IN ('booked','in_progress','completed'))) AND ($7='' OR ($7='customers' AND category<>'business' AND ($2<>'' OR category IN ('travel','review'))) OR ($7='business' AND category='business') OR ($7='orders' AND category='travel' AND status IN ('booked','in_progress','completed'))) AND (NOT $8::boolean OR l.details->>'review' IS NOT NULL OR category='review') AND ($9='' OR $9=ANY("+taskArray+")) AND ($10='' OR "+serviceReadSql+"=CASE WHEN $10='unknown' THEN '' ELSE $10 END) AND ($5::date IS NULL OR l.created_at >= ($5::date::timestamp AT TIME ZONE 'Asia/Shanghai')) AND ($6::date IS NULL OR l.created_at < (($6::date+1)::timestamp AT TIME ZONE 'Asia/Shanghai')) AND ($11::date IS NULL OR l.booked_at >= ($11::date::timestamp AT TIME ZONE 'Asia/Shanghai')) AND ($12::date IS NULL OR l.booked_at < (($12::date+1)::timestamp AT TIME ZONE 'Asia/Shanghai')) AND "+scopeSql(scope,view)+(ownerFilter?" AND "+ownerSql(ownerFilter):"")+" ORDER BY l.created_at DESC,l.id DESC LIMIT 51 OFFSET $4) t",[clean(search,120),category,status,page*50,from,to,view,reviewOnly?'true':'false',task,serviceFilter,bookedFrom,bookedTo]);
  const items=rows.slice(0,50).map(unpack); return {items,hasMore:rows.length>50,total:Number(items[0]?.match_count??0)};
}
export async function leadDetail(id: string): Promise<Row|null> {
  const rows=await crmSql("SELECT row_to_json(t)::text AS data FROM (SELECT l.*,"+assignedLabel+" AS assigned_name,(l.booked_at AT TIME ZONE 'Asia/Shanghai')::date AS booked_date,COALESCE((SELECT jsonb_agg(r ORDER BY r.created_at DESC) FROM lead_refs r WHERE r.lead_id=l.id),'[]'::jsonb) AS refs,COALESCE((SELECT jsonb_agg(a ORDER BY a.created_at DESC) FROM (SELECT * FROM lead_activities WHERE lead_id=l.id ORDER BY created_at DESC LIMIT 100) a),'[]'::jsonb) AS activities FROM leads l WHERE id=$1::uuid) t",[id]);
  const row=unpack(rows[0]);
  return row?{...row,service_original:row.service,service:normalizeService(row.service)}:null;
}
// Exclude explicit synthetic QA records from business metrics only. Keep records and operational access intact.
const realBusinessLeadSql="COALESCE(l.name,\x27\x27) NOT LIKE \x27HCT QA TEST%\x27 AND lower(COALESCE(l.email,\x27\x27)) NOT LIKE \x27%@example.test\x27";
export async function dashboard(scope?:Scope) {
  const scoped=(sql:string)=>sql.replace('FROM leads WHERE','FROM leads l WHERE ('+scopeSql(scope)+') AND '+realBusinessLeadSql+' AND').replace(/FROM leads$/,'FROM leads l WHERE ('+scopeSql(scope)+') AND '+realBusinessLeadSql);
  const rows=await crmSql(scoped("SELECT json_build_object('travel',count(*) FILTER(WHERE category='travel'),'review',count(*) FILTER(WHERE category='review'),'business',count(*) FILTER(WHERE category='business'),'invalid',count(*) FILTER(WHERE category='invalid'),'spam',count(*) FILTER(WHERE category='spam'),'followup',count(*) FILTER(WHERE followup_date<=CURRENT_DATE AND status NOT IN ('completed','lost','cancelled') AND category IN ('travel','business')),'quote_pending',count(*) FILTER(WHERE category='travel' AND status='quote_pending'),'payment_pending',count(*) FILTER(WHERE category='travel' AND status='payment_pending'),'ai_pending',count(*) FILTER(WHERE ai_status IN ('pending','failed')),'booked',count(*) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed')))::text AS data FROM leads"));
  const data=unpack(rows[0])||{};
  const finance=await crmSql(scoped("SELECT row_to_json(t)::text AS data FROM (SELECT currency,count(*) FILTER(WHERE status IN ('booked','in_progress','completed') AND booked_at>=date_trunc('month',now() AT TIME ZONE 'Asia/Shanghai') AT TIME ZONE 'Asia/Shanghai' AND booked_at<=now()) AS month_booked_count,sum(quote_amount) FILTER(WHERE status IN ('booked','in_progress','completed') AND booked_at>=date_trunc('month',now() AT TIME ZONE 'Asia/Shanghai') AT TIME ZONE 'Asia/Shanghai' AND booked_at<=now()) AS month_booked_amount,sum(ground_cost) FILTER(WHERE status IN ('booked','in_progress','completed') AND booked_at>=date_trunc('month',now() AT TIME ZONE 'Asia/Shanghai') AT TIME ZONE 'Asia/Shanghai' AND booked_at<=now()) AS month_ground_cost,sum(COALESCE(total_profit,legacy_reported_profit)) FILTER(WHERE status IN ('booked','in_progress','completed') AND booked_at>=date_trunc('month',now() AT TIME ZONE 'Asia/Shanghai') AT TIME ZONE 'Asia/Shanghai' AND booked_at<=now()) AS month_estimated_profit,sum(personal_profit) FILTER(WHERE status IN ('booked','in_progress','completed') AND booked_at>=date_trunc('month',now() AT TIME ZONE 'Asia/Shanghai') AT TIME ZONE 'Asia/Shanghai' AND booked_at<=now()) AS month_personal_profit,sum(actual_profit) FILTER(WHERE settled_on>=date_trunc('month',now() AT TIME ZONE 'Asia/Shanghai')::date AND settled_on<=(now() AT TIME ZONE 'Asia/Shanghai')::date) AS month_actual_profit,sum(actual_personal_profit) FILTER(WHERE settled_on>=date_trunc('month',now() AT TIME ZONE 'Asia/Shanghai')::date AND settled_on<=(now() AT TIME ZONE 'Asia/Shanghai')::date) AS month_actual_personal_profit FROM leads WHERE category='travel' GROUP BY currency ORDER BY currency) t"));
  const cumulative=await crmSql(scoped("SELECT row_to_json(t)::text AS data FROM (SELECT currency,count(*) AS enquiry_count,count(*) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed')) AS booked_count,count(*) FILTER(WHERE category='review' OR details->>'review' IS NOT NULL) AS review_count,round(100.0*count(*) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed'))/NULLIF(count(*),0),2) AS conversion_rate,sum(quote_amount) FILTER(WHERE category='travel') AS quoted_amount,sum(quote_amount) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed')) AS booked_amount,sum(ground_cost) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed')) AS ground_cost,sum(extra_cost) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed')) AS extra_cost,sum(COALESCE(total_profit,legacy_reported_profit)) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed')) AS estimated_profit,sum(personal_profit) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed')) AS personal_profit,sum(actual_profit) FILTER(WHERE category='travel' AND settled_on IS NOT NULL AND settled_on<=(now() AT TIME ZONE 'Asia/Shanghai')::date) AS actual_profit,sum(actual_personal_profit) FILTER(WHERE category='travel' AND settled_on IS NOT NULL AND settled_on<=(now() AT TIME ZONE 'Asia/Shanghai')::date) AS actual_personal_profit,count(*) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed') AND quote_amount IS NOT NULL) AS booked_amount_count,count(*) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed') AND ground_cost IS NOT NULL) AS ground_cost_count,count(*) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed') AND COALESCE(total_profit,legacy_reported_profit) IS NOT NULL) AS profit_count,count(*) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed') AND personal_profit IS NOT NULL) AS personal_profit_count,count(*) FILTER(WHERE category='travel' AND status IN ('booked','in_progress','completed') AND total_profit IS NULL AND legacy_reported_profit IS NOT NULL) AS legacy_profit_count FROM leads WHERE category IN ('travel','review') GROUP BY currency ORDER BY currency) t"));
  return {...data,finance:finance.map(unpack),cumulative:cumulative.map(unpack)};
}
export async function updateLead(id:string, patch:Row, actor?:string, guard?:{scope:Scope;updatedAt:string}, assignment?:{target:string|null;label:string;previous:string;version:string|null}, previousNotes?:string, previousPayment?:Row) {
  const sets:string[]=[], params:Params=[id];
  const allowed: Record<string,readonly string[]>={category:categories,status:statuses,payment_status:paymentStatuses,currency:currencies,personal_profit_mode:["fixed","ratio"],channel:channels,followup_channel:["","whatsapp","email","wechat"],service:serviceTypes};
  const limits:Record<string,number>={name:120,email:254,whatsapp:40,travel_timing:180,party:100,requirements:12000,summary:4000,next_action:2000,country:100,source_override:200,internal_notes:4000};
  for(const [key,options] of Object.entries(allowed)) if(Object.hasOwn(patch,key)){
    if(typeof patch[key]!=="string"||!options.includes(patch[key] as string)) throw Error("Invalid "+key);
    params.push(patch[key] as string); sets.push(key+"=$"+params.length);
  }
  for(const [key,limit] of Object.entries(limits)) if(Object.hasOwn(patch,key)){
    params.push(clean(patch[key],limit));sets.push(key+"=$"+params.length);
  }
  for(const key of ["followup_date","departure_date","return_date","settled_on"]){
    if(!Object.hasOwn(patch,key))continue;
    params.push(optionalDate(patch[key]));sets.push(key+"=$"+params.length+"::date");
  }
  if(Object.hasOwn(patch,"trip_days")){
    params.push(optionalDays(patch.trip_days));sets.push("trip_days=$"+params.length+"::int");
  }
  for(const key of ["quote_amount","received_amount","ground_cost","extra_cost","personal_profit_fixed","personal_profit_ratio","actual_profit","actual_personal_profit"]){
    if(!Object.hasOwn(patch,key))continue;
    const q=clean(String(patch[key]??""),30),signed=["personal_profit_fixed","actual_profit","actual_personal_profit"].includes(key);
    if(q&&!(signed?/^-?\d{1,10}(\.\d{1,2})?$/:/^\d{1,10}(\.\d{1,2})?$/).test(q))throw Error("Invalid "+key);
    if(key==="personal_profit_ratio"&&q&&Number(q)>100)throw Error("Invalid ratio");
    params.push(q||(key==="extra_cost"?"0":null));sets.push(key+"=$"+params.length+"::numeric");
  }
  // All expressions are evaluated against the same original row, atomically.
  const active="('new','following','quote_pending','quoted','payment_pending','paused')";
  const booked="('booked','in_progress','completed')";
  const fieldExpression=(key:string)=>sets.find(s=>s.startsWith(key+"="))?.slice(key.length+1)||key;
  const requestedStatus=fieldExpression("status"),requestedCategory=fieldExpression("category");
  const confirmsPayment=patch.payment_status==="deposit_confirmed"||patch.payment_status==="paid_confirmed";
  let effectiveStatus=requestedStatus;
  if(confirmsPayment){
    // Do not reopen cancelled/lost orders or regress orders already underway.
    const auto="("+requestedCategory+"='travel' AND status IN "+active+" AND "+requestedStatus+" IN "+active+")";
    effectiveStatus="CASE WHEN "+auto+" THEN 'booked' ELSE "+requestedStatus+" END";
    const index=sets.findIndex(s=>s.startsWith("status="));
    if(index<0)sets.push("status="+effectiveStatus);else sets[index]="status="+effectiveStatus;
  }
  const explicitBooking=typeof patch.status==="string"&&["booked","in_progress","completed"].includes(patch.status);
  if(Object.hasOwn(patch,"booked_date")){
    const d=optionalDate(patch.booked_date);
    if(!d||d>new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Shanghai"}))throw Error("Invalid booked date");
    params.push(d);sets.push("booked_at=$"+params.length+"::date::timestamp AT TIME ZONE 'Asia/Shanghai'");
  }else if(confirmsPayment||explicitBooking){
    const trigger=explicitBooking?"TRUE": "(payment_status NOT IN ('deposit_confirmed','paid_confirmed') OR status IN "+active+")";
    sets.push("booked_at=CASE WHEN "+requestedCategory+"='travel' AND ("+effectiveStatus+") IN "+booked+" AND "+trigger+" THEN COALESCE(booked_at,now()) ELSE booked_at END");
  }
  let assignmentGuard="";
  if(assignment){
    params.push(assignment.target);const targetParam="$"+params.length;
    sets.push("assigned_to="+targetParam+"::text","assigned_at=CASE WHEN "+targetParam+"::text IS NULL THEN NULL ELSE now() END");
    if(assignment.target===null)sets.push("owner=\x27\x27");
    if(assignment.target&&assignment.target!=="admin"){params.push(assignment.version);assignmentGuard=" AND EXISTS (SELECT 1 FROM crm_users WHERE id::text="+targetParam+"::text AND is_active AND auth_version=$"+params.length+"::int FOR SHARE)";}
  }
  if(!sets.length) return false;
  const changedKeys=sets.map(s=>s.split("=")[0]);
  const lockKeys=changedKeys.filter(k=>["country","party","travel_timing","service","trip_days","departure_date","return_date","summary","next_action","category"].includes(k));
  if(lockKeys.length){params.push(JSON.stringify(lockKeys));sets.push("details=jsonb_set(details,\x27{ai_locked_fields}\x27,COALESCE(details->\x27ai_locked_fields\x27,\x27[]\x27::jsonb)||$"+params.length+"::jsonb,true)");}
  params.push("Updated: "+changedKeys.join(", ")+(assignment?" · 负责人分配："+assignment.previous+" → "+assignment.label:"")+(Object.hasOwn(patch,"received_amount")?" · 累计已收款："+String(previousPayment?.received_amount??"未登记")+" "+String(previousPayment?.currency??"")+" → "+String(patch.received_amount??"未登记")+" "+String(patch.currency??previousPayment?.currency??""):"")+(Object.hasOwn(patch,"internal_notes")?"\n备注修改前：\n"+(previousNotes||"（空）")+"\n备注修改后：\n"+(clean(patch.internal_notes,4000)||"（空）"):""));
  const bodyParam=params.length;if(actor)params.push(actor);const actorParam=params.length;
  let where=assignmentGuard;if(guard){params.push(guard.updatedAt);where+=' AND '+scopeSql(guard.scope)+' AND l.updated_at=$'+params.length+'::timestamptz';}
  const rows=await crmSql("WITH changed AS (UPDATE leads l SET "+sets.join(",")+",updated_at=now() WHERE id=$1::uuid"+where+" RETURNING id), audit AS (INSERT INTO lead_activities(lead_id,kind,body"+(actor?",actor":"")+") SELECT id,'update',$"+bodyParam+(actor?",$"+actorParam:"")+" FROM changed) SELECT id FROM changed",params);
  return rows.length>0;
}
// Only clear a historical import-review flag after an authorized explicit confirmation.
export async function resolveImportReview(id:string,updatedAt:string,actor:string,scope?:Scope) {
  const rows=await crmSql("WITH changed AS (UPDATE leads l SET details=jsonb_set(l.details-'review','{import_review_resolutions}',COALESCE(l.details->'import_review_resolutions','[]'::jsonb)||jsonb_build_array(jsonb_build_object('reason',l.details->>'review','resolved_at',now(),'resolved_by',$3::text)),true),updated_at=now() WHERE l.id=$1::uuid AND l.category='travel' AND l.details->>'review' IS NOT NULL AND l.updated_at=$2::timestamptz AND "+scopeSql(scope)+" RETURNING id), audit AS (INSERT INTO lead_activities(lead_id,kind,body,actor) SELECT id,'update','历史数据核对完成：已人工确认并清除待核对标记',$3 FROM changed) SELECT id FROM changed",[id,updatedAt,actor]);
  return rows.length>0;
}
export async function addNote(id:string,note:string,actor?:string,scope?:Scope) {
  const body=clean(note,12000); if(!body) throw Error("Note required");
  const rows=await crmSql("WITH changed AS (UPDATE leads l SET updated_at=now() WHERE id=$1::uuid AND "+scopeSql(scope)+" RETURNING id) INSERT INTO lead_activities(lead_id,kind,body"+(actor?",actor":"")+") SELECT id,'note',$2"+(actor?",$3":"")+" FROM changed RETURNING id",[id,body,...(actor?[actor]:[])]);
  return rows.length>0;
}
export async function attachRef(id:string, ref:string, attribution:unknown, actor?:string,scope?:Scope) {
  if(!/^HCT-\d{8}-[A-F0-9]{16}$/.test(ref)) throw Error("Invalid Ref");
  const query="INSERT INTO lead_refs(ref,lead_id,attribution) SELECT $1,l.id,$3::jsonb FROM leads l WHERE l.id=$2::uuid AND "+scopeSql(scope)+" ON CONFLICT(ref) DO UPDATE SET attribution=COALESCE(NULLIF(lead_refs.attribution,'null'::jsonb),excluded.attribution) WHERE lead_refs.lead_id=excluded.lead_id RETURNING ref";
  const r=await crmSql(actor?"WITH changed AS ("+query+"), audit AS (INSERT INTO crm_audit_logs(actor,action,target_id) SELECT $4,'ref_attach',$2::uuid FROM changed) SELECT ref FROM changed":query,[ref,id,JSON.stringify(attribution||null),...(actor?[actor]:[])]);
  return r.length>0;
}

/** Consultation, booking and settlement dates are separate. Live tasks ignore historical dates. */
export async function overviewDashboard(scope:Scope,overview:OverviewKey,from:string|null,to:string){
  const received="(l.created_at < (($2::date+1)::timestamp AT TIME ZONE 'Asia/Shanghai') AND l.created_at<=now() AND ($1::date IS NULL OR l.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Shanghai')))";
  const order="(l.category='travel' AND l.status IN ('booked','in_progress','completed'))";
  const booked="("+order+" AND (($1::date IS NULL AND l.booked_at IS NULL) OR (l.booked_at < (($2::date+1)::timestamp AT TIME ZONE 'Asia/Shanghai') AND l.booked_at<=now() AND ($1::date IS NULL OR l.booked_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Shanghai')))))";
  const settled="(l.category='travel' AND l.settled_on <= $2::date AND ($1::date IS NULL OR l.settled_on >= $1::date))";
  const inquiry="("+received+" AND l.category='travel')";
  const q="WITH scoped AS (SELECT l.*,"+serviceReadSql+" AS service_group,"+received+" AS received,"+booked+" AS booked_period,"+settled+" AS settled_period,"+inquiry+" AS enquiry,"+order+" AS is_order FROM leads l WHERE ("+overviewScopeSql(scope,overview)+") AND "+realBusinessLeadSql+"), stats AS (SELECT count(*) FILTER(WHERE enquiry) AS travel,count(*) FILTER(WHERE received AND category='review') AS review,count(*) FILTER(WHERE received AND category='business') AS business,count(*) FILTER(WHERE received AND category='spam') AS spam,count(*) FILTER(WHERE received AND category='invalid') AS invalid,count(*) FILTER(WHERE booked_period) AS booked,count(*) FILTER(WHERE enquiry AND is_order) AS cohort_booked,round(100.0*count(*) FILTER(WHERE enquiry AND is_order)/NULLIF(count(*) FILTER(WHERE enquiry),0),2) AS conversion_rate,count(*) FILTER(WHERE booked_period AND booked_at IS NULL) AS undated_booked,count(*) FILTER(WHERE enquiry AND service_group='') AS unknown_service FROM scoped), money AS (SELECT currency,count(*) FILTER(WHERE enquiry) AS enquiry_count,count(*) FILTER(WHERE booked_period) AS booked_count,round(100.0*count(*) FILTER(WHERE enquiry AND is_order)/NULLIF(count(*) FILTER(WHERE enquiry),0),2) AS conversion_rate,count(*) FILTER(WHERE received AND (category='review' OR details->>'review' IS NOT NULL)) AS review_count,sum(quote_amount) FILTER(WHERE enquiry) AS quoted_amount,sum(quote_amount) FILTER(WHERE booked_period) AS booked_amount,sum(ground_cost) FILTER(WHERE booked_period) AS ground_cost,sum(extra_cost) FILTER(WHERE booked_period) AS extra_cost,sum(ground_cost+COALESCE(extra_cost,0)) FILTER(WHERE booked_period AND ground_cost IS NOT NULL) AS total_cost,sum(COALESCE(total_profit,legacy_reported_profit)) FILTER(WHERE booked_period) AS estimated_profit,sum(actual_profit) FILTER(WHERE settled_period) AS actual_profit,round(avg(quote_amount) FILTER(WHERE booked_period),2) AS avg_order,count(*) FILTER(WHERE booked_period AND quote_amount IS NOT NULL) AS booked_amount_count,count(*) FILTER(WHERE booked_period AND ground_cost IS NOT NULL) AS ground_cost_count,count(*) FILTER(WHERE booked_period AND COALESCE(total_profit,legacy_reported_profit) IS NOT NULL) AS profit_count,count(*) FILTER(WHERE booked_period AND total_profit IS NULL AND legacy_reported_profit IS NOT NULL) AS legacy_profit_count FROM scoped WHERE category IN ('travel','review') AND (received OR booked_period OR settled_period) GROUP BY currency ORDER BY currency) SELECT json_build_object('stats',(SELECT row_to_json(stats) FROM stats),'rows',COALESCE((SELECT json_agg(money) FROM money),'[]'::json))::text AS data";
  const result=unpack((await crmSql(q,[from,to]))[0])||{};
  return {stats:result.stats||{},rows:result.rows||[],range:{from,to}};
}

export async function assignmentUsers(){
 return [{id:"admin",username:"admin",display_name:"管理员",is_active:true},...await crmSql("SELECT id,username,display_name,is_active FROM crm_users ORDER BY username")];
}
/** Administrator-only caller. Locks every requested lead and the target account, and writes all or none. */
export async function assignLeads(ids:string[],target:string|null,actor:string){
 if(!ids.length||ids.length>100||ids.some(id=>!isUuid(id))||new Set(ids).size!==ids.length||target!==null&&target!=="admin"&&!isUuid(target))throw Error("Invalid assignment");
 let targetScope:Scope=undefined,version:string|null=null,label=target||"未分配";
 if(target&&target!=="admin"){
  const [u]=await crmSql("SELECT username,menu_permissions,auth_version FROM crm_users WHERE id=$1::uuid AND is_active",[target]);
  if(!u)return false;
  targetScope=parseMenus(u.menu_permissions)||[];version=String(u.auth_version);label=String(u.username);
 }
 const validTarget=target&&target!=="admin"?"EXISTS (SELECT 1 FROM crm_users WHERE id::text=$2 AND is_active AND auth_version=$5::int FOR SHARE)":"TRUE";
 const query="WITH locked AS MATERIALIZED (SELECT l.id,l.assigned_to,l.owner,("+scopeSql(targetScope)+") AS eligible FROM leads l WHERE l.id IN (SELECT jsonb_array_elements_text($1::jsonb)::uuid) ORDER BY l.id FOR UPDATE), changed AS (UPDATE leads l SET assigned_to=$2,assigned_at=CASE WHEN $2 IS NULL THEN NULL ELSE now() END,owner=CASE WHEN $2 IS NULL THEN '' ELSE l.owner END,updated_at=now() FROM locked WHERE l.id=locked.id AND (SELECT count(*) FROM locked)="+ids.length+" AND NOT EXISTS(SELECT 1 FROM locked WHERE NOT eligible) AND "+validTarget+" RETURNING l.id), history AS (INSERT INTO lead_activities(lead_id,kind,body,actor) SELECT c.id,'update', '负责人分配：'||COALESCE(CASE WHEN locked.assigned_to='admin' THEN 'admin' ELSE (SELECT username FROM crm_users WHERE id::text=locked.assigned_to) END,locked.assigned_to,NULLIF(locked.owner,''),'未分配')||' → '||$4,$3 FROM changed c JOIN locked ON locked.id=c.id) SELECT id FROM changed";
 const rows=await crmSql(query,[JSON.stringify(ids),target,actor,label,...(version!==null?[version]:[])]);
 return rows.length===ids.length;
}
