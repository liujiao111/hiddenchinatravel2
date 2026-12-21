import { createHash, randomUUID } from "node:crypto";
import { crmSql } from "./crm-store";
import { parseQualifiedTracking } from "./qualified-tracking";

type Row=Record<string,unknown>;
type Platform="ga4"|"google_ads"|"microsoft_ads";
type Planned={platform:Platform;status:"pending"|"awaiting_config"|"manual_ready"|"skipped";reason:string;attribution:Row};
const refPattern=/^HCT-\d{8}-[A-F0-9]{16}$/;
const click=(v:unknown)=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,160}$/.test(v)?v:"";
export const qualifiedConversionsEnabled=()=>process.env.QUALIFIED_LEAD_CONVERSIONS_ENABLED==="true";
const gaConfigured=()=>Boolean(/^G-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID||"")&&process.env.GA4_MP_API_SECRET?.trim());
export function planQualifiedConversions(payload:Row):Planned[]{
  const context=parseQualifiedTracking(payload.conversion);
  const record=(payload.formRecord||{}) as Row;
  const base:Row={analytics_storage:context.analytics_storage,ad_storage:context.ad_storage,ad_user_data:context.ad_user_data,ad_personalization:context.ad_personalization};
  // Prefer the session touch, then the last non-direct touch. Never invent a click ID.
  // Use a single paid touch for both platforms: do not credit an older competing ad.
  const touches=[record.session,record.last].filter(x=>x&&typeof x==="object") as Row[];
  const touch=touches.find(t=>{const p=(t.params||{}) as Row;return click(p.gclid)||click(p.wbraid)||click(p.gbraid)||click(p.msclkid);});
  const params=(touch?.params||{}) as Row;
  const adAllowed=context.analytics_storage!=="denied"&&context.ad_storage==="granted"&&context.ad_user_data==="granted";
  const ga:Planned={platform:"ga4",status:"skipped",reason:"missing_client_id",attribution:{...base}};
  if(context.analytics_storage==="denied")ga.reason="analytics_denied";
  else if(context.client_id){
    ga.attribution.client_id=context.client_id;
    if(context.session_id)ga.attribution.session_id=context.session_id;
    ga.status=gaConfigured()?"pending":"awaiting_config";ga.reason=ga.status==="pending"?"":"missing_ga4_mp_config";
  }
  // Direct ads upload is deliberately NOT automatic until the account and
  // secondary conversion actions are verified. No duplicate GA4 imports.
  const google:Planned={platform:"google_ads",status:"skipped",reason:adAllowed?"no_matching_click":"ad_consent_not_granted",attribution:{...base}};
  const microsoft:Planned={platform:"microsoft_ads",status:"skipped",reason:adAllowed?"no_matching_click":"ad_consent_not_granted",attribution:{...base}};
  // A per-enquiry opt-in is limited to Google offline measurement. It does
  // not alter site-wide consent, GA4, Microsoft or advertising personalization.
  const optedIn = context.google_measurement === "google-v1";
  if (optedIn || (adAllowed && context.google_measurement === undefined)) {
    google.reason = "no_matching_click";
    const id=click(params.gclid)||click(params.wbraid)||click(params.gbraid);
    if(id){
      const kind=click(params.gclid)?"gclid":click(params.wbraid)?"wbraid":"gbraid";
      google.attribution[kind]=id;google.status="awaiting_config";google.reason="choose_ga4_import_or_offline_upload";
      if (optedIn) {
        google.attribution.google_measurement = "google-v1";
        google.attribution.click_at = touch?.time;
        google.reason = "awaiting_crm_confirmation";
      }
    }
  } else if (context.google_measurement === "off") google.reason = "measurement_not_authorized";
  if (adAllowed && !click(params.gclid) && !click(params.wbraid) && !click(params.gbraid) && click(params.msclkid)){
      microsoft.attribution.msclkid=click(params.msclkid);microsoft.status="awaiting_config";microsoft.reason="offline_goal_and_credentials_required";
  }
  return [ga,google,microsoft];
}
export async function discoverQualifiedConversions(){
  // Read the existing durable approved-delivery marker. A cron interruption
  // cannot lose a conversion; the unique intake/platform constraint makes
  // concurrent discovery and retry safe. Never backfill pre-P1/test intakes.
  const rows=await crmSql("SELECT row_to_json(i)::text AS data FROM enquiry_intakes i WHERE i.status='delivered' AND i.intent='travel_enquiry' AND i.crm_lead_id IS NOT NULL AND i.payload ? 'conversion' AND i.payload->'conversion'<>'null'::jsonb AND COALESCE(i.payload#>>'{intake,category}','')<>'business' AND COALESCE(i.payload#>>'{intake,name}','') NOT LIKE 'HCT QA TEST%' AND COALESCE(i.payload#>>'{intake,email}','') NOT LIKE '%@example.test' AND NOT EXISTS(SELECT 1 FROM conversion_events e WHERE e.intake_id=i.id AND e.platform='ga4') ORDER BY i.updated_at,i.id LIMIT 20");
  for(const row of rows){
    const i=JSON.parse(String(row.data)) as Row,payload=i.payload as Row;
    const record=(payload.formRecord||{}) as Row;
    if(typeof record.ref!=="string"||!refPattern.test(record.ref))continue;
    const eventId="hct-q-"+createHash("sha256").update(String(i.id)).digest("hex").slice(0,32);
    const plans=planQualifiedConversions(payload);
    // All platform rows are inserted in a single SQL statement.
    await crmSql("INSERT INTO conversion_events(event_id,platform,event_name,intake_id,crm_lead_id,ref,qualified_at,attribution,status,reason) SELECT $1,p.platform,'qualify_lead',$2::uuid,$3::uuid,$4,$5::timestamptz,p.attribution,p.status,p.reason FROM jsonb_to_recordset($6::jsonb) AS p(platform text,attribution jsonb,status text,reason text) ON CONFLICT DO NOTHING",[eventId,String(i.id),String(i.crm_lead_id),record.ref,String(i.updated_at),JSON.stringify(plans)]);
  }
  return rows.length;
}
export function ga4Body(row:Row,now=Date.now()){
  const a=(row.attribution||{}) as Row,c=parseQualifiedTracking(a);
  const timestamp=Date.parse(String(row.qualified_at));
  if(!c.client_id||c.analytics_storage==="denied"||!Number.isFinite(timestamp)||timestamp>now||now-timestamp>=71*3600000)return null;
  const session=c.session_id&&now-Number(c.session_id)*1000<24*3600000&&Number(c.session_id)*1000<=timestamp?Number(c.session_id):undefined;
  return {client_id:c.client_id,timestamp_micros:timestamp*1000,
    consent:{ad_user_data:c.ad_user_data==="granted"?"GRANTED":"DENIED",ad_personalization:c.ad_personalization==="granted"?"GRANTED":"DENIED"},
    events:[{name:"qualify_lead",params:{event_id:String(row.event_id),lead_id:String(row.ref),engagement_time_msec:1,...(session?{session_id:session}:{})}}]};
}
async function finish(key:string,token:string,status:string,reason:string){
  await crmSql("UPDATE conversion_events SET status=$3,reason=$4,submitted_at=CASE WHEN $3='submitted' THEN now() ELSE submitted_at END,next_run_at=now()+interval '10 minutes',lease_token=NULL,lease_until=NULL,updated_at=now() WHERE event_id=$1 AND platform='ga4' AND status='sending' AND lease_token=$2::uuid",[key,token,status,reason]);
}
async function sendGa4(key:string){
  const token=randomUUID();
  const rows=await crmSql("WITH claimed AS (UPDATE conversion_events SET status='sending',attempts=attempts+1,lease_token=$2::uuid,lease_until=now()+interval '5 minutes',updated_at=now() WHERE event_id=$1 AND platform='ga4' AND status IN ('pending','awaiting_config') AND next_run_at<=now() AND attempts<5 AND qualified_at>now()-interval '71 hours' RETURNING *) SELECT row_to_json(claimed)::text AS data FROM claimed",[key,token]);
  if(!rows.length)return false;
  const row=JSON.parse(String(rows[0].data)) as Row,body=ga4Body(row);
  if(!body){await finish(key,token,"expired","invalid_or_expired_ga_context");return false;}
  const url=new URL("https://www.google-analytics.com/mp/collect");
  url.searchParams.set("measurement_id",process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID!);
  url.searchParams.set("api_secret",process.env.GA4_MP_API_SECRET!);
  try{
    const response=await fetch(url,{method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000),headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    // HTTP success is submission, not proof of GA reporting or Ads attribution.
    if(response.ok){await finish(key,token,"submitted","http_accepted_not_reporting_verified");return true;}
    if(response.status===429){await finish(key,token,Number(row.attempts)<5?"pending":"failed","http_429");return false;}
    if(response.status>=500){await finish(key,token,"uncertain","remote_error_delivery_unknown");return false;}
    await finish(key,token,"failed","http_"+response.status);return false;
  }catch{
    // GA4 does not guarantee event_id deduplication. A timeout may have sent
    // the event, so never automatically replay ambiguous submissions.
    await finish(key,token,"uncertain","transport_or_ack_unknown");
    return false;
  }
}
export async function runQualifiedConversions(){
  if(!qualifiedConversionsEnabled())return {discovered:0,submitted:0,configured:false};
  const discovered=await discoverQualifiedConversions();
  await crmSql("UPDATE conversion_events SET status='uncertain',reason='worker_interrupted_delivery_unknown',lease_token=NULL,lease_until=NULL,updated_at=now() WHERE platform='ga4' AND status='sending' AND lease_until<now()");
  await crmSql("UPDATE conversion_events SET status='expired',reason='ga4_timestamp_window_elapsed',updated_at=now() WHERE platform='ga4' AND status IN ('pending','awaiting_config') AND qualified_at<=now()-interval '71 hours'");
  if(!gaConfigured())return {discovered,submitted:0,configured:false};
  const rows=await crmSql("SELECT event_id FROM conversion_events WHERE platform='ga4' AND status IN ('pending','awaiting_config') AND next_run_at<=now() AND attempts<5 AND qualified_at>now()-interval '71 hours' ORDER BY qualified_at LIMIT 8");
  const results=await Promise.allSettled(rows.map(r=>sendGa4(String(r.event_id))));
  return {discovered,submitted:results.filter(r=>r.status==="fulfilled"&&r.value).length,configured:true};
}
