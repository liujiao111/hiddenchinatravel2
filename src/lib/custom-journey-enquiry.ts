import { cleanTracking, parseAttribution, type Attribution } from "./attribution";

export const journeyInterests = ["Local culture", "Food & markets", "Photography", "Nature & walking", "Family time", "A slower pace", "Tea & crafts", "Halal / Muslim-friendly", "Not sure yet"] as const;
export const journeyBudgets = ["Please advise", "Under US$1,500", "US$1,500–2,500", "US$2,500–4,000", "US$4,000+"] as const;
export const journeyComfort = ["Please advise", "Comfortable hotels", "Boutique stays", "Luxury stays", "A mix"] as const;

export type CustomJourneyEnquiry = {
  name: string; email: string; whatsapp: string; travelTiming: string; tripLength: string;
  adults: number; children: number; destinations: string; budget: string; comfort: string;
  interests: string[]; notes: string; consent: boolean; website: string; requestId: string;
  attribution?: Attribution; conversionPage?: string;
};

export function parseCustomJourneyEnquiry(value: unknown): CustomJourneyEnquiry | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const limits: Record<string, number> = { name: 100, email: 254, whatsapp: 40, travelTiming: 100, tripLength: 80, destinations: 700, budget: 60, comfort: 60, notes: 3000, website: 200, requestId: 36 };
  const fields: Record<string, string> = {};
  for (const [key, limit] of Object.entries(limits)) {
    if (typeof input[key] !== "string" || input[key].length > limit) return null;
    fields[key] = input[key].trim();
  }
  if (!fields.name || /[\r\n]/.test(fields.name + fields.email)) return null;
  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return null;
  if (!fields.email && (!fields.whatsapp || fields.whatsapp.replace(/\D/g, "").length < 8)) return null;
  if (input.consent !== true || fields.website || !/^[0-9a-f-]{36}$/i.test(fields.requestId)) return null;
  if (!Number.isInteger(input.adults) || Number(input.adults) < 1 || Number(input.adults) > 30 || !Number.isInteger(input.children) || Number(input.children) < 0 || Number(input.children) > 20) return null;
  if (!journeyBudgets.includes(fields.budget as typeof journeyBudgets[number]) || !journeyComfort.includes(fields.comfort as typeof journeyComfort[number])) return null;
  if (!Array.isArray(input.interests) || input.interests.length > journeyInterests.length || input.interests.some(item => typeof item !== "string" || !journeyInterests.includes(item as typeof journeyInterests[number]))) return null;
  const attribution = parseAttribution(input.attribution) ?? undefined;
  const conversionPage = typeof input.conversionPage === "string" && /^\/(?!\/)[^?#\s<>]{0,499}$/.test(input.conversionPage) ? input.conversionPage : undefined;
  return { ...fields, attribution, conversionPage, adults: Number(input.adults), children: Number(input.children), interests: [...new Set(input.interests)] as string[], consent: true } as CustomJourneyEnquiry;
}

// Operator display only: never mutate the parsed enquiry, CRM intake or tracking.
const provided = (value: string) => Boolean(value.trim()) &&
  !/^(?:not provided|not supplied|not applicable|not specified|not decided(?: yet)?|none|please advise|please suggest|not sure yet)(?: \(China time\))?$/i.test(value.trim());

function attributionSummary(enquiry: CustomJourneyEnquiry) {
  if (!enquiry.attribution) return [];
  const describe = (touch: Attribution["first"]) => {
    const source = cleanTracking(touch.source);
    const medium = cleanTracking(touch.medium);
    const label = cleanTracking(touch.source_label);
    const landing = cleanTracking(touch.landing_page, 500);
    return [ [source, medium].filter(Boolean).join(" / "), label, landing ].filter(Boolean).join(" · ");
  };
  const first = describe(enquiry.attribution.first), last = describe(enquiry.attribution.last);
  return first === last ? ["Source (browser-reported): " + first] :
    ["Source (browser-reported): first " + first + "; last " + last];
}

