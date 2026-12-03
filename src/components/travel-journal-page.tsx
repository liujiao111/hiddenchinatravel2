import { buildWhatsAppUrl } from "@/lib/whatsapp";
import Image from "next/image";
import { useLocale } from "next-intl";
import { LocaleLink as Link } from "@/components/locale-link";
import { ContentFooter } from "@/components/content-footer";
import { EnquireLink } from "@/components/enquire-link";
import { JsonLd, breadcrumbList } from "@/components/json-ld";
import { SiteHeader } from "@/components/site-header";
import { localeUrl, type AppLocale } from "@/lib/i18n-seo";
import { siteConfig } from "@/lib/site-config";
import type { TravelJournal } from "@/lib/travel-journals";
import styles from "@/app/[lang]/traveler-stories/journal.module.css";

export function TravelJournalPage({ journal }: { journal: TravelJournal }) {
  const locale = useLocale() as AppLocale;
  const zh = locale === "zh";
  const path = `/traveler-stories/${journal.slug}`;
  const url = localeUrl(locale, path);
  const whatsapp = buildWhatsAppUrl();
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbList([
        { name: zh ? "首页" : "Home", href: localeUrl(locale, "/") },
        { name: zh ? "游客故事" : "Traveler stories", href: localeUrl(locale, "/traveler-stories") },
        { name: journal.title, href: url },
      ]),
      {
        "@type": "Article",
        headline: journal.title,
        description: journal.description,
        ...(journal.evidenceSummary ? { abstract: journal.evidenceSummary } : {}),
        ...(journal.datePublished ? { datePublished: journal.datePublished } : {}),
        inLanguage: zh ? "zh-Hans" : "en",
        image: `${siteConfig.url}${journal.heroImage}`,
        articleSection: journal.category,
        author: journal.author ? { "@type": "Person", name: journal.author, url: localeUrl(locale, "/about-us") } : { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
        publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
        mainEntityOfPage: url,
        about: journal.theme,
      },
    ],
  };

  return <>
    <SiteHeader alternate={{ en: path, zh: path }} />
    <main className={`${styles.page} journal-page`}>
      <header className="article-hero has-image">
        <Image src={journal.heroBackdrop?.src ?? journal.heroImage} alt={journal.heroBackdrop?.alt ?? journal.heroAlt} fill priority unoptimized sizes="100vw" />
        <div className="article-hero-shade" />
        <nav className="breadcrumbs article-breadcrumbs shell" aria-label="Breadcrumb">
          <Link href="/">{zh ? "首页" : "Home"}</Link><span aria-hidden="true">›</span>
          <Link href="/traveler-stories">{zh ? "游客故事" : "Traveler stories"}</Link><span aria-hidden="true">›</span>
          <span>{journal.title}</span>
        </nav>
        <div className="article-hero-copy shell">
          <h1>{journal.title}</h1>
          <div className="article-byline"><span>{zh ? "作者：" : "By "}{journal.author ?? "Hidden China Travel"}</span><span>{journal.traveler}, {journal.country}</span>{journal.datePublished && <time dateTime={journal.datePublished}>{zh ? "发布于 " : "Published "}{journal.datePublished}</time>}</div>
        </div>
      </header>
      {journal.heroBackdrop ? <p className={styles.backdropCaption}>{journal.heroBackdrop.caption}</p> : null}
      <div className="article-intro shell"><p>{journal.subtitle}</p></div>
      {journal.documentaryHero && journal.heroBackdrop ? (
        <figure className={styles.documentaryPhoto}>
          <Image src={journal.heroImage} alt={journal.heroAlt} width={1600} height={1200} sizes="(max-width: 800px) calc(100vw - 48px), 760px" />
          <figcaption>{journal.heroAlt}</figcaption>
        </figure>
      ) : null}
      <p className={styles.meta}>
        <span>{journal.traveler}, {journal.country}</span>
        <span>{journal.travelStyle}</span>
        <span>{journal.theme}</span>
        <span>{zh ? `约 ${journal.readingTime}读完` : `${journal.readingTime} read`}</span>
      </p>
      <p className={styles.route}><span>{zh ? "Hidden China 设计的云南之旅" : "Yunnan journey designed by Hidden China"}</span>{journal.route}</p>

      <article id="journal-article" className="markdown-content">
        {journal.evidenceSummary && (
          <section className={`${styles.article} ${styles.section}`} aria-labelledby="story-evidence-summary-title">
            <h2 id="story-evidence-summary-title">{zh ? "实际提供的旅行服务" : "What we helped arrange"}</h2>
            <p>{journal.evidenceSummary}</p>
            {!!journal.serviceLinks?.length && <p>{zh ? "了解相关服务：" : "Explore related services: "}{journal.serviceLinks.map((service, index) => <span key={service.href}>{index > 0 ? " · " : ""}<Link href={service.href}>{service.label}</Link></span>)}</p>}
          </section>
        )}
        {journal.sections.map((section) => (
          <section className={`${styles.article} ${styles.section}`} id={section.id} aria-labelledby={`${section.id}-title`} key={section.id}>
            <h2 id={`${section.id}-title`}>{section.title}</h2>
            {section.image ? (
              <figure className={styles.figure}>
                <Image src={section.image.src} alt={section.image.alt} fill sizes="(max-width: 800px) 100vw, 760px" style={{ objectPosition: section.image.position ?? "center 50%" }} />
              </figure>
            ) : null}
            {section.blocks.map((block) => {
              if (block.type === "photo") return (
                <figure className={styles.landscapePhoto} key={block.src}>
                  <Image src={block.src} alt={block.alt} width={block.width} height={block.height} sizes="(max-width: 800px) calc(100vw - 48px), 760px" />
                  <figcaption>{block.caption}</figcaption>
                </figure>
              );
              if (block.type === "evidence") return (
                <figure className={styles.evidence} key={block.src}>
                  <a href={block.src} target="_blank" rel="noopener noreferrer" aria-label={zh ? "查看完整聊天截图（新窗口）" : "Open full conversation screenshot (new tab)"}>
                    <Image src={block.src} alt={block.alt} width={640} height={1000} sizes="(max-width: 700px) 90vw, 420px" />
                  </a>
                  <figcaption>{block.caption} · {zh ? "点击放大" : "Tap to enlarge"}</figcaption>
                </figure>
              );
              if (block.type === "review") return (
                <div className={styles.review} key={block.title}>
                  <h3>{block.title}</h3>
                  <p>{block.paragraphs[0]}</p>
                  <details>
                    <summary>{zh ? "阅读完整评价及原始截图" : "Read the full review and original message"}</summary>
                    {block.paragraphs.slice(1).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                    <figure className={styles.evidence}>
                      <a href={block.screenshot} target="_blank" rel="noopener noreferrer">
                        <Image src={block.screenshot} alt={block.title} width={640} height={1000} sizes="(max-width: 700px) 90vw, 420px" />
                      </a>
                      <figcaption>{block.caption}</figcaption>
                    </figure>
                  </details>
                  {journal.reviewByline && <p className={styles.reviewByline}>— {journal.reviewByline}</p>}
                </div>
              );
              if (block.type === "paragraph") return <p key={block.text}>{block.text}</p>;
              if (block.type === "emphasis") return <p className={styles.emphasis} key={block.text}>{block.text}</p>;
              if (block.type === "list") {
                return <ul key={block.items.join("|")}>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
              }
              return (
                <blockquote className="site-notice site-notice-quote" key={block.text}>
                  {block.text.split("\n").map((line) => <p key={line}>{line}</p>)}
                </blockquote>
              );
            })}
          </section>
        ))}
      </article>

      <section className={styles.related} aria-labelledby="related-title">
        <h2 id="related-title">{zh ? "相关目的地" : "Related journeys"}</h2>
        <div className={styles.places}>
          {journal.related.map((place) => (
            <Link className={styles.place} href={place.href} key={place.title}>
              <figure className={styles.placeFigure}>
                <Image src={place.image} alt={place.alt} fill sizes="(max-width: 700px) 100vw, 25vw" style={{ objectPosition: place.position ?? "center 55%" }} />
              </figure>
              <b>{place.title}</b>
              <small>{place.note}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.cta} aria-labelledby="journal-cta-title">
        <Image src="/assets/blog/dali-hidden-gems-off-the-beaten-path/shaxi-river-goats.webp" alt={zh ? "云南沙溪河边小路上的牧羊人与羊群" : "A herder and goats on the river path in Shaxi, Yunnan"} fill sizes="100vw" />
        <div className={styles.ctaShade} />
        <div className={styles.ctaCopy}>
          <h2 id="journal-cta-title">{zh ? "从你喜欢怎样旅行开始。" : "Begin with how you like to travel."}</h2>
          <p>{zh ? "告诉我们的旅行顾问 你已经看过怎样的中国，以及接下来想用什么节奏走。路线会从这里开始设计。" : "Tell our travel team the China you have already seen, and the pace you want. The route is designed from there."}</p>
          <div className={styles.actions}>
            <EnquireLink className="button button-light" data-cta-location="journal_plan" interest="Private Travel">{zh ? "开始规划我的行程" : "Start Planning My Journey"}</EnquireLink>
            <a className={styles.ghost} href={whatsapp}>{zh ? "通过 WhatsApp 联系" : "WhatsApp Us"}</a>
          </div>
        </div>
      </section>
    </main>
    <ContentFooter />
    <JsonLd data={graph} />
  </>;
}
