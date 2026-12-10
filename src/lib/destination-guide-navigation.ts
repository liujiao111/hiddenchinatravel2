import { getContentBySlug } from "@/lib/content";
import type { AppLocale } from "@/lib/i18n-seo";

type LocalizedLabel = Record<AppLocale, string>;

type DestinationGuideGroup = {
  parent: { href: string; label: LocalizedLabel };
  home: { slug: string; label: LocalizedLabel };
  guides: readonly { slug: string; label: LocalizedLabel }[];
  additionalArticles: readonly string[];
};

const groups: readonly DestinationGuideGroup[] = [
  {
    parent: { href: "/china-destinations/yunnan", label: { en: "Yunnan", zh: "云南" } },
    home: { slug: "dali-travel-guide", label: { en: "Dali", zh: "大理" } },
    guides: [
      { slug: "dali-travel-guide", label: { en: "Dali Guide", zh: "大理攻略" } },
      { slug: "dali-itinerary", label: { en: "Itinerary", zh: "行程推荐" } },
      { slug: "where-to-stay-in-dali", label: { en: "Where to Stay", zh: "住宿推荐" } },
      { slug: "dali-hidden-gems-off-the-beaten-path", label: { en: "Hidden Gems", zh: "小众景点" } },
    ],
    additionalArticles: ["dali-to-shaxi", "dali-to-lijiang"],
  },
];

export function getDestinationGuideNavigation(slug: string, lang: AppLocale) {
  const group = groups.find(({ guides, additionalArticles }) =>
    guides.some((guide) => guide.slug === slug) || additionalArticles.includes(slug)
  );
  if (!group) return undefined;

  const parent = { name: group.parent.label[lang], href: group.parent.href };
  const guides = group.guides.filter((guide) => getContentBySlug(guide.slug, lang));
  const breadcrumbs = [parent];
  if (slug !== group.home.slug && guides.some((guide) => guide.slug === group.home.slug)) {
    breadcrumbs.push({ name: group.home.label[lang], href: `/${group.home.slug}` });
  }

  return {
    name: group.home.label[lang],
    breadcrumbs,
    links: [parent, ...guides.map((guide) => ({ name: guide.label[lang], href: `/${guide.slug}` }))],
  };
}
