"use client";

import { Link, useRouter } from "@/i18n/navigation";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { FormEvent, KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { getSearchCategory, matchSearchItems, searchIndexVersion, type SearchItem } from "@/lib/search-types";

type SiteSearchProps = {
  initialQuery?: string;
  placeholderText?: string;
  items?: SearchItem[];
  autoOpen?: boolean;
  variant?: "header" | "page";
};

export function SiteSearch({ initialQuery = "", placeholderText, items: suppliedItems, autoOpen = false, variant = "header" }: SiteSearchProps) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("search");
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [items, setItems] = useState<SearchItem[]>(suppliedItems || []);
  const [open, setOpen] = useState(autoOpen && Boolean(initialQuery.trim()));
  const [loading, setLoading] = useState(autoOpen && Boolean(initialQuery.trim()));
  const [activeIndex, setActiveIndex] = useState(-1);
  const results = matchSearchItems(items, query, variant === "header" ? 6 : undefined);

  async function ensureIndex() {
    if (items.length || loading) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/search-index?locale=${encodeURIComponent(locale)}&v=${searchIndexVersion}`);
      if (response.ok) setItems(await response.json() as SearchItem[]);
    } catch {
      // Keep the form usable: a submitted query still opens server-side results.
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!autoOpen || variant !== "header" || !initialQuery.trim() || suppliedItems?.length) return;
    let cancelled = false;
    fetch(`/api/search-index?locale=${encodeURIComponent(locale)}&v=${searchIndexVersion}`)
      .then(async (response) => {
        if (response.ok) {
          const index = await response.json() as SearchItem[];
          if (!cancelled) setItems(index);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [autoOpen, initialQuery, locale, suppliedItems, variant]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selected = open ? results[activeIndex] : undefined;
    if (selected) router.push(selected.href);
    else if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); setActiveIndex(-1); return; }
    if (!open || !results.length) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActiveIndex((current) => Math.min(current + 1, results.length - 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActiveIndex((current) => Math.max(current - 1, -1)); }
  }

  return <div className={`site-search site-search-${variant}`} ref={rootRef}>
    <form role="search" onSubmit={submit}>
      <label className="sr-only" htmlFor={`${listId}-input`}>{t("label")}</label>
      <input
        type="search"
        id={`${listId}-input`}
        value={query}
        onChange={(event) => { setQuery(event.target.value); setActiveIndex(-1); setOpen(true); }}
        onFocus={() => { void ensureIndex(); setOpen(true); }}
        onKeyDown={handleKeyDown}
        placeholder={placeholderText || t("placeholder")}
        autoComplete="off"
        role={variant === "header" ? "combobox" : undefined}
        aria-autocomplete={variant === "header" ? "list" : undefined}
        aria-controls={variant === "header" && open && query.trim() ? listId : undefined}
        aria-expanded={variant === "header" ? open && Boolean(query.trim()) : undefined}
        aria-activedescendant={variant === "header" && open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
      />
      <button className={variant === "page" ? "button button-primary" : undefined} type="submit" aria-label={t("submit")}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>{variant === "page" && <span>{t("submit")}</span>}</button>
    </form>
    {variant === "header" && open && query.trim() && <div className="search-suggestions" id={listId} role="listbox">
      {loading ? <p>{t("searching")}</p> : results.length ? <>
        {results.map((item, index) => <Link key={item.id} id={`${listId}-${index}`} href={item.href} role="option" aria-selected={activeIndex === index} className={`search-suggestion${activeIndex === index ? " active" : ""}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => setOpen(false)}>
          {item.image && <div className="search-suggestion-image"><Image src={item.image} alt="" fill sizes="64px" unoptimized /></div>}
          <div className="search-suggestion-copy"><span className="search-result-type">{t(`categories.${getSearchCategory(item)}`)}</span><b>{item.title}</b>{item.duration && <small>{item.duration}</small>}</div>
        </Link>)}
        <Link className="search-all" href={`/search?q=${encodeURIComponent(query.trim())}`} onClick={() => setOpen(false)}>{t("seeAll")}</Link>
      </> : <p>{t("none")}</p>}
    </div>}
  </div>;
}
