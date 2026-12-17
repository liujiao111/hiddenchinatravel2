// High-confidence rejection only. Unknown language, short messages, missing dates,
// unfamiliar domains and ordinary travel links must never be sufficient alone.
export const enquiryIntents = ["travel_enquiry","business_partnership","customer_support","unsolicited_promotion","malicious_spam","uncertain"] as const;
export type EnquiryIntent = typeof enquiryIntents[number];
export type SpamReason = "known_sender_domain" | "transfer_claim" | "link_in_name_lure" | "unrelated_application_lure" | "reward_lure";
const normalize = (value: string) => value.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/gu, "").trim();
const url = /https?:\/\/|www\./iu;
const prize = /(?:вознаграждени|выигрыш|бонус|приз|перевод)/iu;
const lure = /(?:по ссылке|перейдите|получить|получите|откройте|жд[её]т вас|заберите)/iu;
export function isTransferClaimSpam(message: string): boolean {
  const text = normalize(message);
  return url.test(text)
    && /(?:вам|для вас)\s+(?:денежный\s+)?перевод/iu.test(text)
    && /(?:получить|получите|забрать|заберите)\s+(?:тут|здесь|по ссылке)/iu.test(text);
}
export function detectEnquirySpam(input: { name: string; email: string; message: string }, blockedDomains = process.env.ENQUIRY_SPAM_EMAIL_DOMAINS || ""): SpamReason | null {
  const name = normalize(input.name);
  const message = normalize(input.message);
  const domain = input.email.trim().toLowerCase().split("@").at(-1)?.replace(/\.$/, "") || "";
  const deny = new Set(blockedDomains.split(/[\s,;]+/).map(x=>x.toLowerCase().replace(/\.$/,"")).filter(Boolean));
  if (deny.has(domain)) return "known_sender_domain";
  if (isTransferClaimSpam(name) || isTransferClaimSpam(message)) return "transfer_claim";
  if (url.test(name) && prize.test(name) && lure.test(name)) return "link_in_name_lure";
  if (url.test(message) && prize.test(message) && lure.test(message)
      && /(?:личный эксклюзивный|вы стали обладателем|вы получили|жд[её]т вас)/iu.test(message)) return "reward_lure";
  // Match an unrelated application/photo lure, not travelers mentioning escorts,
  // assistance, travel documents or photos. Never dereference submitted links.
  if (url.test(message) && /\bescort\s+application\b/iu.test(message)
      && /\b(?:photos?|pictures?|images?)\b/iu.test(message)
      && /\b(?:uploaded|preview|quality|review|check)\b/iu.test(message)
      && !/\b(?:tour|travel|trip|itinerary|driver|transfer|hotel|Yunnan|guide|booking)\b/iu.test(message)) return "unrelated_application_lure";
  return null;
}
export function isEnquirySpam(input: { name: string; email: string; message: string }): boolean {
  return detectEnquirySpam(input) !== null;
}
export function crmCategoryForIntent(intent: EnquiryIntent): "travel"|"business"|"spam"|"review" {
  if (intent === "travel_enquiry") return "travel";
  if (intent === "business_partnership") return "business";
  if (intent === "malicious_spam" || intent === "unsolicited_promotion") return "spam";
  return "review";
}
