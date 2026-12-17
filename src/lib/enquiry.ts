export const travelWindows = ["Within 1 month", "1–3 months", "3–6 months", "More than 6 months", "Just researching"] as const;
export const interests = ["Yunnan Journey", "Private Travel", "Custom Trip Planning", "China Travel Advice", "Not Sure Yet"] as const;
export const partySizes = ["1 traveler", "2 travelers", "3–4 travelers", "5–6 travelers", "7 or more", "Not decided yet"] as const;
export const budgetBands = ["Please advise", "Under US$1,500", "US$1,500–2,500", "US$2,500–4,000", "US$4,000+"] as const;

const tripInterests = new Set<string>(["Yunnan Journey", "Private Travel", "Custom Trip Planning"]);
const openAnswers = /not decided yet|not sure yet|just researching/i;

export type Enquiry = {
  name: string;
  email: string;
  whatsapp: string;
  travelWindow: string;
  interest: string;
  plans: string;
  source: string;
  originPage: string;
  originCta: string;
  travelers: string;
  budget: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function optionalChoice(value: string, allowed: readonly string[]) {
  if (!value) return "";
  if (!allowed.includes(value)) return null;
  return value;
}

function cleanSource(value: string) {
  const source = value.trim();
  if (/[\s<>]/.test(source)) return "";
  // Keep relative paths from older clients, and preserve full URLs without truncating tracking parameters.
  if (source.startsWith("/") && !source.startsWith("//")) return source;
  try {
    const url = new URL(source);
    return url.protocol === "https:" || url.protocol === "http:" ? source : "";
  } catch {
    return "";
  }
}

function cleanOriginPage(value: string) {
  // Internal path only: no external URLs, query strings, fragments or control chars.
  return /^\/(?!\/)[^?#\s<>]{0,499}$/.test(value) ? value : "";
}

function cleanOriginCta(value: string) {
  return value.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

function cleanTravelDates(value: string) {
  const travelWindow = value.trim().slice(0, 180);
  if (/[\r\n<>]/.test(travelWindow)) return null;
  return travelWindow;
}

export function isTripPlanningSection(section?: string) {
  const value = section?.toLowerCase() ?? "";
  return value.includes("itinerary") || value.includes("destination");
}

export function parseEnquiry(input: Record<string, unknown>): Enquiry | { error: string } {
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim();
  const whatsapp = String(input.whatsapp ?? "").trim();
  const travelWindow = cleanTravelDates(String(input.travelWindow ?? ""));
  const interestValue = String(input.interest ?? "").trim() || "Yunnan Journey";
  const plans = String(input.plans ?? "").trim();
  const allowEmptyPlans = input.allowEmptyPlans === true;
  const travelers = optionalChoice(String(input.travelers ?? "").trim(), partySizes);
  const budget = optionalChoice(String(input.budget ?? "").trim(), budgetBands);
  const honeypot = String(input.website ?? "").trim() || String(input.company ?? "").trim();

  if (honeypot) return { error: "Unable to send this enquiry." };
  if (name.length < 2 || name.length > 120 || /[\r\n]/.test(name)) return { error: "Please add your name." };
  if (email.length > 254 || !emailPattern.test(email) || /[\r\n]/.test(email)) return { error: "Please add a valid email address." };
  if (travelWindow === null) return { error: "Please check your travel dates." };
  if (!interests.includes(interestValue as (typeof interests)[number])) return { error: "Please choose what you are hoping to plan." };
  if (travelers === null) return { error: "Please choose a group size." };
  if (budget === null) return { error: "Please choose a budget range." };
  if (!allowEmptyPlans && plans.length < 10) return { error: "Please tell us a little about your plans." };
  if (plans.length > 4000) return { error: "Please keep your note under 4,000 characters." };
  if (whatsapp.length > 40) return { error: "Please check the WhatsApp number." };

  return { name, email, whatsapp, travelWindow, interest: interestValue, plans, source: cleanSource(String(input.source ?? "")), originPage: cleanOriginPage(String(input.originPage ?? "")), originCta: cleanOriginCta(String(input.originCta ?? "")), travelers, budget };
}

export function parseBusinessEnquiry(input: Record<string, unknown>) {
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim();
  const organization = String(input.organization ?? "").trim();
  const organizationWebsite = String(input.organizationWebsite ?? "").trim();
  const message = String(input.message ?? "").trim();
  const website = organizationWebsite ? cleanSource(organizationWebsite) : "";

  if (String(input.website ?? "").trim()) return { error: "invalid" } as const;
  if (!name || name.length > 120 || /[\r\n]/.test(name)) return { error: "name" } as const;
  if (email.length > 254 || !emailPattern.test(email)) return { error: "email" } as const;
  if (!organization || organization.length > 160 || /[\r\n]/.test(organization)) return { error: "organization" } as const;
  if (organizationWebsite && (organizationWebsite.length > 500 || !/^https?:\/\//i.test(website))) return { error: "website" } as const;
  if (!message || message.length > 4000) return { error: "message" } as const;

  return { name, email, organization, website, message };
}

export function businessEnquiryEmailText(enquiry: Exclude<ReturnType<typeof parseBusinessEnquiry>, { error: string }>) {
  return [
    "Enquiry type: Business & Partnerships",
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Company or organization: ${enquiry.organization}`,
    ...(enquiry.website ? [`Website: ${enquiry.website}`] : []),
    "",
    "Partnership details:",
    enquiry.message,
  ].join("\n");
}

export function missingQuoteFacts(enquiry: Enquiry) {
  const missing: string[] = [];
  if (!enquiry.travelWindow || openAnswers.test(enquiry.travelWindow)) missing.push("travel timing");
  if (!enquiry.travelers || openAnswers.test(enquiry.travelers)) missing.push("party size");
  return missing;
}

export function isQuoteReady(enquiry: Enquiry) {
  return tripInterests.has(enquiry.interest) && missingQuoteFacts(enquiry).length === 0;
}

export function enquirySubject(enquiry: Enquiry) {
  const label = isQuoteReady(enquiry) ? "Quote-ready" : "New enquiry";
  return `[Travel Enquiry] ${label}: ${enquiry.name.replace(/[\r\n]/g, " ")} · Yunnan trip`;
}

export function enquiryMessage(enquiry: Enquiry) {
  return [
    "Hi Hidden China Travel team, I'd like to talk about my Yunnan trip.",
    "",
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `WhatsApp: ${enquiry.whatsapp || "Not provided"}`,
    `Travel dates: ${enquiry.travelWindow || "Not provided"}`,
    `Travelers: ${enquiry.travelers || "Not provided"}`,
    ...(enquiry.budget ? [`Budget per person: ${enquiry.budget}`] : []),
    `Enquiry origin page: ${enquiry.originPage || "Direct / unknown"}`,
    ...(enquiry.originCta ? [`Origin CTA: ${enquiry.originCta}`] : []),
    ...(enquiry.source ? [`Page: ${enquiry.source}`] : []),
    "",
    "My plans:",
    enquiry.plans,
  ].join("\n");
}

export function enquiryEmailText(enquiry: Enquiry) {
  const missing = missingQuoteFacts(enquiry);
  const ready = isQuoteReady(enquiry);
  const firstReply = ready
    ? "Send a short route sketch for these dates and this party, with a price range if their note includes a budget, inclusions, and one next step. Ask another question only if their note conflicts with the facts above."
    : `Answer their note first. Ask only for what is missing: ${missing.join(", ") || "whether they want a private Yunnan trip"}.`;

  return [
    enquiryMessage(enquiry),
    "",
    ready ? "Status: enough to send a route sketch." : `Status: still need ${missing.join(", ") || "a clearer trip intent"} before a detailed route.`,
    "",
    "Suggested first reply:",
    firstReply,
  ].join("\n");
}

export function contactHref(interest?: string) {
  const path = interest ? `/contact?interest=${encodeURIComponent(interest)}` : "/contact";
  return `${path}#enquire`;
}
