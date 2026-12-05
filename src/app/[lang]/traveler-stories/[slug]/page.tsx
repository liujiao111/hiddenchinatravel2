import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SaraTravelerStoryPage } from "@/components/sara-traveler-story-page";
import { TravelJournalPage } from "@/components/travel-journal-page";
import { alternatesFor, type AppLocale } from "@/lib/i18n-seo";
import { saraStory } from "@/lib/sara-traveler-story";
import { getTravelJournal, getTravelJournals } from "@/lib/travel-journals";

type Props = { params: Promise<{ lang: AppLocale; slug: string }> };

export const dynamicParams = false;
const saraSlug = "dali-shaxi-lijiang-family-private-driver";

export function generateStaticParams() {
  return (["en", "zh"] as const).flatMap((lang) =>
    [...getTravelJournals(lang).map((journal) => ({ lang, slug: journal.slug })), { lang, slug: saraSlug }],
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (slug === saraSlug) {
    const copy = saraStory[lang];
    const path = `/traveler-stories/${slug}`;
    const alternates = alternatesFor(lang, path, ["en", "zh"]);
    return {
      title: copy.title,
      description: copy.description,
      keywords: lang === "zh"
        ? ["云南私人司机", "大理到丽江包车", "云南家庭旅行", "沙溪旅行", "云南包车"]
        : ["Yunnan private driver", "Dali to Lijiang via Shaxi", "Yunnan family travel", "private car with driver in Yunnan", "Shaxi travel"],
      alternates,
      openGraph: { title: `${copy.title} | Hidden China Travel`, description: copy.description, url: alternates.canonical, type: "article", images: [{ url: "/assets/traveler-stories/sara-dali-lijiang/hero-family-valley.webp", alt: copy.title }] },
      twitter: { card: "summary_large_image", title: `${copy.title} | Hidden China Travel`, description: copy.description, images: ["/assets/traveler-stories/sara-dali-lijiang/hero-family-valley.webp"] },
    };
  }
  const journal = getTravelJournal(slug, lang);
  if (!journal) return {};
  const path = `/traveler-stories/${journal.slug}`;
  const title = journal.seoTitle ?? journal.title;
  const alternates = alternatesFor(lang, path, ["en", "zh"]);
  return {
    title,
    description: journal.description,
    alternates,
    openGraph: {
      title: `${title} | Hidden China Travel`,
      description: journal.description,
      url: alternates.canonical,
      type: "article",
      ...(journal.datePublished ? { publishedTime: journal.datePublished } : {}),
      images: [{ url: journal.heroImage, alt: journal.heroAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Hidden China Travel`,
      description: journal.description,
      images: [journal.heroImage],
    },
  };
}

export default async function JournalRoute({ params }: Props) {
  const { lang, slug } = await params;
  if (slug === saraSlug) return <SaraTravelerStoryPage locale={lang} />;
  const journal = getTravelJournal(slug, lang);
  if (!journal) notFound();
  return <TravelJournalPage journal={journal} />;
}
