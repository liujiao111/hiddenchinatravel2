import { getTravelJournals, type TravelJournal } from "@/lib/travel-journals";

export type StoryContext = {
  featured?: boolean;
  country?: string;
  services?: string[];
  destinations?: string[];
  styles?: string[];
};

export function selectTravelerStories(locale: "en" | "zh", context: StoryContext, limit = 2): TravelJournal[] {
  const overlap = (a: string[] = [], b: string[] = []) => a.filter((v) => b.includes(v)).length;
  return getTravelJournals(locale).flatMap((journal, index) => {
    const tags = journal.matching;
    if (context.featured) return journal.featured ? [{ journal, index, score: 1 }] : [];
    if (!tags || (context.country && tags.country !== context.country)) return [];
    const service = overlap(context.services, tags.services);
    const destination = overlap(context.destinations, tags.destinations);
    const style = overlap(context.styles, tags.styles);
    if (context.services?.length && !service) return [];
    if (context.destinations?.length && !destination) return [];
    if (context.styles?.length && !style) return [];
    const score = (context.country ? 10 : 0) + service * 4 + destination * 2 + style;
    return score ? [{ journal, index, score }] : [];
  }).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, limit).map(({ journal }) => journal);
}

const places = ["stone-forest", "tiger-leaping-gorge", "shangri-la", "kunming", "dali", "shaxi", "lijiang"];

export function articleStoryContext(slug: string): StoryContext | undefined {
  const country = slug.match(/^yunnan-travel-from-(.+)$/)?.[1];
  if (country) return { country };
  if (/^yunnan-(?:travel-guide|private-driver|itinerary|how-many-days|travel-itinerary)/.test(slug) || /^(?:how-many-days-in-yunnan|private-driver-yunnan)/.test(slug)) return { destinations: ["yunnan"] };
  const destinations = places.filter((place) => new RegExp("(?:^|-)" + place + "(?:-|$)").test(slug));
  if (destinations.length && /(?:guide|itinerary|things-to-do|where-to-stay|hidden-gems|to-|transfer|driver|transport|train|travel|stone-forest|tiger-leaping-gorge)/.test(slug)) return { destinations };
  if (/^(?:independent-travel-china|china-independent-travel)/.test(slug)) return { styles: ["independent"] };
  return undefined;
}

export function journeyStoryContext(slug: string): StoryContext | undefined {
  if (slug === "southern-yunnan-cultural-photography-tour") return undefined;
  const destinations = places.filter((place) => new RegExp("(?:^|-)" + place + "(?:-|$)").test(slug));
  return destinations.length >= 2 ? { destinations, services: ["trip-planning"] } : undefined;
}
