import { siteConfig } from "./site-config";

// Centralized localized consultation templates. No personal details are inserted automatically.
export const WHATSAPP_MESSAGE = "Hi Hidden China Travel team, I'm interested in planning a private Yunnan trip.\n\nWe're thinking of traveling in:\nNumber of travelers:\nApproximate trip length:\nPlaces we'd love to visit:\n\nI'd appreciate your suggestions. Thanks!";
export const WHATSAPP_MESSAGE_ZH = "你好，我想了解云南私人定制旅行。\n\n大概出行月份：\n同行人数：\n预计旅行天数：\n感兴趣的地方：\n\n麻烦帮我看看可以怎么安排，谢谢！";
export function buildWhatsAppMessageUrl(message: string) {
  return `${siteConfig.whatsappUrl}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppUrl(leadId?: string, locale: "en" | "zh" = "en") {
  const base = locale === "zh" ? WHATSAPP_MESSAGE_ZH : WHATSAPP_MESSAGE;
  const message = leadId ? `${base}\n\nRef: ${leadId}` : base;
  return buildWhatsAppMessageUrl(message);
}
// Preserve page-specific requests while replacing only our previous tracking reference.
export function withWhatsAppRef(raw: string, leadId: string, locale: "en" | "zh" = "en") {
  const url = new URL(raw);
  const original = (url.searchParams.get("text") || "").replace(/(?:\r?\n)*Ref: HCT-\d{8}-[A-F0-9]{16}\s*$/i, "").trim();
  const fallback = locale === "zh" ? WHATSAPP_MESSAGE_ZH : WHATSAPP_MESSAGE;
  url.searchParams.set("text", `${original || fallback}\n\nRef: ${leadId}`);
  return url.toString();
}
export function isConsultationWhatsApp(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    return `${url.origin}${url.pathname}` === siteConfig.whatsappUrl;
  } catch { return false; }
}
export function generateLeadId(now = new Date()) {
  const day = now.toISOString().slice(0, 10).replaceAll("-", "");
  return `HCT-${day}-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
}
