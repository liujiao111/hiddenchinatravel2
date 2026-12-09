"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { ContactForm } from "@/components/contact-form";
import { BusinessEnquiryForm } from "@/components/business-enquiry-form";

const enquiryTypes = ["travel", "business"] as const;

export function ContactEnquiryTabs() {
  const t = useTranslations("businessEnquiry");
  const id = useId();
  const searchParams = useSearchParams();
  const [selection, setSelection] = useState<(typeof enquiryTypes)[number]>();
  const active = selection ?? (searchParams.get("type") === "business" ? "business" : "travel");

  return (
    <div data-enquiry-scroll-target>
      <div className="contact-enquiry-tabs" role="tablist" aria-label={t("tablist")}>
        {enquiryTypes.map((type) => (
          <button
            key={type}
            className="button button-text"
            id={`${id}-${type}-tab`}
            type="button"
            role="tab"
            aria-selected={active === type}
            aria-controls={`${id}-${type}-panel`}
            tabIndex={active === type ? 0 : -1}
            onClick={() => setSelection(type)}
            onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === "Home" ? "travel" : event.key === "End" ? "business" : type === "travel" ? "business" : "travel";
              setSelection(next);
              document.getElementById(`${id}-${next}-tab`)?.focus();
            }}
          >
            {t(type)}
          </button>
        ))}
      </div>
      <div id={`${id}-travel-panel`} role="tabpanel" aria-labelledby={`${id}-travel-tab`} hidden={active !== "travel"}>
        <ContactForm />
      </div>
      <div id={`${id}-business-panel`} role="tabpanel" aria-labelledby={`${id}-business-tab`} hidden={active !== "business"}>
        <BusinessEnquiryForm />
      </div>
    </div>
  );
}
