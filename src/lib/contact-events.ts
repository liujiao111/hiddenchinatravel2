import { crmSql } from "./crm-store";
import { WHATSAPP_REF_PATTERN } from "./whatsapp-ref-store";

const decode = (value: unknown) => typeof value === "string" ? JSON.parse(value) : value;
const CHANNELS = ["","email","whatsapp","wechat","form"];
const EVENTS = ["","email_click","email_address_copy","whatsapp_click_unconfirmed","whatsapp_id_copy","wechat_id_copy","qr_view","qr_download","qr_link_open","form_submitted"];
const validDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s+"T00:00:00Z")) && new Date(s+"T00:00:00Z").toISOString().slice(0,10) === s;
export const eventDate = validDate;
export function contactFilters(input:Record<string,unknown>) {
  const channel=input.channel??"", event=input.event??"", linked=input.linked??"", source=input.source??"", ref=input.ref??"", from=input.from??"", to=input.to??"", page=Number(input.page??0);
  if(typeof channel!=="string"||!CHANNELS.includes(channel)||typeof event!=="string"||!EVENTS.includes(event)||typeof linked!=="string"||!["","linked","unlinked"].includes(linked)||typeof source!=="string"||source.length>160||typeof ref!=="string"||ref.length>60||typeof from!=="string"||(from&&!validDate(from))||typeof to!=="string"||(to&&!validDate(to))||(from&&to&&from>to)||!Number.isInteger(page)||page<0||page>2000)return null;
  return {channel,event,linked,source:source.trim(),ref:ref.trim().toUpperCase(),from:from||null,to:to||null,page};
}
export async function listContactEvents(f:NonNullable<ReturnType<typeof contactFilters>>) {
  const firstLabel = "NULLIF(BTRIM(e.record->'first'->>'source_label'), '')";
  const lastLabel = "NULLIF(BTRIM(e.record->'last'->>'source_label'), '')";
  const sourceFilter = `($4='' OR strpos(lower(e.first_source),lower($4))>0 OR strpos(lower(e.last_source),lower($4))>0 OR strpos(lower(${firstLabel}),lower($4))>0 OR strpos(lower(${lastLabel}),lower($4))>0)`;
  const where="($1='' OR e.channel=$1) AND ($2='' OR e.event_type=$2) AND ($3='' OR ($3='linked' AND r.lead_id IS NOT NULL) OR ($3='unlinked' AND r.lead_id IS NULL)) AND "+sourceFilter+" AND ($5='' OR e.ref=$5 OR e.parent_ref=$5) AND ($6::date IS NULL OR e.captured_at >= ($6::date::timestamp AT TIME ZONE 'Asia/Shanghai')) AND ($7::date IS NULL OR e.captured_at < (($7::date+1)::timestamp AT TIME ZONE 'Asia/Shanghai'))";
  const args=[f.channel,f.event,f.linked,f.source,f.ref,f.from,f.to];
  const joined=" FROM contact_events e LEFT JOIN lead_refs r ON r.ref=e.ref LEFT JOIN leads l ON l.id=r.lead_id WHERE "+where;
  const rows=await crmSql("SELECT row_to_json(t)::text AS data FROM (SELECT e.ref,e.channel,e.event_type,e.visitor_id,e.parent_ref,e.captured_at,e.conversion_page,e.cta_location,e.first_source,e.last_source,"+firstLabel+" AS first_source_label,"+lastLabel+" AS last_source_label,r.lead_id,l.name AS lead_name,r.attribution->>'match_method' AS match_method"+joined+" ORDER BY e.captured_at DESC,e.ref LIMIT 50 OFFSET $8::int) t",[...args,f.page*50]);
  const count=await crmSql("SELECT count(*)::int AS total,count(r.lead_id)::int AS linked"+joined,args);
  return {items:rows.map(r=>decode(r.data)),total:Number(count[0]?.total||0),linked:Number(count[0]?.linked||0)};
}
export async function contactEventDetail(ref:string) {
  if(!WHATSAPP_REF_PATTERN.test(ref))return null;
  const rows=await crmSql("SELECT record::text AS record FROM contact_events WHERE ref=$1",[ref]);
  if(!rows.length)return null;
  const related=await crmSql("SELECT row_to_json(t)::text AS data FROM (SELECT e.ref,e.channel,e.event_type,e.captured_at,e.conversion_page,e.first_source,e.last_source,r.lead_id FROM contact_events e JOIN contact_events p ON p.ref=$1 LEFT JOIN lead_refs r ON r.ref=e.ref WHERE e.ref<>p.ref AND ((p.visitor_id IS NOT NULL AND e.visitor_id=p.visitor_id) OR e.parent_ref=p.ref OR e.ref=p.parent_ref) ORDER BY e.captured_at DESC LIMIT 30) t",[ref]);
  return {record:decode(rows[0].record),related:related.map(r=>decode(r.data))};
}
export async function contactCustomerSearch(search:string) {
  if(search.trim().length<2)return [];
  const rows=await crmSql("SELECT id,name,email,channel FROM leads WHERE strpos(lower(name),lower($1))>0 OR strpos(lower(email),lower($1))>0 OR strpos(whatsapp,$1)>0 ORDER BY updated_at DESC LIMIT 20",[search.trim().slice(0,120)]);
  return rows;
}
