import { normalizeService, serviceReadSql } from "./crm-service";
export const menuKeys=["overview","tourOverview","driverOverview","tourCustomers","driverCustomers","unknown","tourOrders","driverOrders","business","ref"] as const;
export type MenuKey=typeof menuKeys[number];
export type Scope=(readonly MenuKey[] & {ownerKey?:string}) | undefined; // undefined is reserved for Admin
export function parseMenus(value:unknown):MenuKey[]|null{
  if(typeof value==="string"){try{value=JSON.parse(value);}catch{return null;}}
  if(!Array.isArray(value)||value.some(x=>typeof x!=="string"||!(menuKeys as readonly string[]).includes(x)))return null;
  return [...new Set(value)] as MenuKey[];
}
export const can=(scope:Scope,key:MenuKey)=>scope===undefined||scope.includes(key);
export const orderStatuses=["booked","in_progress","completed"] as const;
const booked=(category:unknown,status:unknown)=>category==="travel"&&(orderStatuses as readonly unknown[]).includes(status);
export function recordMenu(category:unknown,status:unknown,service:unknown):MenuKey{
  if(category==="business")return "business";
  const s=normalizeService(service);
  if(!s)return "unknown";
  const isOrder=booked(category,status);
  return s==="private_tour"?(isOrder?"tourOrders":"tourCustomers"):(isOrder?"driverOrders":"driverCustomers");
}
export function mayRecord(scope:Scope,row:Record<string,unknown>){
  return can(scope,recordMenu(row.category,row.status,row.service)) && (!scope?.ownerKey || row.assigned_to===scope.ownerKey);
}
export function mayList(scope:Scope,view:string,service:string){
  if(scope===undefined)return true;
  if(view==="business")return can(scope,"business")&&!service;
  if(view==="customers"){
    if(service==="private_tour")return can(scope,"tourCustomers");
    if(service==="private_driver")return can(scope,"driverCustomers");
    if(service==="unknown")return can(scope,"unknown");
    return !service&&["tourCustomers","driverCustomers","unknown"].some(x=>scope.includes(x as MenuKey));
  }
  if(view==="orders"){
    if(service==="private_tour")return can(scope,"tourOrders");
    if(service==="private_driver")return can(scope,"driverOrders");
    if(service==="unknown")return can(scope,"unknown");
    return !service&&["tourOrders","driverOrders","unknown"].some(x=>scope.includes(x as MenuKey));
  }
  return false;
}
export function scopeSql(scope:Scope,view=""){
  if(scope===undefined)return "TRUE";
  if(scope.ownerKey==="admin"&&scope.length===menuKeys.length&&menuKeys.every(k=>scope.includes(k)))return ownerSql("admin");
  const terms:string[]=[];
  const order="(l.category='travel' AND l.status IN ('booked','in_progress','completed'))";
  for(const [service,customer,orderMenu] of [["private_tour","tourCustomers","tourOrders"],["private_driver","driverCustomers","driverOrders"]] as const){
    if(view!=="orders"&&can(scope,customer))terms.push("(l.category<>'business' AND "+serviceReadSql+"='"+service+"' AND NOT "+order+")");
    if(can(scope,orderMenu)&&(view!=="customers"||can(scope,customer)))terms.push("(l.category<>'business' AND "+serviceReadSql+"='"+service+"' AND "+order+")");
  }
  if(can(scope,"unknown"))terms.push("(l.category<>'business' AND "+serviceReadSql+"='')");
  if(can(scope,"business")&&view!=="customers"&&view!=="orders")terms.push("l.category='business'");
  const base=terms.length?"("+terms.join(" OR ")+")":"FALSE";
  return base+(scope.ownerKey? " AND "+ownerSql(scope.ownerKey):"");
}
export const financialKey=(key:string)=>/(?:profit|cost|settled_on)/i.test(key);
export function redactFinance<T>(value:T):T{
  if(Array.isArray(value))return value.map(v=>redactFinance(v)) as T;
  if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).filter(([key])=>!financialKey(key)&&key!=="import_review_resolutions").map(([key,v])=>[key,redactFinance(v)])) as T;
  return value;
}
export function nextRecord(row:Record<string,unknown>,patch:Record<string,unknown>){
  const next={...row,...patch};
  const active=["new","following","quote_pending","quoted","payment_pending","paused"];
  if(["deposit_confirmed","paid_confirmed"].includes(String(patch.payment_status))&&next.category==="travel"&&active.includes(String(row.status))&&active.includes(String(next.status)))next.status="booked";
  return next;
}

export const overviewKeys=["overview","tourOverview","driverOverview"] as const;
export type OverviewKey=typeof overviewKeys[number];
export function overviewService(key:OverviewKey){return key==="tourOverview"?"private_tour":key==="driverOverview"?"private_driver":"";}
export function overviewScopeSql(scope:Scope,key:OverviewKey){
  const service=overviewService(key);
  return "("+scopeSql(scope)+")"+(service?" AND l.category IN ('travel','review') AND "+serviceReadSql+"='"+service+"'":"");
}
export const overviewPeriods=["today","week","month","year","all","custom"] as const;
export function overviewRange(period:unknown,from:unknown,to:unknown,now=new Date()){
  if(typeof period!=="string"||!(overviewPeriods as readonly string[]).includes(period))return null;
  const today=now.toLocaleDateString("sv-SE",{timeZone:"Asia/Shanghai"});
  const valid=(v:unknown):v is string=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
  if(period==="custom")return valid(from)&&valid(to)&&from<=to&&to<=today?{from,to}:null;
  if(period==="all")return {from:null,to:today};
  const start=period==="today"?today:period==="month"?today.slice(0,7)+"-01":period==="year"?today.slice(0,4)+"-01-01":new Date(Date.parse(today+"T00:00:00Z")-6*86400000).toISOString().slice(0,10);
  return {from:start,to:today};
}

// UUIDs are validated before interpolation; admin is a reserved synthetic identity.
export function ownerSql(key:string){if(key==="admin")return "l.assigned_to='admin'";if(key==="unassigned")return "l.assigned_to IS NULL";if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(key))throw Error("Invalid owner");return "l.assigned_to='"+key+"'";}
export function ownedScope(scope:Scope,key:string):Scope{return Object.assign([...(scope??menuKeys)],{ownerKey:key});}
