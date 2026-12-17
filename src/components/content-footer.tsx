"use client";

import { Testimonials } from "./testimonials";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { licensedOperator } from "@/lib/journey-trust";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import { siteConfig } from "@/lib/site-config";

export function ContentCta() {
  const t = useTranslations("contentCta");
  return <section className="content-cta"><div><p>{t("kicker")}</p><h2>{t("heading")}</h2><span>{t("body")}</span><a className="button button-light" href="#ask-joy">{t("button")}</a></div></section>;
}

export function ContentFooter({ reviewsInPage = false, journeyWhatsapp }: { reviewsInPage?: boolean; journeyWhatsapp?: string }) {
  const t = useTranslations("footer");
  const isZh = useLocale() === "zh";
  const whatsapp = journeyWhatsapp || buildWhatsAppMessageUrl(t("whatsappMessage"));
  const agencyValues = {
    agencyEn: licensedOperator.nameEn,
    agencyZh: licensedOperator.nameZh,
    permit: licensedOperator.permitNumber,
    credit: licensedOperator.unifiedSocialCreditCode,
    addressEn: licensedOperator.addressEn,
    addressZh: licensedOperator.addressZh,
  };

  return (
    <>
    {reviewsInPage ? null : <Testimonials />}
    <footer className="footer">
      <div className="shell footer-grid">
        <section className="footer-brand" aria-labelledby="footer-brand-title">
          <h2 id="footer-brand-title">Hidden China Travel</h2>
          <p className="footer-tagline">{t("tagline")}</p>
          <p>{t("intro")}</p>
          <p className="footer-origin">{t("origin")}</p>
          <p className="footer-origin">{t("companyLine", agencyValues)}</p>
          <p className="footer-origin">{t("address", agencyValues)}</p>
          <p className="footer-origin">{isZh ? `法定代表人：${licensedOperator.legalRepresentativeZh} · 许可业务：${licensedOperator.businessScopeZh}` : `Legal representative: ${licensedOperator.legalRepresentativeZh} · Licensed scope: ${licensedOperator.businessScopeEn}`}</p>
          <p className="footer-origin">{isZh ? "旅游投诉：" : "Tourism complaints: "}<a href="tel:087112345">{licensedOperator.tourismComplaintHotline}</a> · <a href="https://www.mct.gov.cn/hdjl/12318whscjb/" target="_blank" rel="noopener noreferrer">{isZh ? "文旅投诉平台" : "Official tourism complaint portal"}</a></p>
          <p className="footer-origin"><a href={licensedOperator.creditRegistryUrl} target="_blank" rel="noopener noreferrer">{t("registry")}</a></p>
          <nav className="footer-social" aria-label="Social media">
            <a href={siteConfig.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8.2h2.8l.42-3.2H13.5V7.55c0-.93.26-1.56 1.6-1.56h1.72V3.13A23.7 23.7 0 0 0 14.3 3C11.8 3 10.1 4.52 10.1 7.32V9.6H7.3v3.2h2.8V21z"/></svg>
            </a>
            <a href={siteConfig.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zm8 2H8a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3zm-4 3.2A4.8 4.8 0 1 1 7.2 13 4.8 4.8 0 0 1 12 8.2zm0 2A2.8 2.8 0 1 0 14.8 13 2.8 2.8 0 0 0 12 10.2zM17.35 6.4a1 1 0 1 1-1 1 1 1 0 0 1 1-1z"/></svg>
            </a>
            <a href={siteConfig.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.2 3h3.05c.22 2.02 1.54 3.5 3.55 3.72v3.02c-1.2.12-2.32-.2-3.45-.86v6.67c0 4.7-5.2 6.2-8.18 3.18A4.86 4.86 0 0 1 10.4 9.4v3.2a1.82 1.82 0 1 0 1.82 1.82V3z"/></svg>
            </a>
          </nav>
        </section>

        <nav className="footer-nav" aria-label={t("productsNavigation")}>
          <h3>{t("journeysHeading")}</h3>
          <Link href="/private-yunnan-tours" data-cta-location="footer_private_tours">{t("journeyCustom")}</Link>
          <Link href="/yunnan-tour-packages" data-cta-location="footer_tour_packages">{t("journeyAll")}</Link>
          <Link href="/journeys/kunming-dali-shaxi-lijiang-6-days" data-cta-location="footer_first_encounter">{t("journeyFirst")}</Link>
          <Link href="/journeys/kunming-dali-lijiang-shangri-la-private-tour" data-cta-location="footer_essence">{t("journeyEssence")}</Link>
          <Link href="/journeys/10-day-classic-yunnan-tour" data-cta-location="footer_classic_ten">{isZh ? "10天经典云南" : "10-Day Classic Yunnan"}</Link>
          <h3>{t("independentHeading")}</h3>
          <Link href="/yunnan-private-driver" data-cta-location="footer_private_driver">{t("privateDriver")}</Link>
          <Link href="/yunnan-private-driver#multi-day-private-driver" data-cta-location="footer_driver_multi">{t("multiDayDriver")}</Link>
          <Link href="/yunnan-private-driver#private-car-by-day" data-cta-location="footer_driver_day">{t("dayDriver")}</Link>
          <Link href="/yunnan-private-driver#intercity-transfers" data-cta-location="footer_driver_intercity">{t("intercityDriver")}</Link>
          <Link href="/yunnan-private-driver#airport-station-transfers" data-cta-location="footer_driver_arrival">{t("arrivalDriver")}</Link>
          <Link href="/yunnan-experiences" data-cta-location="footer_local_experiences">{t("experiences")}</Link>
        </nav>

        <nav className="footer-nav footer-resources" aria-label={t("resourcesNavigation")}>
          <h3>{t("destinationsHeading")}</h3>
          <div className="footer-guide-group">
            <Link className="footer-guide-title" href="/china-destinations/yunnan">{t("yunnanGuide")}</Link>
            <div className="footer-topic-links" aria-label={t("destinationsHeading")}>
              <Link href="/kunming-travel-guide">{t("destKunming")}</Link>
              <Link href="/dali-travel-guide">{t("destDali")}</Link>
              <Link href="/lijiang-travel-guide">{t("destLijiang")}</Link>
              <Link href="/shaxi-ancient-town-guide">{t("destShaxi")}</Link>
              <Link href="/shangri-la-travel-guide">{t("destShangriLa")}</Link>
            </div>
          </div>
          <h3>{t("essentialsHeading")}</h3>
          <Link href="/survival-kit">{t("survivalKit")}</Link>
          <Link href="/china-travel-essentials">{t("travelGuides")}</Link>
          <Link href="/china-visa-checker">{t("visaChecker")}</Link>
          <Link href="/payments-in-china">{t("payments")}</Link>
          <Link href="/china-currency-converter">{t("currencyConverter")}</Link>
          <Link href="/internet-in-china">{t("internet")}</Link>
          <Link href="/transport-in-china">{t("transport")}</Link>
          <Link href="/attraction-tickets-in-china">{t("booking")}</Link>
        </nav>

        <nav className="footer-nav" aria-label={t("companyNavigation")}>
          <h3>{t("companyHeading")}</h3>
          <Link href="/about-us">{t("aboutBrand")}</Link>
          <Link href="/about-us#joy">{t("about")}</Link>
          <Link href="/traveler-stories">{t("stories")}</Link>
          <Link href="/licensed-operator">{t("licensed")}</Link>
          <h3>{t("supportHeading")}</h3>
          <Link href="/contact" data-cta-location="footer_contact">{t("contact")}</Link>
          <Link href="/booking">{t("bookingService")}</Link>
          <Link href={whatsapp} data-cta-location="footer_whatsapp">{t("whatsappSupport")}</Link>
        </nav>
      </div>

      <section className="shell footer-trust" aria-label={t("trustHeading")}>
        <Link className="footer-trust-item" href="/licensed-operator">
          <span className="footer-trust-index" aria-hidden="true">01</span>
          <span className="footer-trust-copy"><strong>{t("trustLicenseLabel")}</strong><span>{t("trustLicense", { permit: licensedOperator.permitNumber })}</span></span>
        </Link>
        <Link className="footer-trust-item" href="/booking">
          <span className="footer-trust-index" aria-hidden="true">02</span>
          <span className="footer-trust-copy"><strong>{t("trustPaymentsLabel")}</strong><span>{t("trustPayments")}</span></span>
        </Link>
        <Link className="footer-trust-item" href="/booking">
          <span className="footer-trust-index" aria-hidden="true">03</span>
          <span className="footer-trust-copy"><strong>{t("trustBookingLabel")}</strong><span>{t("trustBooking")}</span></span>
        </Link>
      </section>

      <div className="shell footer-cta">
        <p>{t("ctaText")}</p>
        <Link href={whatsapp} data-cta-location="footer_cta_whatsapp">{t("ctaLink")} <span aria-hidden="true">→</span></Link>
      </div>

      <div className="shell footer-bottom">
        <span>{t("copyright")}</span>
        <nav className="footer-legal" aria-label={t("legalNavigation")}>
          <Link href="/privacy-policy">{t("privacy")}</Link>
          <Link href="/booking">{t("bookingService")}</Link>
          <Link href="/terms-of-service">{t("terms")}</Link>
          <Link href="/affiliate-disclosure">{t("affiliate")}</Link>
        </nav>
      </div>
    </footer>
    </>
  );
}
