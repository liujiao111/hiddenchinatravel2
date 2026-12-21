import { trackEvent } from "./analytics";
import { contactVisitorId, createPassiveRecord, savePassiveRecord } from "./lead-ref-client";
import { siteConfig } from "./site-config";
import { WECHAT_ID } from "./wechat-contact";
import { analyticsDenied, getAttribution } from "./attribution";
import { buildWhatsAppUrl, generateLeadId, isConsultationWhatsApp, withWhatsAppRef } from "./whatsapp";

export function whatsappLocation(link: HTMLAnchorElement) {
  if (link.dataset.ctaLocation === "floating_whatsapp") return "floating_button";
  if (link.dataset.ctaLocation === "article_gorge_transfer_compare" || link.dataset.ctaLocation === "article_gorge_transfer_end") return link.dataset.ctaLocation;
  if (link.closest(".site-header")) return "header";
  if (link.closest("footer")) return "footer";
  if (link.closest(".journey-mobile-cta, .article-mobile-ask")) return "mobile_button";
  if (link.closest(".journey-hero, .home-hero, .hero")) return "hero_section";
  const path = window.location.pathname.replace(/^\/zh(?=\/|$)/, "");
  if (path === "/contact") return "contact_page";
  if (path.startsWith("/journeys/")) return "tour_page";
  return "page_content";
}

export function isConsultationEmail(raw: string) {
  try { const u = new URL(raw); return u.protocol === "mailto:" && decodeURIComponent(u.pathname).toLowerCase() === siteConfig.enquiryEmail.toLowerCase(); } catch { return false; }
}
export function withEmailRef(raw: string, ref: string, zh = false) {
  const u = new URL(raw);
  const oldRef = /\s*(?:\[Ref:\s*HCT-\d{8}-[A-F0-9]{16}\]|Ref:\s*HCT-\d{8}-[A-F0-9]{16})\s*$/i;
  const subject = (u.searchParams.get("subject") || (zh ? "云南旅行咨询" : "Yunnan Travel Enquiry")).replace(oldRef,"").trim();
  const body = (u.searchParams.get("body") || "").replace(oldRef,"").trimEnd();
  // RFC 6068 uses percent encoding, not the plus encoding of URLSearchParams.
  const params = [...u.searchParams.entries()].filter(([key]) => !["subject","body"].includes(key.toLowerCase()));
  params.push(["subject",subject+" [Ref: "+ref+"]"],["body",body+"\r\n\r\nRef: "+ref]);
  return "mailto:"+u.pathname+"?"+params.map(([k,v])=>encodeURIComponent(k)+"="+encodeURIComponent(v)).join("&");
}

export function installWhatsAppTracking() {
  const recent = new WeakMap<HTMLAnchorElement, number>();
  function normalize(link: HTMLAnchorElement) {
    if (isConsultationWhatsApp(link.href)) {
      if (!new URL(link.href).searchParams.get("text")) link.href = buildWhatsAppUrl(undefined, window.location.pathname.startsWith("/zh") ? "zh" : "en");
    }
  }
  document.querySelectorAll<HTMLAnchorElement>("a[href]").forEach(normalize);
  const observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (!(node instanceof Element)) continue;
      if (node.matches("a[href]")) normalize(node as HTMLAnchorElement);
      node.querySelectorAll<HTMLAnchorElement>("a[href]").forEach(normalize);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  function click(event: MouseEvent) {
    if (event.type === "auxclick" && event.button !== 1) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!link || (!isConsultationWhatsApp(link.href) && !isConsultationEmail(link.href))) return;
    const now = Date.now();
    if (now - (recent.get(link) || 0) < 1500) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    recent.set(link, now);
    const leadId = generateLeadId();
    if (isConsultationEmail(link.href)) {
      link.href = withEmailRef(link.href, leadId, window.location.pathname.startsWith("/zh"));
      if (analyticsDenied()) return;
      const location = link.dataset.ctaLocation || whatsappLocation(link);
      const attr = getAttribution();
      trackEvent("email_click", { channel:"email", lead_id:leadId, event_id:leadId, page_path:window.location.pathname, conversion_page:window.location.pathname, cta_location:location, first_source:attr.first.source, first_medium:attr.first.medium, last_source:attr.last.source, last_medium:attr.last.medium, transport_type:"beacon" });
      savePassiveRecord(createPassiveRecord(leadId,"email_click","email",location));
      return;
    }
    // Update synchronously and let the native anchor open with its original target.
    // No window.open, awaited request, extra screen or popup-blocker dependency.
    link.href = withWhatsAppRef(link.href, leadId, window.location.pathname.startsWith("/zh") ? "zh" : "en");
    const attribution = getAttribution();
    if (analyticsDenied()) return;
    const conversionPage = window.location.pathname.slice(0, 500);
    const location = whatsappLocation(link);
    const payload = {
      lead_id: leadId, event_id: leadId, source_label: attribution.last.source_label,
      first_source: attribution.first.source, first_medium: attribution.first.medium,
      last_source: attribution.last.source, last_medium: attribution.last.medium,
      campaign: attribution.last.params.utm_campaign || "", conversion_page: conversionPage,
      whatsapp_location: location, cta_location: link.dataset.ctaLocation || location,
      page_path: conversionPage, lead_type: "whatsapp_click",
    };
    trackEvent("whatsapp_click", payload);
    // Save attribution under the same Ref without putting any tracking data
    // into the customer's WhatsApp message. A beacon cannot hold up navigation.
    // Clicks are not confirmed WhatsApp messages, and never trigger emails.
    const record = JSON.stringify({
      ref: leadId, visitor_id: contactVisitorId(),
      captured_at: new Date(now).toISOString(),
      conversion_url: window.location.href,
      whatsapp_location: location,
      first: attribution.first,
      last: attribution.last,
      session: attribution.session,
    });
    try {
      const body = new Blob([record], { type: "application/json" });
      const queued = typeof navigator.sendBeacon === "function" &&
        navigator.sendBeacon("/api/whatsapp-ref", body);
      if (!queued) {
        void fetch("/api/whatsapp-ref", {
          method: "POST", headers: { "content-type": "application/json" },
          body: record, keepalive: true, credentials: "same-origin",
        }).catch(() => { /* Never block the consultation */ });
      }
    } catch {
      // Browser storage/network restrictions must not block WhatsApp.
    }
  }
  function copySelection() {
    if (analyticsDenied()) return;
    const value = window.getSelection()?.toString().trim() || "";
    const phone = new URL(siteConfig.whatsappUrl).pathname.slice(1);
    const channel = value.toLowerCase() === siteConfig.enquiryEmail.toLowerCase() ? "email" : value === WECHAT_ID ? "wechat" : /^[+\d ()-]+$/.test(value) && value.replace(/\D/g,"") === phone ? "whatsapp" : null;
    if (!channel) return;
    const ref = generateLeadId(), status = channel === "email" ? "email_address_copy" : channel === "wechat" ? "wechat_id_copy" : "whatsapp_id_copy";
    const location = window.getSelection()?.anchorNode?.parentElement?.closest("[data-contact-widget]") ? "floating_contact" : "page_content";
    trackEvent(status,{channel,lead_id:ref,event_id:ref,page_path:window.location.pathname,cta_location:location});
    savePassiveRecord(createPassiveRecord(ref,status,channel,location));
  }
  document.addEventListener("copy", copySelection);
  document.addEventListener("click", click, true);
  document.addEventListener("auxclick", click, true);
  return () => {
    observer.disconnect();
    document.removeEventListener("copy",copySelection);
    document.removeEventListener("click", click, true);
    document.removeEventListener("auxclick", click, true);
  };
}
