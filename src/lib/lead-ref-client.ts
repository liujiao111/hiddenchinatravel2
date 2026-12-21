import { analyticsDenied, getAttribution } from "./attribution";
import { driverGaClientId } from "./analytics";
import { parseGaSessionCookie, parseQualifiedTracking, type QualifiedTracking } from "./qualified-tracking";

export function measurementAllowed() {
  try {
    const win = window as Window & {dataLayer?: ArrayLike<unknown>[]; google_tag_data?: {ics?: {entries?: Record<string,{update?:boolean;default?:boolean}>}}};
    if (analyticsDenied()) return false;
    for (const key of ["ad_storage","ad_user_data","analytics_storage"]) {
      const entry = win.google_tag_data?.ics?.entries?.[key];
      if ((entry?.update ?? entry?.default) === false) return false;
      let last;
      for (const item of win.dataLayer || []) {
        if (item?.[0] === "consent" && (item[1] === "default" || item[1] === "update")) {
          const state = (item[2] as Record<string,unknown>)?.[key];
          if (state === "denied" || state === "granted") last = state;
        }
      }
      if (last === "denied") return false;
    }
    return true;
  } catch { return false; }
}

function qualificationContext(measurement: unknown):QualifiedTracking {
  const raw:Record<string,unknown>={};
  try {
    const win=window as Window & {dataLayer?:ArrayLike<unknown>[];google_tag_data?:{ics?:{entries?:Record<string,{update?:boolean;default?:boolean}>}}};
    for(const key of ["analytics_storage","ad_storage","ad_user_data","ad_personalization"]){
      const entry=win.google_tag_data?.ics?.entries?.[key];
      const current=entry?.update??entry?.default;
      if(typeof current==="boolean")raw[key]=current?"granted":"denied";
      for(const item of win.dataLayer||[]){
        if(item?.[0]==="consent"&&(item[1]==="default"||item[1]==="update")){
          const consent=item[2] as Record<string,unknown>|undefined;
          if(consent?.[key]==="granted"||consent?.[key]==="denied")raw[key]=consent[key];
        }
      }
    }
    if(analyticsDenied())raw.analytics_storage="denied";
    else {
      raw.client_id=driverGaClientId();
      const measurement=process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
      if(measurement&&/^G-[A-Z0-9]+$/.test(measurement)){
        const cookie=document.cookie.split("; ").find(x=>x.startsWith("_ga_"+measurement.slice(2)+"="));
        if(cookie)raw.session_id=parseGaSessionCookie(decodeURIComponent(cookie.slice(cookie.indexOf("=")+1)));
      }
    }
  }catch{/* optional analytics context must never delay or fail a form */}
  raw.google_measurement = measurement === "google-v1" && measurementAllowed() ? "google-v1" : "off";
  return parseQualifiedTracking(raw);
}


// Random first-party browser ID only when analytics storage is allowed; no fingerprinting.
export function contactVisitorId(): string | undefined {
  if (analyticsDenied()) {
    try { localStorage.removeItem("hct_contact_visitor_v1"); } catch {}
    return undefined;
  }
  try {
    const stored = localStorage.getItem("hct_contact_visitor_v1");
    if (stored && /^[0-9a-f-]{36}$/i.test(stored)) return stored;
    const id = crypto.randomUUID();
    localStorage.setItem("hct_contact_visitor_v1", id);
    return id;
  } catch { return undefined; }
}

// Browser helper: never send traveller details to the attribution store or GA.
export function createFormTracking(ref: string, formName: string, productId = "", measurement?: unknown) {
  const allowed = !analyticsDenied();
  return {
    ref, form_name: formName, product_id: productId,
    conversion: qualificationContext(measurement),
    conversion_url: allowed ? window.location.href : window.location.origin + window.location.pathname,
    ...(allowed ? { attribution: getAttribution(), visitor_id: contactVisitorId() } : {}),
  };
}

export function createPassiveRecord(
  ref: string,
  status: "qr_view" | "qr_download" | "wechat_id_copy" | "whatsapp_id_copy" | "email_click" | "email_address_copy",
  channel: "whatsapp" | "wechat" | "email",
  location = "floating_contact", parentRef?: string,
) {
  if (analyticsDenied()) return null;
  const attr = getAttribution();
  return {
    ref, status, channel, visitor_id: contactVisitorId(), ...(parentRef ? {parent_ref:parentRef} : {}),
    captured_at: new Date().toISOString(),
    conversion_url: window.location.href,
    whatsapp_location: location,
    first: attr.first, last: attr.last, session: attr.session,
  };
}

export function savePassiveRecord(payload: ReturnType<typeof createPassiveRecord>) {
  if (!payload) return;
  const body = JSON.stringify(payload);
  try {
    const blob = new Blob([body], { type: "application/json" });
    const queued = typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/whatsapp-ref", blob);
    if (!queued) void fetch("/api/whatsapp-ref", {
      method: "POST", headers: { "content-type": "application/json" },
      body, keepalive: true, credentials: "same-origin",
    }).catch(() => {});
  } catch { /* QR actions must remain usable */ }
}
