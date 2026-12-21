"use client";

import { buildWhatsAppUrl, generateLeadId } from "@/lib/whatsapp";
import { AdsMeasurement } from "@/components/ads-measurement";
import { createFormTracking } from "@/lib/lead-ref-client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { scrollToConfirmation } from "@/components/hash-link";
import { scheduleScrollToEnquire, scrollToEnquire } from "@/components/enquire-link";
import { parseEnquiry, partySizes, type Enquiry } from "@/lib/enquiry";
import { siteConfig } from "@/lib/site-config";
import { trackEvent, trackAcceptedEnquiry } from "@/lib/analytics";
import { clearContactOrigin, readContactOrigin } from "@/lib/contact-origin";

export function ContactForm() {
  const t = useTranslations("contactForm");
  const tq = useTranslations("quickAsk");
  const privacy = useTranslations("customForm");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const submitting = useRef(false);
  const submission = useRef<{ fingerprint: string; ref: string; eventId: string } | null>(null);
  const [error, setError] = useState("");
  const [whatsappHref, setWhatsappHref] = useState("");
  const [sent, setSent] = useState<Enquiry | null>(null);

  const partySizeLabels = tq.raw("partySizeLabels") as Record<string, string>;

  useEffect(() => {
    scheduleScrollToEnquire();
    window.addEventListener("hashchange", scrollToEnquire);
    return () => window.removeEventListener("hashchange", scrollToEnquire);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || status === "success") return;
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const origin = readContactOrigin();
    const parsed = parseEnquiry({ ...data, source: window.location.href, originPage: origin?.page || "", originCta: origin?.cta || "", allowEmptyPlans: true });
    if ("error" in parsed) {
      setStatus("error");
      setError(parsed.error);
      return;
    }

    const whatsappUrl = buildWhatsAppUrl();
    setStatus("sending");
    setError("");
    setWhatsappHref(whatsappUrl);

    // Keep the same reference for a retry of the same enquiry. A changed
    // enquiry is a new submission, and the synchronous guard prevents double clicks.
    const fingerprint = JSON.stringify(parsed);
    if (submission.current?.fingerprint !== fingerprint) {
      submission.current = { fingerprint, ref: generateLeadId(), eventId: crypto.randomUUID() };
    }
    const formRef = submission.current.ref;
    submitting.current = true;
    const analyticsParams = {
      lead_id: formRef,
      event_id: submission.current.eventId,
      form_name: "trip_planning_contact",
      travel_window: parsed.travelWindow,
      interest: parsed.interest,
      page_path: window.location.pathname,
      enquiry_origin_page: parsed.originPage || "direct_or_unknown",
      enquiry_origin_cta: parsed.originCta || "unknown",
    };
    try { trackEvent("form_submit_attempt", analyticsParams); } catch { /* analytics cannot block a form */ }

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed, allowEmptyPlans: true, tracking: createFormTracking(formRef, "trip_planning_contact", "", data.adsMeasurement) }),
      });
      const result = await response.json().catch(() => ({ error: t("sendError") }));

      if (!response.ok || result.ok !== true) {
        setStatus("error");
        setError(typeof result.error === "string" ? result.error : t("sendError"));
        return;
      }

      // Count a lead only after the enquiry API confirms successful submission.
      trackAcceptedEnquiry(result, analyticsParams);
      clearContactOrigin();
      setSent(parsed);
      setStatus("success");
    } catch {
      setStatus("error");
      setError(t("sendError"));
    } finally {
      submitting.current = false;
    }
  }

  if (status === "success") {
    return (
      <div className="contact-form-success site-notice" role="status" tabIndex={-1} ref={scrollToConfirmation}>
        <h3>{t("successTitle")}</h3>
        <p>{t("successText", { replyTime: tq("replyTime") })}</p>
        {sent ? <p><a href={siteConfig.sampleItineraryPdf} download>{t("successSample")}</a></p> : null}
        <p>{t("successWhatsappNote")}</p>
        <a className="button button-primary" href={whatsappHref}>{t("successWhatsapp")}</a>
      </div>
    );
  }

  return (
    <form className="contact-form contact-enquiry-form" method="post" action="/api/enquiry" onSubmit={handleSubmit}>
      <div className="contact-field-row">
        <label>
          <span>{t("name")}</span>
          <input name="name" type="text" autoComplete="name" placeholder={t("namePlaceholder")} required />
        </label>
        <label>
          <span>{t("email")}</span>
          <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </label>
      </div>

      <label className="contact-honeypot" aria-hidden="true">
        <span>Website</span>
        <input name="website" type="text" tabIndex={-1} autoComplete="new-password" />
      </label>

      <label>
        <span>{t("whatsappLabel")} <small>{t("whatsappHint")}</small></span>
        <input name="whatsapp" type="tel" autoComplete="tel" maxLength={40} placeholder="+65 1234 5678" />
      </label>

      <div className="contact-field-row contact-trip-row">
        <label>
          <span>{t("when")}</span>
          <select name="travelWindow" defaultValue="" required>
            <option value="" disabled>{t("chooseTiming")}</option>
            <option value="Within 1 month">{t("whenNextMonth")}</option>
            <option value="In 1–2 months">{t("whenInOneMonth")}</option>
            <option value="In 3+ months">{t("whenInTwoMonths")}</option>
            <option value="Not decided yet">{t("notDecided")}</option>
          </select>
        </label>
        <label>
          <span>{t("travelers")}</span>
          <select name="travelers" defaultValue="" required>
            <option value="" disabled>{t("chooseTravelers")}</option>
            {partySizes.map((option) => <option key={option} value={option}>{partySizeLabels[option] ?? option}</option>)}
          </select>
        </label>
      </div>

      <label>
        <span>{t("plansLabel")}</span>
        <textarea
          name="plans"
          rows={7}
          placeholder={t("plansPlaceholder")}
          maxLength={4000}
        />
      </label>

      <AdsMeasurement />
      <button className="button button-primary" type="submit" disabled={status === "sending"}>
        {status === "sending" ? t("sending") : t("submit")}
      </button>
      {status === "error" ? <p className="contact-form-error site-notice site-notice-error" role="alert">{error} {whatsappHref ? <a href={whatsappHref}>{t("sendOnWhatsapp")}</a> : null}</p> : null}
      <p className="contact-form-note">{t("note")}</p>
      <p className="contact-form-note site-notice">{privacy("notePrivacy")} <Link href="/privacy-policy">{privacy("privacyLink")}</Link></p>
    </form>
  );
}
