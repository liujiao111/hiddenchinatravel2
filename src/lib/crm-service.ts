export const serviceTypes=["","private_tour","private_driver"] as const;
export type ServiceType=typeof serviceTypes[number];
const tours=new Set(["private_tour","私家团","私人定制","私人定制旅游","private tour","private tours","custom journey","custom tour","tailor-made tour","tailor-made journey","private journey","private customized tour"]);
const drivers=new Set(["private_driver","私人包车","包车","private driver","private car","private transfer","car with driver","机场接送","高铁站接送","跨城接送","airport transfer","railway station transfer","chauffeur"]);
export function normalizeService(value:unknown):ServiceType {
  const v=typeof value==="string"?value.trim().toLowerCase():"";
  return tours.has(v)?"private_tour":drivers.has(v)?"private_driver":"";
}
export function isServiceType(value:unknown):value is ServiceType {
  return typeof value==="string"&&(serviceTypes as readonly string[]).includes(value);
}

// Read-only compatibility for historical free-text rows. No migration is required.
const sqlValues=(values:Set<string>)=>[...values].map(v=>"'"+v.replaceAll("'","''")+"'").join(",");
export const serviceReadSql="(CASE WHEN lower(btrim(COALESCE(l.service,''))) IN ("+sqlValues(tours)+") THEN 'private_tour' WHEN lower(btrim(COALESCE(l.service,''))) IN ("+sqlValues(drivers)+") THEN 'private_driver' ELSE '' END)";