function driverFields(notes: string) {
  // The driver form serializes a fixed header followed by the guest's free text.
  // If a legacy or malformed payload cannot be understood, show its raw notes.
  if (!notes.startsWith("PRODUCT ID: ")) return null;
  const marker = "\nRequirements: ";
  const at = notes.indexOf(marker);
  if (at < 0) return null;
  const keys = new Set(["PRODUCT ID", "CATEGORY", "Service", "Travel date", "Pickup time",
    "Travel end date", "Direction / selected route", "Airport / railway station",
    "Hotel service area", "Hotel address", "Train number", "Flight number",
    "Scheduled arrival time", "Preferred pickup time", "Arrival / departure flight or train",
    "Pickup", "Drop-off", "Vehicle requested", "Price", "Online guide price", "Online total",
    "Passengers", "Large suitcases", "Duration", "Stops / day plan"]);
  const fields = new Map<string, string>();
  let key = "";
  for (const line of notes.slice(0, at).split("\n")) {
    const match = /^([^:]+): (.*)$/.exec(line);
    if (match && keys.has(match[1])) {
      key = match[1];
      if (fields.has(key)) return null;
      fields.set(key, match[2]);
    } else if (key) {
      fields.set(key, fields.get(key) + "\n" + line);
    } else return null;
  }
  if (!["Service", "Travel date", "Pickup", "Drop-off", "Passengers", "Vehicle requested", "Stops / day plan"].every(k => fields.has(k))) return null;
  const requirements = notes.slice(at + marker.length).replace(
    /\nStatus: (?:enquiry only; no price, vehicle or payment confirmed|Checkout created; payment NOT yet completed; allocation pending)\nSource page: https?:\/\/[^\s]*$/,
    ""
  );
  return { fields, requirements };
}

export function enquiryEmailText(enquiry: CustomJourneyEnquiry) {
  const isDriver = /^\/(?:zh\/|en\/)?yunnan-private-driver\/?$/.test(enquiry.conversionPage || "");
  const driver = isDriver ? driverFields(enquiry.notes) : null;
  const approximateTravelers = enquiry.notes.match(/^Travelers selected: ([^\n]+)/)?.[1];
  const travelers = approximateTravelers ? approximateTravelers + " (approximate)" : enquiry.adults + " adults, " + enquiry.children + " children";
  const lines = [isDriver ? "New private driver enquiry" : "New tailor-made Yunnan journey enquiry", "",
    "Name: " + enquiry.name];
  const row = (label: string, value: string) => { if (provided(value)) lines.push(label + ": " + value); };
  row("Email", enquiry.email);
  row("WhatsApp", enquiry.whatsapp);
  row("Travelers", travelers);
  if (driver) {
    const get = (key: string) => driver.fields.get(key) || "";
    const start = enquiry.travelTiming, end = get("Travel end date");
    row("Travel dates", provided(end) && start !== end ? [start, end].filter(Boolean).join(" to ") : start);
    row("Trip length", enquiry.tripLength || get("Duration"));
    row("Service", get("Service"));
    const distinct = new Set<string>();
    for (const [label, value] of [
      ["Route", enquiry.destinations], ["Selected route", get("Direction / selected route")],
      ["Stops / day plan", get("Stops / day plan")],
    ]) {
      const normalized = value.trim().toLowerCase().replace(/\s+/g, " ");
      if (provided(value) && normalized !== "custom" && !distinct.has(normalized)) {
        row(label, value); distinct.add(normalized);
      }
    }
    for (const label of ["Pickup", "Drop-off", "Pickup time", "Airport / railway station",
      "Hotel service area", "Hotel address", "Train number", "Flight number",
      "Scheduled arrival time", "Preferred pickup time", "Arrival / departure flight or train",
      "Vehicle requested", "Large suitcases", "Online total", "Online guide price", "Price"]) row(label, get(label));
    if (driver.requirements.trim()) lines.push("", "Customer requirements (original):", driver.requirements);
    lines.push("", "Status: enquiry only; not a confirmed booking or payment.");
  } else {
    row("Travel dates", enquiry.travelTiming);
    row("Trip length", enquiry.tripLength);
    row("Destinations", enquiry.destinations);
    if (!isDriver) {
      row("Budget per person (USD, excluding international flights)", enquiry.budget);
      row("Hotels", enquiry.comfort);
      row("Interests", enquiry.interests.filter(provided).join(", "));
    }
    // Keep the whole original message for other forms and any unrecognized driver payload.
    if (enquiry.notes.trim()) lines.push("", "Additional notes:", enquiry.notes);
  }
  lines.push("", ...attributionSummary(enquiry));
  row("Submission page", enquiry.conversionPage || "");
  lines.push("Consent: enquiry follow-up only; no marketing subscription.");
  return lines.join("\n");
}
