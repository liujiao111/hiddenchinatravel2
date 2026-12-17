import { captureCrm, type Intake } from "@/lib/crm-store";
import { enqueueEnquiry, screeningEnabled } from "@/lib/enquiry-screening";
import { recordRuleRejection, internalNotificationsEnabled } from "@/lib/enquiry-notifications";
import { detectEnquirySpam, isEnquirySpam } from "@/lib/enquiry-spam";
import { prepareFormRecord, saveFormRecord } from "@/lib/lead-ref";
import { Resend } from "resend";
import { businessEnquiryEmailText, enquiryEmailText, enquirySubject, parseBusinessEnquiry, parseEnquiry } from "@/lib/enquiry";
import { getEnquiryMailConfig } from "@/lib/enquiry-mail";
import { checkDriverRateLimit } from "@/lib/driver-distributed-rate-limit.mjs";

async function readEnquiryBody(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) return request.json() as Promise<Record<string, unknown>>;
  const form = await request.formData();
  return Object.fromEntries(form.entries());
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await readEnquiryBody(request);
  } catch {
    return Response.json({ error: "Unable to read this enquiry." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body) ||
      (body.enquiryType != null && body.enquiryType !== "travel" && body.enquiryType !== "business")) {
    return Response.json({ error: "Unable to read this enquiry." }, { status: 400 });
  }

  const business = body.enquiryType === "business" ? parseBusinessEnquiry(body) : null;
  const travel = business ? null : parseEnquiry(body);
  if (business && "error" in business) {
    return Response.json({ error: business.error }, { status: 400 });
  }
  if (travel && "error" in travel) {
    return Response.json({ error: travel.error }, { status: 400 });
  }

  if ((travel && isEnquirySpam({name:travel.name,email:travel.email,message:travel.plans})) || (business && isEnquirySpam({name:business.name,email:business.email,message:business.message}))) {
    if (internalNotificationsEnabled()) {
      // Bound counter writes with the same shared rate limiter; a telemetry
      // outage must never weaken the original rejection.
      try {
        const limit=await checkDriverRateLimit(request,"contact-enquiry");
        if(limit.allowed){
          const reason=travel?detectEnquirySpam({name:travel.name,email:travel.email,message:travel.plans}):business?detectEnquirySpam({name:business.name,email:business.email,message:business.message}):null;
          if(reason)await recordRuleRejection(business?"business":"contact",reason);
        }
      } catch { console.error("[enquiry-internal] rule counter deferred"); }
    }
    return Response.json({ error: "Please describe your travel plans and try again." }, { status: 422 });
  }

  try {
    const limit = await checkDriverRateLimit(request, "contact-enquiry");
    if (!limit.allowed) return Response.json(
      { error: "Too many enquiries. Please try again later or contact us on WhatsApp." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter), "Cache-Control": "no-store" } });
  } catch {
    console.error("[enquiry-security] Shared request limiter unavailable");
    return Response.json({ error: "The enquiry form is temporarily busy. Please try again shortly." }, { status: 503 });
  }

  let formRecord: ReturnType<typeof prepareFormRecord> | undefined;
  let subject: string;
  let text: string;
  if (business) {
    subject = `[Business Enquiry] ${business.organization} · ${business.name}`;
    text = businessEnquiryEmailText(business);
  } else if (travel) {
    // A successful travel enquiry gets a Ref even for legacy/no-JS clients.
    const tracking = body.tracking && typeof body.tracking === "object" ? body.tracking as Record<string, unknown> : {};
    const formName = ["trip_planning_contact", "quick_ask"].includes(String(tracking.form_name || "")) ? String(tracking.form_name) : "contact_enquiry";
    const fallbackUrl = travel.source.startsWith("https://hiddenchinatravel.com/") ? travel.source : "https://hiddenchinatravel.com/contact";
    formRecord = prepareFormRecord(tracking, fallbackUrl, formName);
    subject = enquirySubject(travel);
    text = "Ref: " + formRecord.ref + "\n\n" + enquiryEmailText(travel);
  } else {
    return Response.json({ error: "Unable to read this enquiry." }, { status: 400 });
  }
  const intake: Intake = business ? { channel:"form", category:"business", name:business.name, email:business.email,
    service:"B2B / "+business.organization, requirements:business.message,
    details:{organization:business.organization,website:business.website} }
    : {channel:"form",name:travel!.name,email:travel!.email,whatsapp:travel!.whatsapp,
      travelTiming:travel!.travelWindow,party:travel!.travelers,service:travel!.interest,requirements:travel!.plans,
      ref:formRecord!.ref,attribution:formRecord,details:{budget:travel!.budget,originPage:travel!.originPage,originCta:travel!.originCta}};
  const replyTo = business?.email ?? travel?.email;
  const success = { ok: true, ref: formRecord?.ref };
  if (screeningEnabled()) {
    try {
      await enqueueEnquiry({intake,mail:{subject,text,replyTo},formRecord,conversion:(body.tracking as Record<string,unknown>|undefined)?.conversion});
      return Response.json({...success,screeningPending:true}, {headers:{"Cache-Control":"no-store"}});
    } catch {
      console.error("[enquiry-screening] durable intake unavailable");
      return Response.json({error:"We could not save your enquiry. Please try again or contact us on WhatsApp."},{status:503});
    }
  }
  // Existing path is retained behind the rollout flag until Preview validation.
  await captureCrm(intake);
  const { apiKey: key, from, to } = getEnquiryMailConfig();

  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[enquiry]\n", text);
      return Response.json(success);
    }
    console.error("[enquiry] RESEND_API_KEY is not configured.");
    return Response.json({ error: "Enquiry email is temporarily unavailable. Please use WhatsApp instead." }, { status: 503 });
  }

  // Reuse the sender configured for the custom journey form if no enquiry-specific
  // sender is set. Never fall back to Resend's example address (beth.t@example.com).
  if (!from) {
    console.error("[enquiry] No verified sender configured (ENQUIRY_FROM_EMAIL or CUSTOM_JOURNEY_FROM_EMAIL).");
    return Response.json({ error: "Enquiry email is temporarily unavailable. Please use WhatsApp instead." }, { status: 503 });
  }

  try {
    const resend = new Resend(key);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo,
      subject,
      text,
    });

    if (error) {
      console.error("[enquiry] Resend rejected the email:", {
        name: error.name,
        message: error.message,
        statusCode: error.statusCode,
      });
      return Response.json({ error: "We could not send this just now. Please try WhatsApp." }, { status: 502 });
    }
  } catch (error) {
    console.error("[enquiry] Resend request failed:", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "We could not send this just now. Please try WhatsApp." }, { status: 502 });
  }

  if (formRecord) await saveFormRecord(formRecord);
  return Response.json(success);
}
