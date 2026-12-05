import Image from "next/image";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { ContentFooter } from "@/components/content-footer";
import { EnquireLink } from "@/components/enquire-link";
import { JsonLd, breadcrumbList } from "@/components/json-ld";
import { JourneyFactCards, type FactCard, type FactIconName } from "@/components/journey-landing";
import { LocaleLink as Link } from "@/components/locale-link";
import { SiteHeader } from "@/components/site-header";
import { localeUrl } from "@/lib/i18n-seo";
import { siteConfig } from "@/lib/site-config";
import { saraStory, type SaraLocale, type SaraStoryBlock } from "@/lib/sara-traveler-story";
import styles from "@/app/[lang]/traveler-stories/sara-story.module.css";

const labels = {
  en: {
    home: "Home",
    stories: "Traveler stories",
    category: "Family travel",
    by: "By Joy Liu · A Spanish family",
    overview: "The journey at a glance",
    route: "The route",
    gallery: "Photographs from a Spanish family's journey",
    related: "Continue exploring Yunnan",
    whatsapp: "WhatsApp Joy",
  },
  zh: {
    home: "首页",
    stories: "旅行故事",
    category: "家庭旅行",
    by: "Joy Liu · 西班牙家庭",
    overview: "旅程一览",
    route: "路线",
    gallery: "一个西班牙家庭的旅程照片",
    related: "继续探索云南",
    whatsapp: "通过 WhatsApp 联系 Joy",
  },
} as const;

function renderBlock(block: SaraStoryBlock) {
  if (block.type === "quote") return <blockquote key={block.text}>{block.text.split("\n").map((line) => <p key={line}>{line}</p>)}</blockquote>;
  if (block.type === "emphasis") return <p className={styles.emphasis} key={block.text}>{block.text}</p>;
  return <p key={block.text}>{block.text}</p>;
}

export function SaraTravelerStoryPage({ locale }: { locale: SaraLocale }) {
  const copy = saraStory[locale];
  const t = labels[locale];
  const path = "/traveler-stories/dali-shaxi-lijiang-family-private-driver";
  const url = localeUrl(locale, path);
  const overviewIcons: FactIconName[] = ["party", "calendar", "route", "note"];
  const overviewCards: FactCard[] = copy.overview.map((item, index) => ({ title: item.label, lines: [item.value], icon: overviewIcons[index] }));
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbList([
        { name: t.home, href: localeUrl(locale, "/") },
        { name: t.stories, href: localeUrl(locale, "/traveler-stories") },
        { name: copy.title, href: url },
      ]),
      {
        "@type": "Article",
        headline: copy.title,
        description: copy.description,
        image: `${siteConfig.url}/assets/traveler-stories/sara-dali-lijiang/hero-family-valley.webp`,
        articleSection: t.category,
        author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
        publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
        mainEntityOfPage: url,
        about: ["Yunnan private driver", "Yunnan family travel", "Dali to Lijiang via Shaxi"],
      },
    ],
  };

  return <>
    <SiteHeader alternate={{ en: path, zh: path }} />
    <main className={styles.page}>
      <header className={`${styles.hero} article-hero has-image`}>
        <Image src="/assets/traveler-stories/sara-dali-lijiang/hero-family-valley.webp" alt="A family looking across a Yunnan mountain valley, photographed from behind" fill priority unoptimized sizes="100vw" />
        <div className="article-hero-shade" />
        <nav className="breadcrumbs article-breadcrumbs shell" aria-label="Breadcrumb">
          <Link href="/">{t.home}</Link><span>›</span>
          <Link href="/traveler-stories">{t.stories}</Link><span>›</span>
          <span>{copy.title}</span>
        </nav>
        <div className="article-hero-copy shell">
          <div>
            <h1>{copy.title}</h1>
            <p className={styles.heroSubtitle}>{copy.subtitle}</p>
          </div>
          <div className="article-byline"><span>{t.by}</span><span>{locale === "zh" ? "2026 年 12 月 1–4 日" : "December 1–4, 2026"}</span></div>
        </div>
      </header>

      <section className={styles.intro} aria-labelledby="story-intro-title">
        <div className={styles.introCopy}>
          <p className={styles.eyebrow}>{copy.theme}</p>
          <h2 id="story-intro-title">{locale === "zh" ? "不是把云南走完，而是让一家人有时间去发现它。" : "The point was not to get through Yunnan. It was to give a family time to notice it."}</h2>
          <p>{copy.description}</p>
        </div>
        <div className={styles.routeCard}>
          <span>{t.route}</span>
          <strong>{copy.route}</strong>
        </div>
      </section>

      <JourneyFactCards id="glance" className="journey-overview" title={t.overview} cards={overviewCards} />

      <article className={styles.article}>
        {copy.sections.map((section, index) => (
          <section className={`${styles.storySection} ${index % 2 === 1 ? styles.sectionAlt : ""}`} id={section.id} key={section.id}>
            <div className={styles.storyCopy}>
              <p className={styles.sectionNumber}>0{index + 1}</p>
              <h2>{section.title}</h2>
              {section.blocks.map(renderBlock)}
            </div>
            {section.image ? <figure className={`${styles.sectionImage} ${section.image.fit === "contain" ? styles.sectionImageContain : ""}`}><Image src={section.image.src} alt={section.image.alt} fill unoptimized sizes="(max-width: 820px) 100vw, 52vw" style={{ objectPosition: section.image.position ?? "center" }} /><figcaption><b>{section.image.caption}</b>{section.image.note ? <span>{section.image.note}</span> : null}</figcaption></figure> : null}
          </section>
        ))}
      </article>

      <section className={styles.gallerySection} aria-labelledby="gallery-title">
        <div className="shell">
          <p className={styles.eyebrow}>{t.gallery}</p>
          <h2 id="gallery-title">{locale === "zh" ? "一个西班牙家庭的云南旅程照片" : "Customer photographs from a Spanish family's Yunnan journey"}</h2>
          <div className={styles.gallery}>{copy.gallery.map((item) => <figure key={item.src}><div className={styles.galleryImage}><Image src={item.src} alt={item.alt} fill unoptimized sizes="(max-width: 680px) 100vw, 33vw" style={{ objectPosition: item.position ?? "center" }} /></div><figcaption><b>{item.caption}</b>{item.note ? <span>{item.note}</span> : null}</figcaption></figure>)}</div>
        </div>
      </section>

      <section className={styles.relatedSection} aria-labelledby="related-title">
        <div className="shell"><p className={styles.eyebrow}>{t.related}</p><h2 id="related-title">{locale === "zh" ? "从这段旅程继续向外走" : "Let this journey lead to the next one"}</h2><div className={styles.relatedGrid}>{copy.related.map((item) => <Link href={item.href} key={item.href}><strong>{item.title}</strong><span>{item.note}</span></Link>)}</div></div>
      </section>

      <section className={styles.cta} aria-labelledby="sara-cta-title">
        <div className={styles.ctaInner}>
          <p className={styles.eyebrow}>{locale === "zh" ? "计划一次云南旅行？" : "PLANNING A TRIP TO YUNNAN?"}</p>
          <h2 id="sara-cta-title">{copy.ctaTitle}</h2>
          <p>{copy.ctaText}</p>
          <div className={styles.actions}>
            <EnquireLink className="button button-light" interest="Private Travel">{copy.ctaLabel}</EnquireLink>
            <a className={styles.ghost} href={buildWhatsAppUrl(undefined, locale)}>{t.whatsapp}</a>
          </div>
        </div>
      </section>
    </main>
    <ContentFooter />
    <JsonLd data={graph} />
  </>;
}
