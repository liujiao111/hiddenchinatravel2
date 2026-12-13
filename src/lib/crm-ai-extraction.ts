import { normalizeService } from "./crm-service";
import { clean, optionalDate, optionalDays } from "./crm-store";
type Row=Record<string,unknown>;
export const extractKeys=["name","country","party","travel_timing","service","trip_days","departure_date","return_date","summary","next_action","category"] as const;
const object=(v:unknown):Row=>v&&typeof v==="object"&&!Array.isArray(v)?v as Row:{};
const str=(v:unknown,max=500)=>clean(v,max);
const normalize=(s:string)=>s.normalize("NFKC").replace(/\s+/g," ").trim().toLowerCase();
// Local identity extraction: never send newly found signatures or contact details to the model.
export function localCustomerName(source:string):string {
  const valid=(v:string)=>{const n=v.trim();return n.length>=2&&n.length<=100&&(/^[\p{Script=Han}·]{2,8}$/u.test(n)||/^[\p{L}][\p{L}\p{M} .’\'-]{1,98}$/u.test(n)&&n.split(/\s+/).length>=2)&&!/^(?:dear|hello|hi|thank|best|kind|regards|travel|hidden china|we are|my name)/i.test(n)?n:"";};
  const label=source.match(/^(?:Name|客户姓名|姓名)\s*[:：]\s*([^\r\n]+)$/im);if(label){const n=valid(label[1]);if(n)return n;}
  const intro=source.match(/(?:my name is|我是|我叫)\s*([\p{L}\p{M} .’\'-]{2,80})(?=[,，。!！?？\r\n]|$)/iu);if(intro){const n=valid(intro[1]);if(n)return n;}
  const lines=source.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean);if(lines.length>=2&&/(?:thanks|thank you|kind regards|best regards|sincerely|regards|谢谢|感谢)[!！.,，。 ]*$/i.test(lines.at(-2)||""))return valid(lines.at(-1)||"");
  return "";
}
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
  // Same-clause arrival/departure with a shared explicit month and year (no inferred year).
  for(const m of text.matchAll(/(\d{4})年\s*(\d{1,2})月\s*(\d{1,2})日(?:到达|抵达|到|入住|前往)[^。！？；\n]{0,70}?[，,、]\s*(?:(\d{1,2})月)?\s*(\d{1,2})日(?:离开|返回|返程|退房|结束|出发)/g)){
    add(date(m[1]+"-"+m[2].padStart(2,"0")+"-"+m[3].padStart(2,"0")),date(m[1]+"-"+(m[4]||m[2]).padStart(2,"0")+"-"+m[5].padStart(2,"0")));
  }
  const monthPattern=months.map(m=>m+"|"+m.slice(0,3)).join("|");
  const monthNum=(s:string)=>String(months.findIndex(m=>m.startsWith(s.toLowerCase()))+1).padStart(2,"0");
  for(const m of text.matchAll(new RegExp("\\b("+monthPattern+")\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:to|through|until|–|—|-)\\s*(?:("+monthPattern+")\\s+)?(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b","gi"))){
    add(date(m[5]+"-"+monthNum(m[1])+"-"+m[2].padStart(2,"0")),date(m[5]+"-"+monthNum(m[3]||m[1])+"-"+m[4].padStart(2,"0")));
  }
  for(const m of text.matchAll(new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:("+monthPattern+")\\s+(?:(\\d{4})\\s+)?)?(?:to|through|until|–|—|-)\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s+("+monthPattern+")\\s+(\\d{4})\\b","gi"))){
    add(date((m[3]||m[6])+"-"+monthNum(m[2]||m[5])+"-"+m[1].padStart(2,"0")),date(m[6]+"-"+monthNum(m[5])+"-"+m[4].padStart(2,"0")));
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

const numberWords:Record<string,number>={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,"一":1,"二":2,"两":2,"三":3,"四":4,"五":5,"六":6,"七":7,"八":8,"九":9,"十":10};
const numberToken="\\d{1,3}|"+Object.keys(numberWords).filter(k=>/^[a-z]+$/.test(k)).join("|")+"|[一二两三四五六七八九十]";
const num=(v:string)=>numberWords[v.toLowerCase()]??Number(v);
function counts(text:string){
  const totals=new Set<number>(),groups=new Map<string,Set<number>>();
  const add=(k:string,n:number)=>{if(Number.isInteger(n)&&n>0&&n<=366){if(k==="total")totals.add(n);else{const a=groups.get(k)||new Set<number>();a.add(n);groups.set(k,a);}}};
  const kind=(s:string)=>/adult|成人|大人/i.test(s)?"adult":/teen|青少年/i.test(s)?"teen":/child|children|kid|儿童|小孩/i.test(s)?"child":"total";
  const pattern=new RegExp("("+numberToken+")\\s*(adults?\\b|teenagers?\\b|teens?\\b|children\\b|child\\b|kids?\\b|travel(?:l)?ers?\\b|people\\b|persons?\\b|pax\\b|guests?\\b|成人|大人|青少年|儿童|小孩|人)","gi");
  for(const m of text.matchAll(pattern))add(kind(m[2]),num(m[1]));
  for(const m of text.matchAll(new RegExp("\\b(?:family|group|party)\\s+of\\s+("+numberToken+")\\b","gi")))add("total",num(m[1]));
  for(const m of text.matchAll(new RegExp("("+numberToken+")\\s*(?:位|名|个)\\s*(?:(?:持[^，。；、\\n]{1,16}?的|外国|中国|成年|年幼)\\s*)?(成人|大人|青少年|儿童|小孩)","gi")))add(kind(m[2]),num(m[1]));
  for(const m of text.matchAll(new RegExp("("+numberToken+")\\s*位(?:[，。；、\\s]|$)","gi")))add("total",num(m[1]));
  if(/\b(?:we are|we\'re)\s+(?:a\s+)?(?:[a-z]+\s+){0,2}couple\b|\bmy (?:wife|husband) and I\b|\btravell?ing solo\b|\btravell?ing alone\b|独自旅行|单人出行|两夫妻|夫妇两人/i.test(text)){if(/solo|alone|独自旅行|单人出行/i.test(text))add("total",1);else add("total",2);}
  if(totals.size===0&&groups.size&&[...groups.values()].every(v=>v.size===1))totals.add([...groups.values()].reduce((a,b)=>a+[...b][0],0));
  return {totals,groups};
}
function consistentParty(value:string,evidence:string){
  if(/(?:\d|人)\s*[-–—~至到]\s*\d|\b(?:maybe|might|possibly|up to|at least|approximately|around)\b|可能|大约|左右/i.test(evidence))return false;
  const a=counts(value),b=counts(evidence);
  if(a.totals.size!==1||b.totals.size!==1||[...a.totals][0]!==[...b.totals][0])return false;
  for(const [k,v] of a.groups){const actual=b.groups.get(k);if(v.size!==1||!actual||actual.size!==1||[...v][0]!==[...actual][0])return false;}
  return true;
}
const countryAliases:Record<string,string[]>={"俄罗斯":["russian","russia","俄罗斯"],"美国":["american","united states","usa","u.s.","美国"],"英国":["british","united kingdom","uk","英国"],"意大利":["italian","italy","意大利"],"法国":["french","france","法国"],"德国":["german","germany","德国"],"荷兰":["dutch","netherlands","荷兰"],"澳大利亚":["australian","australia","澳大利亚","澳洲"],"加拿大":["canadian","canada","加拿大"],"新加坡":["singaporean","singapore","新加坡"],"马来西亚":["malaysian","malaysia","马来西亚"],"泰国":["thai","thailand","泰国"],"印度":["indian","india","印度"],"印度尼西亚":["indonesian","indonesia","印尼","印度尼西亚"],"日本":["japanese","japan","日本"],"韩国":["korean","south korea","韩国"],"葡萄牙":["portuguese","portugal","葡萄牙"],"中国":["chinese","china","中国"],"菲律宾":["filipino","philippines","菲律宾"],"西班牙":["spanish","spain","西班牙"],"瑞士":["swiss","switzerland","瑞士"],"新西兰":["new zealand","新西兰"],"阿联酋":["emirati","united arab emirates","uae","阿联酋"]};
const containsAlias=(s:string,a:string)=>/^[a-z0-9 .]+$/i.test(a)?new RegExp("(^|[^a-z])"+a.replace(/[.*+?^$(){}|[\]\\]/g,"\\a.replace(/[.*+?^$(){}|[\]\\]/g,"\\export function normalizeExtraction")")+"($|[^a-z])","i").test(s):s.includes(a);
function consistentCountry(value:string,evidence:string){
  const match=Object.entries(countryAliases).find(([k,a])=>normalize(k)===normalize(value)||a.some(v=>normalize(v)===normalize(value)));
  if(!match)return normalize(evidence)===normalize(value);
  const found=Object.entries(countryAliases).filter(([,a])=>a.some(v=>containsAlias(evidence,v)));
  return found.length===1&&found[0][0]===match[0];
}
function dateContext(source:string,evidence:string){
  const start=normalize(source).indexOf(normalize(evidence));
  if(start<0)return false;
  const normalized=normalize(source);
  const before=normalized.slice(Math.max(0,start-220),start),after=normalized.slice(start+normalize(evidence).length,start+normalize(evidence).length+80);
  const lead=before.split(/[.!?;。！？；\n]/).at(-1)||"";
  const context=lead+" "+normalize(evidence);
  // Exclude dates whose nearest clause describes an avoidance period, deadline or sub-activity.
  if(/\b(?:avoid|avoiding|holiday|festival|crowds?|deadline|available until|flight|layover|hotel check|trek|hike)\b|清明|假期|避开|截止|航班|徒步/i.test(context)&&!/\b(?:whole trip|entire trip|travel dates|trip dates|tour dates|overall trip)\b|全程|出行日期|旅行日期/i.test(context))return false;
  return /\b(?:trip|tour|travel|journey|visit|adventure|vacation|holiday|itinerary|from|between|arriv|depart|stay)\w*\b|旅行|出行|行程|旅游|抵达|到达|离开|返程|出发|游玩|入住|退房|计划于/i.test(context+" "+after.split(/[.!?;。！？；]/)[0]);
}
function consistentDays(value:number,evidence:string){
  const hits=[...evidence.matchAll(new RegExp("("+numberToken+")\\s*[- ]?\\s*(?:days?\\b|天|日)","gi"))].map(m=>num(m[1]));
  return hits.length>0&&hits.every(n=>n===value);
}
function evidencedService(value:string,evidence:string){
  const v=normalizeService(value)||normalizeService(value.replace(/[（(].*?[）)]/g,"").trim());
  const e=normalize(evidence);
  const tour=/private (?:tour|journey)|tailor[- ]made|custom(?:ized)? (?:tour|journey|itinerary)|fully organized|私家团|私人定制|定制旅游/.test(e);
  const driver=/private (?:car|driver|transfer|vehicle)|car with (?:a )?driver|chauffeur|airport transfer|railway station transfer|包车|专车接送|机场接送|高铁站接送|村间接送|(?:机场|车站)[^。！？；]{0,70}(?:接送|返回|接机|送机)/.test(e);
  if(tour&&driver)return "";
  return v==="private_tour"&&tour?v:v==="private_driver"&&driver?v:"";
}

export function normalizeExtraction(parsed:Row,source:string) {
  const evidence=object(parsed.evidence);
  const fields:Row={},diagnostics:Row={},candidates:Row={};
  const record=(key:string,value:unknown,proof:unknown,accepted:boolean,reason:string)=>{if(value!==null&&value!==undefined&&value!==""){candidates[key]=value;diagnostics[key]={state:accepted?"accepted":"rejected",reason,evidence:str(proof,600)};}};
  for(const [key,max] of [["country",100],["party",100],["travel_timing",180],["service",200]] as const){
    const v=str(parsed[key],max),proof=supported(source,evidence[key]);if(!v)continue;if(!proof){record(key,v,"",false,"缺少可核实的原文证据");continue;}
    if(key==="country"&&consistentCountry(v,proof))fields[key]=v;
    if(key==="party"&&consistentParty(v,proof))fields[key]=v;
    if(key==="service"){const service=evidencedService(v,proof);if(service)fields[key]=service;}
    if(key==="travel_timing"&&dateContext(source,proof))fields[key]=proof;
    record(key,v,proof,Object.hasOwn(fields,key),Object.hasOwn(fields,key)?"原文证据核实":"候选值与证据不一致或语义不明确");
  }
  // Preserve the exact quote when a model omits normalized dates; derive only explicit ranges.
  const rangeEvidence=supported(source,evidence.travel_dates)||supported(source,evidence.travel_timing);
  
  let departure=date(parsed.departure_date),returning=date(parsed.return_date);
  if(rangeEvidence&&dateContext(source,rangeEvidence)){
    const range=explicitRange(rangeEvidence);
    if(range){departure=range[0];returning=range[1];}
    else {if(departure&&!exactDateEvidence(departure,rangeEvidence))departure=null;if(returning&&!exactDateEvidence(returning,rangeEvidence))returning=null;}
  }else {departure=null;returning=null;}
  // No body-wide date fallback: an unrelated holiday or flight date must not become travel dates.
  const n=span(departure,returning);
  if(departure&&returning&&(n===null||n<1||n>366)){departure=null;returning=null;}
  if(departure)fields.departure_date=departure;if(returning)fields.return_date=returning;
  if(departure&&returning)fields.travel_timing=departure+" – "+returning;
  if(rangeEvidence&&dateContext(source,rangeEvidence)&&!fields.travel_timing)fields.travel_timing=rangeEvidence;
  for(const key of ["departure_date","return_date"]){record(key,parsed[key],rangeEvidence,Object.hasOwn(fields,key),Object.hasOwn(fields,key)?"明确日期或同句年月推导":"日期证据不足、范围不明确或无明确年份");}
  if(!fields.service&&/不需要整套行程|仅需(?:交通|用车)|只需要(?:交通|用车)|no (?:full|complete) (?:tour|itinerary)|transport(?:ation)? only/i.test(source)){const proof=source.split(/\r?\n/).find(s=>/村间接送|机场接送|private (?:car|driver|transfer|vehicle)|包车/.test(s));if(proof&&evidencedService("private_driver",proof)){fields.service="private_driver";diagnostics.service={state:"accepted",reason:"明确不需要整套行程且询问交通服务",evidence:proof.slice(0,600)};}}
  const serviceDays=days(parsed.service_days);
  // Service days and travel span are distinct. Only compute trip_days for full-trip private tours.
  if(serviceDays&&supported(source,evidence.service_days)&&consistentDays(serviceDays,str(evidence.service_days,600)))fields.trip_days=serviceDays;
  else if(departure&&returning&&parsed.full_trip_service===true&&supported(source,evidence.full_trip_service)&&/fully organized|full.trip|whole trip|entire trip|all.inclusive|全程|全包/i.test(str(evidence.full_trip_service,600)))fields.trip_days=span(departure,returning);
  record("trip_days",parsed.service_days,supported(source,evidence.service_days),Object.hasOwn(fields,"trip_days"),Object.hasOwn(fields,"trip_days")?"明确服务天数":"服务天数不能由旅行跨度或单项体验推断");
  const supplemental:Row={};
  if(fields.party){const info=counts(String(fields.party));if(info.totals.size===1)supplemental.traveler_count=[...info.totals][0];for(const [kind,values] of info.groups)if(values.size===1)supplemental[kind+"_count"]=[...values][0];}
  if(departure&&returning)supplemental.travel_span_days=span(departure,returning);
  const types=["airport_transfer","private_transport","local_transfer","accommodation","guide","culture","tickets","rail","reservation_assistance","other"];
  const requests=Array.isArray(parsed.requests)?parsed.requests.slice(0,15).flatMap(item=>{const x=object(item),kind=str(x.kind,40),proof=supported(source,x.evidence),description=str(x.description,500);return types.includes(kind)&&proof&&description?[{kind,description,evidence:proof,questions:Array.isArray(x.questions)?x.questions.map(v=>str(v,150)).filter(Boolean).slice(0,8):[]}]:[];}):[];
  if(requests.length)supplemental.requests=requests;
  const stage=str(parsed.purchase_stage,30),stageProof=supported(source,evidence.purchase_stage);if(["inquiry_only","planning","quote_requested","ready_to_book"].includes(stage)&&stageProof)supplemental.purchase_stage=stage;
  for(const [key,max] of [["residence",150],["possible_additional_travelers",250],["contact_preference",300],["special_requirements",1500]] as const){
    const value=str(parsed[key],max);if(value&&supported(source,evidence[key]))supplemental[key]=value;
  }
  return {fields,supplemental,diagnostics,candidates,evidence:Object.fromEntries(Object.entries(evidence).filter(([,v])=>supported(source,v)).map(([k,v])=>[k,str(v,600)])),travel_span_days:span(departure,returning)};
}
export function intakeSupplemental(row:Row,locks:Set<unknown>,legacy:boolean):Row {
  if(legacy||row.channel!=="form")return {};
  const d=object(row.details),out:Row={};
  const m=str(d.tripLength).match(/^(\d{1,3})\s*[-–—~至]\s*(\d{1,3})\s*(?:days?|天)$/i);
  if(m&&!["trip_days","travel_timing","departure_date","return_date"].some(k=>locks.has(k))&&Number(m[1])>0&&Number(m[2])>=Number(m[1])&&Number(m[2])<=366){out.trip_days_min=Number(m[1]);out.trip_days_max=Number(m[2]);}
  if(!locks.has("party")&&/^\d+$/.test(str(row.party)))out.party_confirmation="unconfirmed";
  if(!locks.has("country")&&!row.country&&/^\+79\d{9}$/.test(str(row.whatsapp).replace(/[ ()-]/g,""))&&/@(?:mail|inbox|bk|list)\.ru$/i.test(str(row.email)))out.country_inference={country:"俄罗斯",confidence:"high",evidence:["Russian mobile prefix","Russian email domain"],confirmed:false};
  return out;
}
export function buildExtractionPatch(row:Row,parsed:Row,source:string,localName=""){
  const details=object(row.details),metadata=object(details.ai_extraction),locks=new Set(Array.isArray(details.ai_locked_fields)?details.ai_locked_fields.filter(x=>typeof x==="string"):[]);
  // Existing pre-upgrade audit rows also lock manually modified fields, even blank fields.
  if(Array.isArray(row.manual_fields))for(const key of row.manual_fields)if(typeof key==="string")locks.add(key);
  const initial=object(details.intake_original);
  const legacy=String(row.intake_key||"").startsWith("legacy:");
  const untrackedManual=row.channel!=="form"&&!Object.keys(initial).length;
  const result=normalizeExtraction(parsed,source);
  if(localName){result.fields.name=localName;result.diagnostics.name={state:"accepted",reason:"本地识别明确署名或自我介绍，未提交第三方模型"};}
  const inferred=intakeSupplemental(row,locks,legacy);
  if(result.fields.country)delete inferred.country_inference;
  if(result.fields.party)delete inferred.party_confirmation;
  Object.assign(result.supplemental,inferred);
  const patch:Row={};
  const original=Object.keys(initial).length?initial:Object.fromEntries(extractKeys.filter(k=>!["summary","next_action","category"].includes(k)).map(k=>[k,row[k]??null]));
  const prev=object(metadata.applied);
  for(const [key,value] of Object.entries(result.fields)){
    if(locks.has(key)||legacy){result.diagnostics[key]={...object(result.diagnostics[key]),state:"protected",reason:"人工确认或历史记录保护"};continue;}
    if((row[key]==null||row[key]==="")||(!untrackedManual&&(row.channel==="form"||row[key]===prev[key])&&(!Object.keys(initial).length||row[key]===initial[key]||row[key]===prev[key]||(key==="service"&&row[key]===normalizeService(initial[key]))||(key==="service"&&row[key]===normalizeService(prev[key])))))patch[key]=value;
  }
  // Any manual lock on a related date/duration field protects the whole date group.
  const dateGroup=["departure_date","return_date","travel_timing","trip_days"];
  if(dateGroup.some(k=>locks.has(k)))for(const k of dateGroup)delete patch[k];
  const finalStart=date(patch.departure_date??row.departure_date),finalEnd=date(patch.return_date??row.return_date),n=span(finalStart,finalEnd);
  if(n!==null&&(n<1||n>366))for(const k of dateGroup)delete patch[k];
  // Existing booked/settled records and operator-assigned categories must not be reclassified.
  const operatorCreated=details.operator_created===true;
  const categorySafe=!legacy&&!locks.has("category")&&(!operatorCreated||row.category==="review")&&!["booked","in_progress","completed"].includes(String(row.status||""))&&!["deposit_confirmed","paid_confirmed"].includes(String(row.payment_status||""));
  if(categorySafe&&(row.category==="review"||row.channel==="form"||row.category===prev.category)&&["travel","business","spam","review"].includes(String(parsed.category)))patch.category=str(parsed.category,20);
  for(const k of ["summary","next_action"]){
    const value=str(parsed[k],k==="summary"?4000:2000);
    if(value&&!legacy&&!locks.has(k)&&(!row[k]||row[k]===prev[k]))patch[k]=value;
  }
  for(const key of Object.keys(result.fields))if(!Object.hasOwn(patch,key)&&object(result.diagnostics[key]).state!=="protected")result.diagnostics[key]={...object(result.diagnostics[key]),state:"protected",reason:"保留已确认字段或关联日期组"};
  const rejected=Object.values(result.diagnostics).filter(x=>object(x).state==="rejected").length;
  const missing=["name","party","travel_timing","service"].filter(k=>!patch[k]&&!row[k]);
  const quality=rejected?"partial":missing.length&&parsed.category==="travel"?"review":"complete";
  return {patch,metadata:{version:3,quality,missing_fields:missing,fields:result.fields,candidates:result.candidates,diagnostics:result.diagnostics,supplemental:result.supplemental,evidence:result.evidence,travel_span_days:result.travel_span_days,applied:{...prev,...patch}},original};
}
