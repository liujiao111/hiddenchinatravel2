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
import { buildWhatsAppUrl } from "@/lib/whatsapp";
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
        <div className="article-body"><MarkdownContent>{item.body}</MarkdownContent><TravelerStoryInline locale={lang} context={articleStoryContext(item.slug)} /></div>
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
