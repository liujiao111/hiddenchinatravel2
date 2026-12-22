import Image from "next/image";
import { LocaleLink as Link } from "@/components/locale-link";
import { saraStory } from "@/lib/sara-traveler-story";
import { guestReviews } from "@/lib/guest-reviews";
import type { TravelJournal } from "@/lib/travel-journals";
import { selectTravelerStories, type StoryContext } from "@/lib/traveler-story-recommendations";

type Locale = "en" | "zh";
type Focus = "driver" | "planning";

export function TravelerStoryCard({ journal, locale, focus }: { journal: TravelJournal; locale: Locale; focus?: Focus }) {
  const zh = locale === "zh";
  const review = focus ? guestReviews.find(item => item.storySlug === journal.slug && item.storyFocus === focus) : undefined;
  const anchor = review?.storyAnchor;
  const sectionId = anchor && journal.sections.some(s => s.id === anchor) ? "#" + anchor : "";
  const quote = review ? (zh ? review.translation : review.quote) : undefined;
  return (
    <Link className="traveler-story-card" href={`/traveler-stories/${journal.slug}${sectionId}`}>
      <figure className="traveler-story-media">
        <Image src={journal.heroImage} alt={journal.heroAlt} fill sizes="(max-width: 700px) 90vw, 560px" style={{ objectFit: journal.documentaryHero ? "contain" : "cover" }} />
      </figure>
      <div className="traveler-story-copy">
        <p className="kicker">{journal.traveler} · {journal.country} · {journal.theme}</p>
        <h3>{journal.title}</h3>
        {quote ? <><p>“{quote}”</p><small>{journal.traveler} · {review?.source}{review?.receivedBeforeDeparture ? (zh ? " · 返程送机前收到的反馈" : " · Feedback before final airport transfer") : ""}</small></> : <p>{journal.subtitle}</p>}
        <span className="traveler-story-action">{zh ? "阅读完整旅行故事 →" : "Read their full story →"}</span>
      </div>
    </Link>
  );
}

export function SaraTravelerStoryCard({ locale }: { locale: Locale }) {
  return (
    <Link className="traveler-story-card" href="/traveler-stories/dali-shaxi-lijiang-family-private-driver">
      <figure className="traveler-story-media">
        <Image src="/assets/traveler-stories/sara-dali-lijiang/hero-family-valley.webp" alt={locale === "zh" ? "一个西班牙家庭从山景处望向云南山谷" : "A Spanish family looking across a Yunnan mountain valley"} fill sizes="(max-width: 700px) 90vw, 560px" />
      </figure>
      <div className="traveler-story-copy">
        <p className="kicker">{saraStory[locale].traveler} · {locale === "zh" ? "云南家庭旅行" : "Yunnan family travel"}</p>
        <h3>{saraStory[locale].title}</h3>
        <p>{saraStory[locale].subtitle}</p>
        <span className="traveler-story-action">{locale === "zh" ? "阅读完整旅行故事 →" : "Read their full story →"}</span>
      </div>
    </Link>
  );
}

export function RelatedTravelerStories({ locale, context, focus, limit = 2, compact = false, similarRoute = false, showArchive = true }: { locale: Locale; context: StoryContext; focus?: Focus; limit?: number | "all"; compact?: boolean; similarRoute?: boolean; showArchive?: boolean }) {
  const storyLimit = limit === "all" ? Number.POSITIVE_INFINITY : limit;
  // Sara's dedicated story is outside the journal collection.
  const includeSara = context.featured || context.country === "spain" || context.services?.includes("private-driver") ||
    (!context.country && !context.services?.length && !context.styles?.length &&
      context.destinations?.some(place => ["yunnan", "dali", "shaxi", "lijiang"].includes(place)));
  const showSara = Boolean(includeSara && (storyLimit >= 2 || (storyLimit === 1 && context.country === "spain")));
  const stories = selectTravelerStories(locale, context, showSara ? storyLimit - 1 : storyLimit);
  const count = stories.length + Number(showSara);
  if (!count) return null;
  const zh = locale === "zh";
  const title = similarRoute ? (zh ? "相似路线的真实旅行故事" : "Real journeys on similar routes")
    : focus === "driver" ? (zh ? "与当地司机同行的真实经历" : "Real experiences with local drivers")
    : focus === "planning" ? (zh ? "真实客人的定制旅行经历" : "How our guests planned their journeys")
    : context.country ? (zh ? "来自同一客源地的真实旅行故事" : "A real journey from your country")
    : (zh ? "真实旅程，真实游客" : "Real Journeys. Real Travelers.");
  return <section className={compact ? "traveler-story-inline" : "section traveler-story-section"} aria-label={title}>
    <div className={compact ? undefined : "shell"}>
      <header className="section-heading">
        <p className="kicker">{zh ? "游客故事" : "Traveler stories"}</p>
        <h2>{title}</h2>
        {similarRoute && <p>{zh ? "这些为独立定制案例，并非本页固定套餐的购买记录。" : "These are individually planned journeys, not reviews of this exact package."}</p>}
      </header>
      <div className={count === 1 ? "traveler-story-grid traveler-story-single" : count === 3 ? "traveler-story-grid traveler-story-three" : "traveler-story-grid"}>
        {stories.map(journal => <TravelerStoryCard key={journal.slug} journal={journal} locale={locale} focus={focus} />)}
        {showSara && <SaraTravelerStoryCard locale={locale} />}
      </div>
      {showArchive && <p className="traveler-story-archive"><Link className="section-heading-link" href="/traveler-stories">{zh ? "查看全部游客故事 →" : "Explore all traveler stories →"}</Link></p>}
    </div>
  </section>;
}

export function TravelerStoryInline({ locale, context }: { locale: Locale; context?: StoryContext }) {
  return context ? <RelatedTravelerStories locale={locale} context={context} limit={1} compact showArchive={false} /> : null;
}
