"use client";

import { scrollToConfirmation } from "@/components/hash-link";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function BusinessEnquiryForm() {
  const t = useTranslations("businessEnquiry");
  const tc = useTranslations("contactForm");
  const privacy = useTranslations("customForm");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        setStatus("success");
        return;
      }
      const result = await response.json().catch(() => ({}));
      const field = result.error;
      setError(response.status === 400 && (
        field === "name" || field === "email" || field === "organization" ||
        field === "website" || field === "message"
      ) ? t(`errors.${field}`) : t("sendError"));
    } catch {
      setError(t("sendError"));
    }
    setStatus("error");
  }

  if (status === "success") {
    return (
      <div className="contact-form-success site-notice" role="status" tabIndex={-1} ref={scrollToConfirmation}>
        <h3>{t("successTitle")}</h3>
        <p>{t("successText")}</p>
      </div>
    );
  }

  return (
    <form className="contact-form contact-enquiry-form" method="post" action="/api/enquiry" onSubmit={handleSubmit}>
      <p>{t("intro")}</p>
      <input type="hidden" name="enquiryType" value="business" />
      <div className="contact-field-row">
        <label>
          <span>{tc("name")}</span>
          <input name="name" type="text" autoComplete="name" maxLength={120} required />
        </label>
        <label>
          <span>{tc("email")}</span>
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
      </div>
      <label className="contact-honeypot" aria-hidden="true">
        <span>Website</span>
        <input name="website" type="text" tabIndex={-1} autoComplete="new-password" />
      </label>
      <label>
        <span>{t("organization")}</span>
        <input name="organization" type="text" autoComplete="organization" maxLength={160} required />
      </label>
      <label>
        <span>{t("website")}</span>
        <input name="organizationWebsite" type="url" autoComplete="url" placeholder="https://example.com" maxLength={500} />
      </label>
      <label>
        <span>{t("message")}</span>
        <textarea name="message" rows={7} maxLength={4000} required />
      </label>
      <button className="button button-primary" type="submit" disabled={status === "sending"}>
        {status === "sending" ? tc("sending") : t("submit")}
      </button>
      {status === "error" ? <p className="contact-form-error site-notice site-notice-error" role="alert">{error}</p> : null}
      <p className="contact-form-note site-notice">{t("privacy")} <Link href="/privacy-policy">{privacy("privacyLink")}</Link></p>
    </form>
  );
}
