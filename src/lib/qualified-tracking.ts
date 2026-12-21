// Minimal, consent-aware browser context; never store contact details here.
export type ConsentState = "granted" | "denied" | "unknown";
export type QualifiedTracking = {
  analytics_storage: ConsentState;
  ad_storage: ConsentState;
  ad_user_data: ConsentState;
  ad_personalization: ConsentState;
  google_measurement?: "google-v1" | "off";
  client_id?: string;
  session_id?: string;
};
const state=(v:unknown):ConsentState=>v==="granted"||v==="denied"?v:"unknown";
export function parseQualifiedTracking(raw:unknown):QualifiedTracking {
  const v=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw as Record<string,unknown>:{};
  const result:QualifiedTracking={analytics_storage:state(v.analytics_storage),ad_storage:state(v.ad_storage),ad_user_data:state(v.ad_user_data),ad_personalization:state(v.ad_personalization)};
  if (v.google_measurement !== undefined) {
    result.google_measurement = v.google_measurement === "google-v1" &&
      ![result.ad_storage, result.ad_user_data, result.analytics_storage].includes("denied")
      ? "google-v1" : "off";
  }
  if(result.analytics_storage!=="denied"&&typeof v.client_id==="string"&&/^\d{5,15}\.\d{5,15}$/.test(v.client_id))result.client_id=v.client_id;
  if(result.client_id&&typeof v.session_id==="string"&&/^\d{9,12}$/.test(v.session_id))result.session_id=v.session_id;
  return result;
}
export function parseGaSessionCookie(value:string):string|undefined {
  // Support legacy GS1 and current GS2 cookie layouts. No synthetic IDs.
  const session=value.match(/^GS1\.\d+\.(\d{9,12})(?:\.|$)/)?.[1]
    || (value.startsWith("GS2.")?value.split("$").map(s=>s.replace(/^GS2\.\d+\./,"")).find(s=>/^s\d{9,12}$/.test(s))?.slice(1):undefined);
  return session;
}
