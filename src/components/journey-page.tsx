import { buildWhatsAppUrl } from "@/lib/whatsapp";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Journey } from "@/lib/journeys";
import type { LocaleAlternate } from "@/lib/i18n-seo";
import { ContentFooter } from "@/components/content-footer";
import { HashLink } from "@/components/hash-link";
import { PlanJourneyClose } from "@/components/plan-journey-close";
import { MobileCtaBar } from "@/components/mobile-cta-bar";
import { SiteHeader } from "@/components/site-header";
import { QuickAsk } from "@/components/quick-ask";
import { JourneyQuoteBand } from "@/components/journey-quote-band";
import { formatPriceLabel } from "@/lib/format-price";
import { JourneyFactCards, JourneyHero, JourneyOverview, JourneySectionNav } from "@/components/journey-landing";
import { JourneyTrustSection } from "@/components/journey-trust-section";
import { JourneyPractical } from "@/components/journey-practical";
import { SignatureGallery, SignatureStories, SignatureRoute, SignatureSeasons, SignatureComfort, SignaturePhoto } from "@/components/signature-journey";
import { JourneyWhy } from "@/components/journey-why";
import { RelatedTravelerStories } from "@/components/related-traveler-stories";
import { journeyStoryContext } from "@/lib/traveler-story-recommendations";
import { Testimonials } from "@/components/testimonials";
import { licensedOperator } from "@/lib/journey-trust";
import { YunnanTravelNotes } from "@/components/yunnan-travel-notes";
import { breadcrumbList } from "@/components/json-ld";

const guestProofImages = ["/assets/customers/客户2.1.webp", "/assets/customers/客户2.3.webp"] as const;

const sixDayPhotoSrc: Record<string, string> = {
  "Day 1": "/assets/blog/dali-travel-guide/dali-ancient-town-rooftops.webp",
  "Day 2": "/assets/blog/dali-travel-guide/erhai-lake-cangshan.webp",
  "Day 3": "/assets/journeys/kunming-dali-shaxi-lijiang-6-days/shaxi-yujin-bridge.webp",
  "Day 4": "/assets/blog/dali-hidden-gems-off-the-beaten-path/shibaoshan-grotto-temple.webp",
  "Day 5": "/assets/destinations/yunnan/blue-moon.webp",
  "Day 6": "/assets/blog/yunnan-travel-from-uk/lijiang-old-town.webp",
};

