import { analyticsDenied } from "./attribution";

export type AnalyticsParams = Record<string, string | number | boolean | undefined | Array<{ item_id: string; item_name?: string; price?: number; quantity?: number }>>;

declare global {
  interface Window {
    uetq?: { push: (...args: unknown[]) => unknown };
    gtag?: (
      command: "event" | "config" | "js",
      target: string | Date,
      params?: AnalyticsParams,
    ) => void;
  }
}

const googleAdsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
const googleAdsLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL;
const googleAdsWhatsAppLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_WHATSAPP_CONVERSION_LABEL;

export function newAnalyticsEventId() {
  return crypto.randomUUID();
}

export function trackEvent(eventName: string, params: AnalyticsParams = {}) {
  if (typeof window === "undefined") return;

  // Only confirmed form submissions and intentional consultation clicks are goals.
  // Queue early actions until bat.js loads. Do not forward PII or GA's nominal value.
  if ((eventName === "generate_lead" || eventName === "whatsapp_click") && !analyticsDenied()) {
    window.uetq = window.uetq || ([] as unknown[]);
    window.uetq.push("event", eventName, {});
  }

  const payload =
    eventName === "generate_lead"
      ? { currency: "USD", value: 1, ...params }
      : params;

  if (window.gtag) window.gtag("event", eventName, payload);

  const conversionLabel =
    eventName === "generate_lead"
      ? googleAdsLabel
      : eventName === "whatsapp_click"
        ? googleAdsWhatsAppLabel
        : undefined;

  if (
    conversionLabel
    && window.gtag
    && googleAdsId?.startsWith("AW-")
    && /^[A-Za-z0-9_-]+$/.test(conversionLabel)
  ) {
    window.gtag("event", "conversion", {
      send_to: `${googleAdsId}/${conversionLabel}`,
      ...(typeof payload.event_id === "string" ? { event_id: payload.event_id } : {}),
    });
  }
}

// E-commerce events have nested items. Do not reuse the lead goal conversion mapping.
// These represent intent, not revenue; the separately Stripe-verified order page sends purchase.
export function trackEcommerceEvent(eventName: "begin_checkout", details: {
  amountDueFen: number; productId: string; paymentType: "full" | "deposit";
  serviceCategory?: string;
}) {
  if (typeof window === "undefined" || analyticsDenied() || !window.gtag) return;
  const { amountDueFen, productId, paymentType, serviceCategory } = details;
  if (!Number.isSafeInteger(amountDueFen) || amountDueFen < 1 || !/^[a-z0-9-]{1,80}$/.test(productId)) return;
  const value = amountDueFen / 100;
  window.gtag("event", eventName, {
    currency: "USD", value,
    payment_type: paymentType,
    service_category: serviceCategory,
    items: [{ item_id: productId, item_name: productId, price: value, quantity: 1 }],
    transport_type: "beacon",
  } as Parameters<NonNullable<Window["gtag"]>>[2]);
}

/** First-party GA client ID; never collect when analytics consent was denied. */
export function driverGaClientId() {
  if (typeof document === "undefined" || analyticsDenied()) return undefined;
  try {
    const ga = document.cookie.split("; ").find(item => item.startsWith("_ga="));
    const decoded = decodeURIComponent(ga?.slice(4) || "");
    const match = decoded.match(/^GA\d+\.\d+\.(\d{5,15})\.(\d{5,15})$/);
    return match ? match[1] + "." + match[2] : undefined;
  } catch { return undefined; }
}

// A durable enquiry receipt is the original lead goal. AI screening happens
// later; the secondary receipt event must never replace or duplicate that goal.
// This is browser-session deduplication, not an assertion of platform delivery.
const acceptedEnquiryRefs = new Set<string>();
export function trackAcceptedEnquiry(receipt: { ok?: unknown; success?: unknown; ref?: unknown; screeningPending?: unknown }, params: AnalyticsParams) {
  if (typeof window === "undefined" || !receipt || (receipt.ok !== true && receipt.success !== true)) return;
  // Only the travel enquiry endpoints issue this reference; the business
  // enquiry endpoint intentionally omits it. Use the server-accepted identity.
  const ref = typeof receipt.ref === "string" ? receipt.ref : "";
  if (!/^HCT-\d{8}-[A-F0-9]{16}$/.test(ref)) return;
  const key = "hct:accepted-enquiry:" + ref;
  if (acceptedEnquiryRefs.has(key)) return;
  const storageAllowed = !analyticsDenied();
  try { if (storageAllowed && window.sessionStorage.getItem(key) === "1") return; } catch { /* storage can be disabled */ }
  if (acceptedEnquiryRefs.size >= 1024) acceptedEnquiryRefs.clear();
  acceptedEnquiryRefs.add(key);
  try { if (storageAllowed) window.sessionStorage.setItem(key, "1"); } catch { /* keep in-memory guard */ }
  const payload = { ...params, lead_id: ref };
  // Keep the legacy GA4 / UET / optional Google Ads dispatch and its parameters.
  // A third-party analytics error must not turn a successful form into a failure.
  try { trackEvent("generate_lead", payload); } catch { /* analytics is best effort */ }
  if (receipt.screeningPending === true) {
    try { trackEvent("form_submit_success", payload); } catch { /* secondary metric only */ }
  }
}
