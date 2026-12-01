import Image from "next/image";
import { LocaleLink as Link } from "@/components/locale-link";
import type { TravelJournal } from "@/lib/travel-journals";
import { selectTravelerStories, type StoryContext } from "@/lib/traveler-story-recommendations";

type Locale = "en" | "zh";
type Focus = "driver" | "planning";

export function TravelerStoryCard({ journal, locale, focus }: { journal: TravelJournal; locale: Locale; focus?: Focus }) {
  const zh = locale === "zh";
  const sectionId = focus === "driver" && journal.matching?.services.includes("private-driver") && journal.sections.some(s => s.id === "mr-zi") ? "#mr-zi" : "";
  const quote = focus && journal.slug === "singapore-family-yunnan-private-tour"
    ? focus === "driver" ? (zh ? "最令我们感动的是他真诚的耐心、温暖以及高度的责任感。" : "What touched us most, however, was his genuine patience, warmth, and sense of responsibility.")
    : (zh ? "真正让 Joy Liu 先生和 Hidden China 脱颖而出的，是他们在整个旅程中细心周到、及时响应的服务支持。" : "What truly set Mr. Joy Liu and Hidden China apart was their attentive, responsive support throughout the trip.")
    : undefined;
  return (
    <Link className="traveler-story-card" href={`/traveler-stories/${journal.slug}${sectionId}`}>
      <figure className="traveler-story-media">
        <Image src={journal.heroImage} alt={journal.heroAlt} fill sizes="(max-width: 700px) 90vw, 560px" style={{ objectFit: journal.documentaryHero ? "contain" : "cover" }} />
      </figure>
      <div className="traveler-story-copy">
        <p className="kicker">{journal.traveler} · {journal.country} · {journal.theme}</p>
        <h3>{journal.title}</h3>
        {quote ? <><p>“{quote}”</p><small>{zh ? "Melissa · 原始微信评价，返程送机前" : "Melissa · Original WeChat feedback, before final airport transfer"}</small></> : <p>{journal.subtitle}</p>}
        <span className="traveler-story-action">{zh ? "阅读完整旅行故事 →" : "Read their full story →"}</span>
      </div>
    </Link>
  );
}

export function RelatedTravelerStories({ locale, context, focus, limit = 2, compact = false, similarRoute = false, showArchive = true }: { locale: Locale; context: StoryContext; focus?: Focus; limit?: number; compact?: boolean; similarRoute?: boolean; showArchive?: boolean }) {
  const stories = selectTravelerStories(locale, context, limit);
  if (!stories.length) return null;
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
      <div className={stories.length === 1 ? "traveler-story-grid traveler-story-single" : "traveler-story-grid"}>
        {stories.map(journal => <TravelerStoryCard key={journal.slug} journal={journal} locale={locale} focus={focus} />)}
      </div>
      {showArchive && <p className="traveler-story-archive"><Link className="section-heading-link" href="/traveler-stories">{zh ? "查看全部游客故事 →" : "Explore all traveler stories →"}</Link></p>}
    </div>
  </section>;
}

export function TravelerStoryInline({ locale, context }: { locale: Locale; context?: StoryContext }) {
  return context ? <RelatedTravelerStories locale={locale} context={context} limit={1} compact showArchive={false} /> : null;
}
