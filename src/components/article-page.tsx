import { Fragment } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ContentItem } from "@/lib/content";
import { getRelatedArticles, isTransportArticle } from "@/lib/content";
import { getDestinationGuideNavigation } from "@/lib/destination-guide-navigation";
import { experiences } from "@/lib/experiences";
import { recommendExperiences } from "@/lib/experience-recommendations";
import type { LocaleAlternate } from "@/lib/i18n-seo";
import type { AppLocale } from "@/lib/i18n-seo";
import { TravelerStoryInline } from "@/components/related-traveler-stories";
import { articleStoryContext } from "@/lib/traveler-story-recommendations";
import { ArticleDiscoveryFlow } from "@/components/article-discovery-flow";
import { ArticleGuideAside } from "@/components/article-guide-aside";
import { ContentFooter } from "@/components/content-footer";
import { MarkdownContent } from "@/components/markdown-content";
import { MobileCtaBar } from "@/components/mobile-cta-bar";
import { SiteHeader } from "@/components/site-header";
import { TopicNavigation } from "@/components/topic-navigation";
import { buildWhatsAppMessageUrl, buildWhatsAppUrl } from "@/lib/whatsapp";
import { breadcrumbList } from "@/components/json-ld";

function formatDate(value: string, locale: AppLocale) {
  return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export async function ArticlePage({ item, alternate, lang }: { item: ContentItem; alternate?: LocaleAlternate; lang: AppLocale }) {
  const { frontmatter } = item;
  const compactConversion = item.slug === "dali-itinerary";
  const heroImage = frontmatter.heroImage || frontmatter.coverImage;
  const heroAlt = frontmatter.heroAlt || frontmatter.coverAlt || frontmatter.title;
  const t = await getTranslations({ locale: lang, namespace: "article" });
  const tMobile = await getTranslations({ locale: lang, namespace: "mobileCta" });
  const whatsapp = buildWhatsAppUrl(undefined, lang === "zh" ? "zh" : "en");
  const transferBannerMarker = "<!-- transfer-quote-banner -->";
  const transferParts = item.slug === "tiger-leaping-gorge-to-shangri-la" ? item.body.split(transferBannerMarker) : [];
  const hasTransferBanner = transferParts.length === 2;
  const transferMessage = lang === "zh"
    ? "您好，我想咨询虎跳峡到香格里拉的私人接送。\n\n出行日期：\n上车地点 / 酒店：\n下车酒店：\n同行人数：\n行李箱数量：\n是否需要游览上虎跳："
    : "Hi Hidden China Travel team, I’d like a private transfer from Tiger Leaping Gorge to Shangri-La.\n\nTravel date:\nPickup point / hotel:\nDrop-off hotel:\nNumber of travelers:\nNumber of suitcases:\nWould you like to visit Upper Tiger Leaping Gorge?";
  const related = getRelatedArticles(item, 6, lang);
  const isTransport = isTransportArticle(item);
  const relatedExperiences = recommendExperiences(item, experiences, isTransport);
  const asideExperience = !isTransport && frontmatter.primaryService !== "private_tours" && frontmatter.primaryService !== "private_driver" ? relatedExperiences[0] : undefined;
  const localizedArticlePath = `${lang === "zh" ? "/zh" : ""}/${item.slug}`;
  const destination = getDestinationGuideNavigation(item.slug, lang);
  const breadcrumbs = [
    { name: t("breadcrumbHome"), href: "/" },
    ...(destination?.breadcrumbs ?? [{ name: t("breadcrumbGuides"), href: "/china-travel-essentials" }]),
    { name: frontmatter.title, href: `/${item.slug}` },
  ];
  const articleJsonLd = {
    "@type": "Article",
    headline: frontmatter.title,
    description: frontmatter.excerpt,
    image: heroImage ? `https://hiddenchinatravel.com${heroImage}` : undefined,
    datePublished: frontmatter.date,
    dateModified: frontmatter.dateModified || frontmatter.date,
    author: { "@type": "Person", name: frontmatter.author?.name || "Joy Liu" },
    publisher: { "@type": "Organization", name: "Hidden China Travel", logo: { "@type": "ImageObject", url: "https://hiddenchinatravel.com/brand/logo.webp" } },
    mainEntityOfPage: `https://hiddenchinatravel.com${localizedArticlePath}`,
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      articleJsonLd,
      breadcrumbList(breadcrumbs.map(({ name, href }) => ({
        name,
        href: lang === "zh" ? `/zh${href === "/" ? "" : href}` : href,
      }))),
      ...(frontmatter.faqs?.length ? [{
        "@type": "FAQPage",
        mainEntity: frontmatter.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      }] : []),
    ],
  };

  return <main>
    <SiteHeader alternate={alternate} />
    <TopicNavigation active={destination ? `/${item.slug}` : frontmatter.section} lang={lang} destination={destination} />
    <article>
      <header className={heroImage ? "article-hero has-image" : "article-hero"}>
        {heroImage && <Image src={heroImage} alt={heroAlt} fill priority unoptimized sizes="100vw" />}
        <div className="article-hero-shade" />
        <nav className="breadcrumbs article-breadcrumbs shell" aria-label={lang === "zh" ? "面包屑导航" : "Breadcrumb"}>
          {breadcrumbs.slice(0, -1).map(({ name, href }) => (
            <Fragment key={href}><Link href={href}>{name}</Link><span aria-hidden="true">›</span></Fragment>
          ))}
          <span aria-current="page">{frontmatter.title}</span>
        </nav>
        <div className="article-hero-copy shell">
          <h1>{frontmatter.title}</h1>
          <div className="article-byline"><span>{t("by", { name: frontmatter.author?.name || "Joy Liu" })}</span>{(frontmatter.dateModified || frontmatter.date) && <span>{t("updated", { date: formatDate((frontmatter.dateModified || frontmatter.date)!, lang) })}</span>}</div>
        </div>
      </header>
      {frontmatter.excerpt && <div className="article-intro shell"><p>{frontmatter.excerpt}</p></div>}
      <div className="article-layout shell">
        <div className="article-body">
          {hasTransferBanner ? <>
            <MarkdownContent>{transferParts[0]}</MarkdownContent>
            <section className="journey-final-cta journey-final-cta-ask">
              <div>
                <h2>{lang === "zh" ? "需要从虎跳峡前往香格里拉的接送？" : "Need a transfer from Tiger Leaping Gorge to Shangri-La?"}</h2>
                <span>{lang === "zh" ? "告诉我们出行日期、上车地点、人数和行李情况，我们会向当地司机确认车辆并提供报价。" : "Share your travel date, pickup point, group size and luggage. We’ll check availability with a local driver and provide a per-vehicle quote."}</span>
                <a className="button button-light" href={buildWhatsAppMessageUrl(transferMessage)} target="_blank" rel="noopener noreferrer" data-cta-location="article_gorge_transfer_compare">{lang === "zh" ? "通过 WhatsApp 获取接送报价" : "Get a Transfer Quote on WhatsApp"}</a>
              </div>
            </section>
            <MarkdownContent>{transferParts[1]}</MarkdownContent>
          </> : <MarkdownContent>{item.body}</MarkdownContent>}
          <TravelerStoryInline locale={lang} context={articleStoryContext(item.slug)} />
        </div>
        <ArticleGuideAside section={frontmatter.section} isTransport={isTransport} lang={lang} experience={asideExperience} editorialOnly={compactConversion} destination={destination && {
          name: destination.name,
          links: destination.links.filter(({ href }) => href !== `/${item.slug}`),
        }} />
      </div>
    </article>
    {frontmatter.faqs?.length ? <section className="article-faq"><div className="narrow"><p className="article-section">{t("faqKicker")}</p><h2>{t("faqHeading")}</h2>{frontmatter.faqs.map((faq) => <details key={faq.question}><summary>{faq.question}<span>+</span></summary><MarkdownContent compact>{faq.answer}</MarkdownContent></details>)}</div></section> : null}
    <ArticleDiscoveryFlow related={related} relatedExperiences={relatedExperiences} isTransport={isTransport} sourceTitle={frontmatter.title} sourcePath={`/${item.slug}`} lang={lang} compact={compactConversion} />
    <MobileCtaBar
      whatsappHref={whatsapp}
      formHref="#ask-joy"
      whatsappLabel={tMobile("whatsappLabel")}
      formLabel={tMobile("formLabel")}
      statusLabel={tMobile("statusLabel")}
    />
    <ContentFooter reviewsInPage />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
  </main>;
}
