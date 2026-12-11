import { clean, optionalDate, optionalDays } from "./crm-store";
type Row=Record<string,unknown>;
export const extractKeys=["country","party","travel_timing","service","trip_days","departure_date","return_date","summary","next_action","category"] as const;
const object=(v:unknown):Row=>v&&typeof v==="object"&&!Array.isArray(v)?v as Row:{};
const str=(v:unknown,max=500)=>clean(v,max);
const normalize=(s:string)=>s.normalize("NFKC").replace(/\s+/g," ").trim().toLowerCase();
const supported=(source:string,evidence:unknown)=>{const s=str(evidence,600);return s.length>=2&&normalize(source).includes(normalize(s))?s:"";};
const date=(v:unknown)=>{try{return optionalDate(v);}catch{return null;}};
const days=(v:unknown)=>{try{return optionalDays(v);}catch{return null;}};
const span=(a:string|null,b:string|null)=>a&&b?Math.round((Date.parse(b)-Date.parse(a))/86400000)+1:null;
const months=["january","february","march","april","may","june","july","august","september","october","november","december"];
function explicitRange(text:string):[string,string]|null {
  const matches:[string,string][]=[];
  const add=(a:string|null,b:string|null)=>{const n=span(a,b);if(a&&b&&n!==null&&n>0&&n<=366)matches.push([a,b]);};
  for(const m of text.matchAll(/\b(\d{4}-\d{2}-\d{2})\s*(?:to|through|until|–|—|至|~| - )\s*(\d{4}-\d{2}-\d{2})\b/gi))add(date(m[1]),date(m[2]));
  for(const m of text.matchAll(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\s*(?:–|—|-|to|through)\s*(\d{1,2}),?\s+(\d{4})\b/gi)){
    const mm=String(months.indexOf(m[1].toLowerCase())+1).padStart(2,"0");add(date(m[4]+"-"+mm+"-"+m[2].padStart(2,"0")),date(m[4]+"-"+mm+"-"+m[3].padStart(2,"0")));
  }
  for(const m of text.matchAll(/(\d{4})年(\d{1,2})月(\d{1,2})日?\s*(?:至|到|–|—|-)\s*(?:(\d{1,2})月)?(\d{1,2})日/g)){
    add(date(m[1]+"-"+m[2].padStart(2,"0")+"-"+m[3].padStart(2,"0")),date(m[1]+"-"+(m[4]||m[2]).padStart(2,"0")+"-"+m[5].padStart(2,"0")));
  }
  const unique=[...new Map(matches.map(m=>[m.join("|"),m])).values()];
  return unique.length===1?unique[0]:null;
}
function exactDateEvidence(value:string,evidence:string):boolean {
  const [year,month,day]=value.split("-");
  if(!evidence.includes(year))return false;
  if(evidence.includes(value))return true;
  const monthName=months[Number(month)-1];
  const n=Number(day),m=Number(month);
  return new RegExp("\\b"+monthName+"\\s+"+n+"(?:st|nd|rd|th)?\\b|\\b"+n+"(?:st|nd|rd|th)?\\s+"+monthName+"\\b","i").test(evidence)
    ||new RegExp(year+"年0?"+m+"月0?"+n+"日").test(evidence);
}
export function normalizeExtraction(parsed:Row,source:string) {
  const evidence=object(parsed.evidence);
  const fields:Row={};
  for(const [key,max] of [["country",100],["party",100],["travel_timing",180],["service",200]] as const){
    const v=str(parsed[key],max);if(v&&supported(source,evidence[key]))fields[key]=v;
  }
  const rangeEvidence=supported(source,evidence.travel_dates);
  const deterministic=explicitRange(source);
  let departure=date(parsed.departure_date),returning=date(parsed.return_date);
  if(rangeEvidence){
    const range=explicitRange(rangeEvidence);
    if(range){departure=range[0];returning=range[1];}
    else {if(departure&&!exactDateEvidence(departure,rangeEvidence))departure=null;if(returning&&!exactDateEvidence(returning,rangeEvidence))returning=null;}
  }else {departure=null;returning=null;}
  // Exact single date range in the original body is an independent fallback.
  if(!departure&&!returning&&deterministic){departure=deterministic[0];returning=deterministic[1];}
  const n=span(departure,returning);
  if(departure&&returning&&(n===null||n<1||n>366)){departure=null;returning=null;}
  if(departure)fields.departure_date=departure;if(returning)fields.return_date=returning;
  if(departure&&returning)fields.travel_timing=departure+" – "+returning;
  const serviceDays=days(parsed.service_days);
  // Service days and travel span are distinct. Only compute trip_days for full-trip private tours.
  if(serviceDays&&supported(source,evidence.service_days))fields.trip_days=serviceDays;
  else if(departure&&returning&&parsed.full_trip_service===true&&supported(source,evidence.full_trip_service))fields.trip_days=span(departure,returning);
  const supplemental:Row={};
  for(const [key,max] of [["residence",150],["possible_additional_travelers",250],["contact_preference",300],["special_requirements",1500]] as const){
    const value=str(parsed[key],max);if(value&&supported(source,evidence[key]))supplemental[key]=value;
  }
  return {fields,supplemental,evidence:Object.fromEntries(Object.entries(evidence).filter(([,v])=>supported(source,v)).map(([k,v])=>[k,str(v,600)])),travel_span_days:span(departure,returning)};
}
export function buildExtractionPatch(row:Row,parsed:Row,source:string){
  const details=object(row.details),metadata=object(details.ai_extraction),locks=new Set(Array.isArray(details.ai_locked_fields)?details.ai_locked_fields.filter(x=>typeof x==="string"):[]);
  // Existing pre-upgrade audit rows also lock manually modified fields, even blank fields.
  if(Array.isArray(row.manual_fields))for(const key of row.manual_fields)if(typeof key==="string")locks.add(key);
  const initial=object(details.intake_original);
  const legacy=String(row.intake_key||"").startsWith("legacy:");
  const untrackedManual=row.channel!=="form"&&!Object.keys(initial).length;
  const result=normalizeExtraction(parsed,source);
  const patch:Row={};
  const original=Object.keys(initial).length?initial:Object.fromEntries(extractKeys.filter(k=>!["summary","next_action","category"].includes(k)).map(k=>[k,row[k]??null]));
  const prev=object(metadata.applied);
  for(const [key,value] of Object.entries(result.fields)){
    if(locks.has(key)||legacy)continue;
    if((row[key]==null||row[key]==="")||(!untrackedManual&&row.channel==="form"&&(!Object.keys(initial).length||row[key]===initial[key]||row[key]===prev[key])))patch[key]=value;
  }
  // Dates must stay valid as a pair; don't replace one side of a manually fixed interval with an incompatible date.
  const finalStart=date(patch.departure_date??row.departure_date),finalEnd=date(patch.return_date??row.return_date),n=span(finalStart,finalEnd);
  if(n!==null&&(n<1||n>366)){delete patch.departure_date;delete patch.return_date;delete patch.travel_timing;if(result.fields.trip_days===result.travel_span_days)delete patch.trip_days;}
  if(locks.has("departure_date")||locks.has("return_date")){
    if((result.fields.departure_date&&result.fields.departure_date!==finalStart)||(result.fields.return_date&&result.fields.return_date!==finalEnd)){delete patch.travel_timing;if(result.fields.trip_days===result.travel_span_days)delete patch.trip_days;}
  }
  if(!legacy&&!locks.has("category")&&row.category==="review")patch.category=str(parsed.category,20);
  for(const k of ["summary","next_action"]){
    const value=str(parsed[k],k==="summary"?4000:2000);
    if(value&&!legacy&&!locks.has(k)&&(!row[k]||row[k]===prev[k]))patch[k]=value;
  }
  return {patch,metadata:{version:2,fields:result.fields,supplemental:result.supplemental,evidence:result.evidence,travel_span_days:result.travel_span_days,applied:{...prev,...patch}},original};
}