export function JourneyPage({ journey, alternate }: { journey: Journey; alternate?: LocaleAlternate }) {
  const { frontmatter } = journey;
  const t = useTranslations("journey");
  const tMobile = useTranslations("mobileCta");
  const lang = useLocale() as "en" | "zh";
  const storyContext = journeyStoryContext(journey.slug);
  const isSignature = journey.slug === "southern-yunnan-cultural-photography-tour";
  const isTenDay = journey.slug === "10-day-classic-yunnan-tour";
  const isSixDayYunnanJourney = journey.slug === "kunming-dali-shaxi-lijiang-6-days";
  const isEightDayYunnanJourney = journey.slug === "kunming-dali-lijiang-shangri-la-private-tour";
  const whatsapp = buildWhatsAppUrl();
  const completePrice = frontmatter.fromPrice > 0
    ? t("completePrice", { price: formatPriceLabel(frontmatter.fromPrice, frontmatter.currency), duration: frontmatter.duration.split("/")[0].trim().toLowerCase() })
    : t("tailoredQuote");
  const guidePrice = frontmatter.fromPrice > 0 ? t("guidePrice", { price: formatPriceLabel(frontmatter.fromPrice, frontmatter.currency), basis: frontmatter.priceBasis }) : t("tailoredQuote");
  const overviewItems = frontmatter.overviewItems ?? [
    { label: frontmatter.duration.toUpperCase(), value: frontmatter.route },
    { label: t("overviewJourneyLabel"), value: t("overviewJourneyValue", { type: frontmatter.journeyType }) },
    { label: t("overviewGuidePriceLabel"), value: guidePrice },
  ];
  const heroIncludes = frontmatter.heroIncludes ?? (t.raw("defaultIncludes") as string[]);
  const guestProofSlides = t.raw("guestProofSlides") as { alt: string; caption: string }[];
  const dayPhotoAlts = t.raw("dayPhotos") as Record<string, string>;
  const factAgencyLines = (t.raw("factAgencyLines") as string[]).map((line) => line
    .replace("{agency}", lang === "zh" ? licensedOperator.nameZh : licensedOperator.nameEn.replace(" Co., Ltd.", ""))
    .replace("{permit}", licensedOperator.permitNumber));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip",
        name: frontmatter.heroTitle || frontmatter.title,
        description: frontmatter.metaDescription,
        image: [
          new URL(frontmatter.ogImage?.url || frontmatter.coverImage, "https://hiddenchinatravel.com").href,
        ],
        touristType: frontmatter.travelStyles,
        itinerary: frontmatter.route,
        departureTime: frontmatter.duration,
        provider: { "@type": "Organization", name: "Hidden China Travel", url: "https://hiddenchinatravel.com" },
        ...(frontmatter.fromPrice > 0 ? {
          offers: {
            "@type": "Offer",
            priceCurrency: frontmatter.currency,
            price: frontmatter.fromPrice,
            url: `https://hiddenchinatravel.com/journeys/${journey.slug}`,
            availability: "https://schema.org/InStock",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: frontmatter.fromPrice,
              priceCurrency: frontmatter.currency,
              description: frontmatter.priceExplanation || `From ${formatPriceLabel(frontmatter.fromPrice, frontmatter.currency)} ${frontmatter.priceBasis} for the complete journey`,
            },
          },
        } : {}),
        ...(frontmatter.itinerary.length ? {
          hasPart: frontmatter.itinerary.map((day) => ({
            "@type": "TouristTrip",
            name: `${day.days}: ${day.title}`,
            description: day.description,
          })),
        } : {}),
      },
      breadcrumbList([
        { name: t("breadcrumbHome"), href: "/" },
        { name: t("breadcrumbJourneys"), href: "/yunnan-tour-packages" },
        { name: frontmatter.title, href: `/journeys/${journey.slug}` },
      ]),
    ],
  };

  return <main className={isSixDayYunnanJourney ? "journey-page journey-page-offer" : isSignature ? "journey-page signature-journey" : "journey-page"}>
    <SiteHeader alternate={alternate} cta={{ href: isSixDayYunnanJourney ? whatsapp : "#ask-joy", mailHref: "#ask-joy", label: t("startPlanning"), location: "header_journey_price" }} />
    <JourneyHero
      title={frontmatter.heroTitle || frontmatter.title}
      name={frontmatter.heroTitle ? frontmatter.title : undefined}
      image={isSixDayYunnanJourney ? "/home/hero.webp" : frontmatter.coverImage}
      imageContent={isSignature ? <SignaturePhoto src={frontmatter.coverImage} alt={frontmatter.coverAlt || (lang === "zh" ? "元阳哈尼梯田" : "Yuanyang Hani rice terraces")} zh={lang === "zh"} sizes="100vw" hero /> : undefined}
      imageAlt={frontmatter.coverAlt || "Mountains and countryside along a Yunnan journey"}
      eyebrow={frontmatter.heroEyebrow || t("heroEyebrowDefault")}
      description={frontmatter.heroDescription || frontmatter.excerpt}
      price={frontmatter.fromPrice > 0 ? completePrice : undefined}
      includes={heroIncludes}
      bounds={frontmatter.heroBounds}
      primary={{ href: isSixDayYunnanJourney ? whatsapp : "#ask-joy", label: t("startPlanning") }}
      secondary={{ href: "#itinerary", label: frontmatter.heroSecondaryLabel || t("seeDays") }}
      chat={{ href: isSixDayYunnanJourney ? "#ask-joy" : whatsapp, label: isSixDayYunnanJourney ? t("chatEmail") : t("chatWhatsapp") }}
      note={frontmatter.heroNote || t("heroNoteDefault")}
    />
    {isSixDayYunnanJourney ? <JourneyOverview title={frontmatter.overviewTitle || t("overviewTitleDefault")} description={frontmatter.overviewDescription || t("overviewDescriptionDefault")} items={overviewItems} action={{ href: whatsapp, label: t("startPlanning") }} /> : null}
    {isSixDayYunnanJourney ? <JourneySectionNav links={[
      { href: "#glance", label: t("navGlance") },
      { href: "#why-travel", label: t("navWhy") },
      { href: "#itinerary", label: t("navItinerarySix") },
      { href: "#stories", label: t("testimonialsHeading") },
      { href: "#private-journey", label: t("navDetails") },
      { href: "#questions", label: t("goodToKnow") },
    ]} action={{ href: "#ask-joy", label: t("navAction") }} /> : null}
    {isSignature ? <><JourneyOverview title={frontmatter.overviewTitle || t("overviewTitleDefault")} description={frontmatter.overviewDescription || ""} items={overviewItems} action={{ href: "#ask-joy", label: t("startPlanning") }} /><SignatureGallery zh={lang === "zh"} /><SignatureStories zh={lang === "zh"} /><JourneySectionNav links={[{href:"#photos",label:lang==="zh"?"照片":"Photos"},{href:"#destinations",label:lang==="zh"?"目的地":"Destinations"},{href:"#itinerary",label:t("navItinerarySix")},{href:"#seasons",label:lang==="zh"?"季节":"Seasons"},{href:"#private-journey",label:lang==="zh"?"住宿车辆":"Comfort"}]} action={{href:"#ask-joy",label:t("navAction")}} /></> : null}
    {!isSignature ? <section className="journey-fold-ask" id="quote">
      <div className="shell">
        {isSixDayYunnanJourney ? <div className="journey-guest-proof">
          <p>{t("guestProofKicker")}</p>
          <div className="journey-guest-proof-row">
            {guestProofImages.map((src, index) => <figure key={src}>
              <Image src={encodeURI(src)} alt={guestProofSlides[index].alt} fill sizes="(max-width:700px) 46vw, 420px" unoptimized />
              <figcaption>{guestProofSlides[index].caption}</figcaption>
            </figure>)}
          </div>
          <p className="journey-guest-caption">{t("guestProofCaption")}</p>
        </div> : <div className="journey-quote-ask">
          <h3>{t("quoteHeading")}</h3>
          <p>{isTenDay ? (lang === "zh" ? "告诉我们出行日期、人数和住宿偏好，我们会按需报价。" : "Share your dates, group size and hotel preferences for a tailored quote.") : t("quoteFoldText", { price: completePrice })}</p>
          <QuickAsk layout="embedded" source={`/journeys/${journey.slug}`} sourceTitle={frontmatter.heroTitle || frontmatter.title} intent="trip" />
          <p className="journey-quote-contract site-notice">{t("joyReplies")}</p>
        </div>}
      </div>
    </section> : null}
    {!isSignature && !isTenDay ? <JourneyFactCards id="why-travel" title={t("whyTitle")} cards={[
      { icon: "party", title: t("factPartyTitle"), lines: t.raw("factPartyLines") as string[] },
      { icon: "person", title: t("factJoyTitle"), lines: t.raw("factJoyLines") as string[] },
      { icon: "licence", title: t("factAgencyTitle"), lines: factAgencyLines },
      { icon: "star", title: t("factGuestTitle"), lines: t.raw("factGuestNoStories") as string[] },
    ]} /> : null}
    {!isSignature && !isTenDay ? <JourneyWhy /> : null}
    {isSixDayYunnanJourney || isSignature ? null : <JourneyOverview title={frontmatter.overviewTitle || t("overviewTitleDefault")} description={frontmatter.overviewDescription || t("overviewDescriptionDefault")} items={overviewItems} action={{ href: "#ask-joy", label: t("startPlanning") }} />}
    {!isSignature && (frontmatter.whoFor || frontmatter.whenToGo) ? <section className="journey-fit-season"><div className="shell">{frontmatter.whoFor ? <article><span>{t("whoForLabel")}</span><p>{frontmatter.whoFor}</p></article> : null}{frontmatter.whenToGo ? <article><span>{t("whenToGoLabel")}</span><p>{frontmatter.whenToGo}</p></article> : null}</div></section> : null}

    {isTenDay && <section className="section" aria-labelledby="shaxi-night">
      <div className="shell">
        <div className="journey-editorial-heading">
          <h2 id="shaxi-night">{lang === "zh" ? "为什么在沙溪住一晚？" : "Why spend a night in Shaxi?"}</h2>
          <p>{lang === "zh" ? "傍晚走过玉津桥，沿河散步，回到寺登街找一家小馆吃饭。次日早餐后，再去看看晨光里的古戏台，然后才出发去石宝山。这一晚让你有机会看见同一座小镇的两种模样。" : "Cross Yujin Bridge as the light fades, walk by the river and head back to Sideng Square for dinner. After breakfast, come back to the old theatre in the morning light. The drive to Shibaoshan can wait until you’ve had that second walk."}</p>
        </div>
        <h3>{lang === "zh" ? "路线示意与九晚住宿建议" : "Route and suggested stays · 9 nights"}</h3>
        <ol style={{display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(min(175px,100%),1fr))",gap:"1rem",padding:0,listStyle:"none"}}>
          {(lang === "zh" ? ["昆明 · 1晚","大理 · 2晚","沙溪 · 1晚","丽江 · 2晚","香格里拉 · 3晚"] : ["Kunming · 1 night","Dali · 2 nights","Shaxi · 1 night","Lijiang · 2 nights","Shangri-La · 3 nights"]).map((stop,i) =>
            <li key={stop} style={{borderTop:"2px solid currentColor",paddingTop:"0.7rem"}}>
              <strong>{i+1} · {stop}</strong>
              <p>{(lang === "zh" ? ["市中心酒店","古城附近或洱海边","庭院客栈","纳西风格客栈","藏式风格酒店"] : ["Central hotel","Old town or lakeside","Courtyard inn","Naxi-style guesthouse","Tibetan-style hotel"])[i]}</p>
            </li>)}
        </ol>
      </div>
    </section>}
    {frontmatter.experiences.length ? <section className="journey-experiences section section-sand" id="experiences"><div className="shell"><div className="section-heading"><h2>{t("experiencesHeading")}</h2><p>{isSixDayYunnanJourney ? t("experiencesIntroSixDay") : t("experiencesIntroDefault")}</p></div><div className="journey-experience-grid">{frontmatter.experiences.map((experience, index) => <article key={experience.title}><div>{isSignature ? <SignaturePhoto src={experience.image} alt={experience.imageAlt || experience.title} zh={lang === "zh"} /> : <Image src={experience.image} alt={experience.imageAlt || experience.title} fill sizes="(max-width: 700px) 100vw, 50vw" unoptimized />}</div><span>0{index + 1}</span><h3>{experience.title}</h3><p>{experience.description}</p></article>)}</div></div></section> : null}

    {isSignature ? <SignatureRoute zh={lang === "zh"} /> : null}
    <section className="journey-itinerary section" id="itinerary"><div className="shell journey-section-layout"><header><p>{frontmatter.itineraryKicker || t("itineraryKickerDefault")}</p><h2>{frontmatter.itineraryHeading || (isSixDayYunnanJourney ? t("itineraryHeadingSixDay") : t("itineraryHeadingDefault"))}</h2><span>{frontmatter.itineraryIntro || (isSixDayYunnanJourney ? t("itineraryIntroSixDay") : t("itineraryIntroDefault"))}</span></header><div className="journey-days">{frontmatter.itinerary.map((day, dayIndex) => {
      const isErhaiDay = isSixDayYunnanJourney && dayIndex === 1;
      const dayPhoto = isErhaiDay ? undefined : day.image ? [day.image, day.imageAlt || day.title] as const : isSixDayYunnanJourney && sixDayPhotoSrc[`Day ${dayIndex + 1}`] ? [sixDayPhotoSrc[`Day ${dayIndex + 1}`], dayPhotoAlts[`Day ${dayIndex + 1}`]] as const : undefined;
      const isShaxiStay = isSixDayYunnanJourney && dayIndex === 2;
      const dayCopy = day.description.split(/\n\n+/);
      return <details key={day.days}><summary><span>{day.days}</span>{isSignature ? <span className="signature-day-thumb">{dayPhoto ? <SignaturePhoto src={dayPhoto[0]} alt={dayPhoto[1]} zh={lang === "zh"} sizes="120px" /> : null}</span> : null}<div><h3>{day.title}</h3><p>{day.meta}</p></div><b aria-hidden="true">+</b></summary>{dayCopy.map((paragraph, paragraphIndex) => <p key={`${day.days}-${paragraphIndex}`}>{paragraph}</p>)}{/(?:Jade Dragon Snow Mountain|玉龙雪山)/i.test(day.title) ? <p className="journey-day-notice site-notice">{lang === "zh" ? "这一天包含高海拔游览。索道安排以天气、运营和票务情况为准。" : "This day includes a high-altitude visit. Cable car arrangements depend on weather, operation and ticket availability."}</p> : null}{day.meals ? <p className="journey-day-meals"><strong>{/Overnight|Pace:|住宿|节奏/.test(day.meals) ? t("theDayLabel") : t("mealsLabel")}</strong> {day.meals}</p> : null}{dayPhoto && !isSignature ? <figure className="journey-day-photo"><Image src={dayPhoto[0].startsWith("https://") ? dayPhoto[0] : encodeURI(dayPhoto[0])} alt={dayPhoto[1]} fill sizes="(max-width:700px) 100vw, 640px" unoptimized /><figcaption>{dayPhoto[1]}</figcaption></figure> : null}{isErhaiDay ? <div className="journey-day-pair journey-day-pair-landscape"><figure><Image src="/assets/journeys/kunming-dali-shaxi-lijiang-6-days/zhoucheng-indigo-tie-dye-rinsing.webp" alt={t("erhaiPairAltRinsing")} fill sizes="(max-width: 700px) 45vw, 28vw" unoptimized /></figure><figure><Image src="/assets/journeys/kunming-dali-shaxi-lijiang-6-days/zhoucheng-indigo-dye-vat.webp" alt={t("erhaiPairAltVat")} fill sizes="(max-width: 700px) 45vw, 28vw" unoptimized /></figure></div> : null}{isShaxiStay ? <div className="journey-day-pair"><figure><Image src="/assets/blog/dali-hidden-gems-off-the-beaten-path/shaxi-street-corner.webp" alt={t("shaxiPairAltLane")} fill sizes="(max-width: 700px) 45vw, 28vw" unoptimized /></figure><figure><Image src="/assets/blog/dali-hidden-gems-off-the-beaten-path/shaxi-river-goats.webp" alt={t("shaxiPairAltGoats")} fill sizes="(max-width: 700px) 45vw, 20vw" unoptimized /></figure></div> : null}</details>;
    })}</div></div></section>

    {isSignature ? <><SignatureSeasons zh={lang === "zh"} /><SignatureComfort zh={lang === "zh"} /><section className="section section-sand"><div className="shell"><div className="journey-editorial-heading"><h2>{lang === "zh" ? "定制你的旅行" : "Make this journey your own"}</h2></div><div className="grid gap-6 md:grid-cols-2">{frontmatter.bookingNotes?.map(note=><article key={note.title} className="bg-white p-6"><h3 className="text-2xl mb-2">{note.title}</h3><p>{note.detail}</p><HashLink className="underline" href="#ask-joy">{lang==="zh"?"咨询此选项":"Ask about this option"}</HashLink></article>)}</div></div></section></> : null}
    <Testimonials />
    {storyContext && <RelatedTravelerStories locale={lang} context={storyContext} limit={1} similarRoute />}

    <section className="journey-price-module" id="pricing">
      {frontmatter.tiers.length ? <section className="journey-pricing section section-sand"><div className="shell"><div className="journey-editorial-heading"><span>{t("priceKicker")}</span><h2>{frontmatter.pricingHeading || t("pricingHeadingDefault")}</h2><p>{frontmatter.pricingIntro || t("pricingIntroDefault")}</p></div>
      <div className="journey-price-convert">
        <div>
          <div className="journey-price-grid">{frontmatter.tiers.map((tier) => <article key={tier.name} className={tier.featured ? "featured" : ""}>{tier.featured ? <span className="price-choice">{t("recommended")}</span> : null}<h3>{tier.name}</h3><div className="journey-tier-price">{t("tierFrom")} <b>{formatPriceLabel(tier.price, frontmatter.currency)}</b> <span>{t("perPerson")}</span></div><p>{tier.description}</p><small>{t("idealFor")}</small><strong>{tier.idealFor}</strong><HashLink className="journey-tier-quote" href="#ask-joy-price">{t("quoteThisStyle")}</HashLink></article>)}</div>
          <p className="journey-price-shared">{(t.raw("sharedTierPoints") as string[]).join(" · ")}.</p>
          <p className="journey-price-note site-notice">{frontmatter.priceExplanation || t("priceNoteDefault")}</p>
        </div>
        <div className="journey-quote-ask"><h3>{t("tierQuoteHeading")}</h3><p>{t("tierQuoteText", { price: completePrice })}</p><QuickAsk layout="embedded" id="ask-joy-price" source={`/journeys/${journey.slug}`} sourceTitle={frontmatter.heroTitle || frontmatter.title} intent="trip" /><p className="journey-quote-contract site-notice">{t("joyReplies")}</p></div>
      </div></div></section> : <JourneyQuoteBand id={isSixDayYunnanJourney || isSignature ? "ask-joy" : "ask-joy-price"} source={`/journeys/${journey.slug}`} sourceTitle={frontmatter.heroTitle || frontmatter.title} whatsapp={whatsapp} />}

      <section className="journey-inclusions section journey-inclusions-compact" id="details">
        {isSignature && frontmatter.priceExplanation ? <div className="shell"><p className="journey-price-note site-notice">{frontmatter.priceExplanation}</p></div> : null}
        <div className="shell journey-inclusion-grid">
          <div>
            <span className="journey-detail-label">{isTenDay ? (lang === "zh" ? "按需定制" : "TAILORED QUOTE") : t("includedLabel")}</span>
            <h2>{isTenDay ? (lang === "zh" ? "可按需报价的服务" : "Services we can quote") : t("includedHeading")}</h2>
            <ul>
              {frontmatter.inclusions.map((item) => <li key={item}><span className="inclusion-mark" aria-hidden="true">✓</span><p>{item}</p></li>)}
            </ul>
          </div>
          <div>
            <span className="journey-detail-label">{t("notIncludedLabel")}</span>
            <h2>{t("notIncludedHeading")}</h2>
            <ul>
              {frontmatter.exclusions.map((item) => <li key={item}><span className="inclusion-mark inclusion-mark-out" aria-hidden="true">–</span><p>{item}</p></li>)}
            </ul>
          </div>
        </div>
      </section>

      {!isSignature ? <JourneyTrustSection
        showCredentials={false}
        showMuslimFriendly={false}
        kicker={isSixDayYunnanJourney ? "" : undefined}
        heading={isTenDay ? (lang === "zh" ? "车辆和住宿参考，英文导游按需安排" : "Vehicle and hotel examples, with English guiding on request") : isSixDayYunnanJourney ? t("trustHeadingSixDay") : undefined}
        description={isSixDayYunnanJourney ? t("trustDescriptionSixDay") : undefined}
        guideTitle={isSixDayYunnanJourney ? t("trustGuideTitleSixDay") : undefined}
        guideCopy={isSixDayYunnanJourney ? t("trustGuideCopySixDay") : undefined}
        vehicleTitle={isSixDayYunnanJourney ? t("trustVehicleTitleSixDay") : undefined}
        vehicleCopy={isSixDayYunnanJourney ? t("trustVehicleCopySixDay") : undefined}
        hotelTitle={isSixDayYunnanJourney ? t("trustHotelTitleSixDay") : undefined}
        hotelCopy={isSixDayYunnanJourney ? t("trustHotelCopySixDay") : undefined}
        hotelCities={isSixDayYunnanJourney ? ["dali", "lijiang"] : (isEightDayYunnanJourney || isTenDay) ? ["kunming", "dali", "lijiang", "shangri-la"] : undefined}
      /> : null}

    </section>

    <JourneyPractical
      title={frontmatter.goodToKnow?.length ? t("goodToKnow") : undefined}
      groups={frontmatter.goodToKnow?.map((group, index) => ({
        id: group.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `group-${index}`,
        label: group.label,
        items: group.items.map((item) => ({ title: item.question, detail: item.answer })),
      }))}
      notes={isSignature || frontmatter.goodToKnow?.length ? undefined : frontmatter.bookingNotes?.map((note) => ({ title: note.title, detail: note.detail }))}
      faqs={frontmatter.goodToKnow?.length ? undefined : frontmatter.faqs.map((faq) => ({ title: faq.question, detail: faq.answer }))}
    />
    {frontmatter.bookingNotes?.length ? null : <YunnanTravelNotes />}

    {isSixDayYunnanJourney && <p className="shell preview-centered"><Link href="/journeys/10-day-classic-yunnan-tour">{lang === "zh" ? "查看10天经典云南私人游 · 沙溪一晚，香格里拉三晚 →" : "Explore 10 days in Yunnan with a night in Shaxi and three in Shangri-La →"}</Link></p>}
    {isTenDay && <p className="shell preview-centered"><Link href="/yunnan-tour-packages">{lang === "zh" ? "比较6天、8天和10天行程" : "Compare 6, 8 and 10 days in Yunnan"}</Link></p>}
    {isSixDayYunnanJourney ? <PlanJourneyClose id="ask-joy-final" source={`/journeys/${journey.slug}`} sourceTitle={frontmatter.heroTitle || frontmatter.title} whatsapp={whatsapp} routeHref="/private-yunnan-tours" showForm={false} /> : <section className="journey-final-cta"><div><p>{t("finalKicker")}</p><h2>{t("finalHeading")}</h2><span>{t("finalText")}</span><HashLink href="#ask-joy" className="button button-light">{t("startPlanning")}</HashLink><Link href={whatsapp} className="journey-final-alt">{t("chatWhatsapp")}</Link><Link href="/private-yunnan-tours" className="journey-final-alt" data-cta-location="journey_custom_alternative">{t("customRouteLink")}</Link></div></section>}
    <MobileCtaBar
      whatsappHref={whatsapp}
      formHref={isSixDayYunnanJourney ? "#ask-joy-final" : "#ask-joy"}
      whatsappLabel={tMobile("whatsappLabel")}
      formLabel={tMobile("formLabel")}
      statusLabel={tMobile("statusLabel")}
    />
    <ContentFooter reviewsInPage />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
  </main>;
}
