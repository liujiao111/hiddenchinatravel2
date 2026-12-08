export type SearchItem = {
  id: string;
  title: string;
  href: string;
  description: string;
  type: "article" | "hub" | "journey" | "page";
  keywords: string[];
  image?: string;
  category?: SearchCategory;
  displayOrder?: number;
  duration?: string;
  route?: string;
  price?: string;
};

export const searchIndexVersion = "2026-12-unified";

export type SearchMatch = SearchItem & { score: number };

export const searchCategories = ["travel", "guides", "tools", "pages"] as const;
export type SearchCategory = typeof searchCategories[number];

export function getSearchCategory(item: SearchItem): SearchCategory {
  if (item.category) return item.category;
  if (item.type === "journey") return "travel";
  if (["/china-visa-checker", "/china-currency-converter"].includes(item.href)) return "tools";
  if (item.type === "article" || item.type === "hub") return "guides";
  return "pages";
}

function normalize(value: string) {
  return value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

export function matchSearchItems(items: SearchItem[], query: string, limit?: number): SearchMatch[] {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return [];
  const terms = normalizedQuery.split(" ").filter(Boolean);

  const matches = items.flatMap((item) => {
    const title = normalize(item.title);
    const description = normalize(item.description);
    const keywords = normalize(item.keywords.join(" "));
    const searchable = `${title} ${description} ${keywords}`;
    if (!terms.every((term) => searchable.includes(term))) return [];

    let score = 0;
    if (title === normalizedQuery) score += 100;
    if (title.startsWith(normalizedQuery)) score += 55;
    if (title.includes(normalizedQuery)) score += 35;
    for (const term of terms) {
      if (title.includes(term)) score += 14;
      if (keywords.includes(term)) score += 7;
      if (description.includes(term)) score += 3;
    }
    return [{ ...item, score }];
  }).sort((a, b) => {
    const categoryA = getSearchCategory(a);
    const categoryB = getSearchCategory(b);
    const categoryOrder = searchCategories.indexOf(categoryA) - searchCategories.indexOf(categoryB);
    const travelOrder = categoryA === "travel" && categoryB === "travel"
      ? (a.displayOrder ?? 50) - (b.displayOrder ?? 50) : 0;
    return categoryOrder || travelOrder || b.score - a.score || a.href.localeCompare(b.href);
  });

  return typeof limit === "number" ? matches.slice(0, limit) : matches;
}
