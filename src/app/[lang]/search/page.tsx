import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ContentFooter } from "@/components/content-footer";
import { SiteHeader } from "@/components/site-header";
import { SiteSearch } from "@/components/site-search";
import { GuideCard } from "@/components/guide-card";
import { JourneyCard } from "@/components/journey-card";
import type { AppLocale } from "@/lib/i18n-seo";
import { getSearchIndex } from "@/lib/search-index";
import { getSearchCategory, matchSearchItems, searchCategories } from "@/lib/search-types";

type Props = {
  params: Promise<{ lang: AppLocale }>;
  searchParams: Promise<{ q?: string | string[]; category?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { lang } = await params;
  const t = await getTranslations({ locale: lang, namespace: "search" });
  return { title: t("metaTitle"), description: t("metaDescription"), robots: { index: false, follow: true } };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const [{ lang }, resolved] = await Promise.all([params, searchParams]);
  setRequestLocale(lang);
  const t = await getTranslations({ locale: lang, namespace: "search" });
  const query = (Array.isArray(resolved.q) ? resolved.q[0] : resolved.q)?.trim() || "";
  const category = searchCategories.find(value => value === resolved.category) || "all";
  const items = getSearchIndex(lang);
  const results = matchSearchItems(items, query);
  const visibleResults = results.filter(item => category === "all" || getSearchCategory(item) === category);
  const searchHref = (filter: string) => `/search?${new URLSearchParams({ q: query, ...(filter === "all" ? {} : { category: filter }) })}#results`;

  return <main>
    <SiteHeader />
    <section className="search-hero"><div className="narrow">
      <h1>{t("heading")}</h1><p>{t("intro")}</p>
      <SiteSearch key={query} variant="page" initialQuery={query} items={items} />
    </div></section>
    <section className="search-results shell" id="results">
      <header><h2>{query ? t("resultsCount", { count: visibleResults.length, query }) : t("defaultHeading")}</h2><p>{query ? t("querySubtitle") : t("defaultSubtitle")}</p></header>
      {query && <nav className="search-filters" aria-label={t("filterLabel")}>
        {(["all", ...searchCategories] as const).map(filter => <Link key={filter} href={searchHref(filter)} aria-current={category === filter ? "page" : undefined}>
          {t(`categories.${filter}`)} <span>({filter === "all" ? results.length : results.filter(item => getSearchCategory(item) === filter).length})</span>
        </Link>)}
      </nav>}
      {visibleResults.length ? searchCategories.filter(group => category === "all" || category === group).map(group => {
        const entries = visibleResults.filter(item => getSearchCategory(item) === group);
        if (!entries.length) return null;
        return <section className="search-result-group" key={group} aria-label={t(`categories.${group}`)}>
          <h2>{t(`categories.${group}`)}</h2>
          <div className="search-result-grid">{entries.map(item => {
            if (group === "travel" && item.image) return <JourneyCard key={item.id} compact journey={{ title: item.title, subtitle: item.description, href: item.href, image: item.image, destination: item.route, duration: item.duration, fromPrice: item.price, ctaLabel: t(item.type === "journey" ? "view.journey" : "view.travel"), trackingLocation: "search_results" }} />;
            if (group === "guides" && item.type === "article" && item.image) return <GuideCard key={item.id} guide={{ title: item.title, excerpt: item.description, href: item.href, image: item.image, readLabel: t(`view.${item.type}`), trackingLocation: "search_results" }} />;
            return <Link href={item.href} key={item.id} className="search-text-result">
              <span className="search-result-type">{t(`categories.${group}`)}</span><h3>{item.title}</h3><p>{item.description}</p><span className="traveler-story-action">{t(`view.${item.type}`)} →</span>
            </Link>;
          })}</div>
        </section>;
      }) : <div className="search-empty">
        {query && <><h3>{t("emptyTitle")}</h3><p>{t(category === "all" ? "emptyText" : "emptyCategory")}</p></>}
        <div className="search-explore">
          {category !== "all" && <Link href={searchHref("all")} className="button button-outline">{t("categories.all")}</Link>}
          <Link href="/private-yunnan-tours" className="button button-primary">{t("browseTours")}</Link>
          <Link href="/survival-kit" className="button button-outline">{t("browseGuides")}</Link>
        </div>
      </div>}
    </section>
    <ContentFooter />
  </main>;
}
