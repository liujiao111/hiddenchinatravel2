import "server-only";

import { getAllContent } from "@/lib/content";
import type { AppLocale } from "@/lib/i18n-seo";
import { getAllJourneys } from "@/lib/journeys";
import type { SearchItem } from "@/lib/search-types";
import { experiences, experiencePath } from "@/lib/experiences";
import { formatPriceLabel } from "@/lib/format-price";
import { getTravelJournals } from "@/lib/travel-journals";

function getZhSearchIndex(): SearchItem[] {
  const pages: SearchItem[] = [
    { id: "home", title: "Hidden China Travel 中文首页", href: "/", description: "云南私家团、定制旅行，以及面向海外华语游客的实用行前建议。", type: "page", keywords: ["首页", "中国", "云南", "私家团", "定制旅行"] },
    { id: "yunnan-guide", title: "云南旅行指南", href: "/china-destinations/yunnan", description: "了解昆明、大理、沙溪、丽江与香格里拉的目的地信息和路线建议。", type: "hub", keywords: ["云南旅游", "云南旅行", "云南攻略", "昆明", "大理", "沙溪", "丽江", "香格里拉"] },
    { id: "survival-kit", title: "中国行前锦囊", href: "/survival-kit", description: "签证、支付、上网、地图、交通和景点预约的实用准备指南。", type: "hub", keywords: ["中国旅行准备", "中国生存手册", "签证", "支付宝", "微信支付", "eSIM", "交通"] },
    { id: "visa-checker", title: "中国签证查询工具", href: "/china-visa-checker", description: "根据护照、停留时间和行程路线查询适用的中国入境方案。", type: "page", keywords: ["中国签证", "免签", "过境免签", "签证查询"] },
    { id: "about", title: "认识 Joy 与 Hidden China Travel", href: "/about-us", description: "认识在云南长大的旅行顾问 Joy，了解我们的规划方式与持牌旅行社履约安排。", type: "page", keywords: ["Joy Liu", "关于我们", "云南本地", "旅行社"] },
    { id: "contact", title: "联系 Hidden China Travel", href: "/contact", description: "与旅行顾问团队沟通云南旅行、首次来华准备和私家行程规划。", type: "page", keywords: ["联系我们", "Joy Liu", "WhatsApp", "行程咨询"] },
  ];

  const journals = getTravelJournals("zh").map<SearchItem>((journal) => ({
    id: `journal-${journal.slug}`,
    title: journal.title,
    href: `/traveler-stories/${journal.slug}`,
    description: journal.description,
    type: "article",
    keywords: [journal.traveler, journal.country, journal.travelStyle, journal.route, "旅行手记", "云南旅行"],
    image: journal.heroImage,
  }));

  const content = getAllContent("zh").map<SearchItem>((item) => ({
    id: item.slug,
    title: item.frontmatter.title,
    href: `/${item.slug}`,
    description: item.frontmatter.excerpt || item.frontmatter.description || item.frontmatter.metaDescription || "",
    type: item.kind === "legal" ? "page" : item.kind,
    keywords: [item.frontmatter.section || "", ...(item.frontmatter.keywords || [])].filter(Boolean),
    image: item.frontmatter.coverImage,
  }));

  return completeSearchIndex([...pages, ...journals, ...content], "zh");
}

export function getSearchIndex(locale: AppLocale = "en"): SearchItem[] {
  if (locale === "zh") return getZhSearchIndex();

  const pages: SearchItem[] = [
    { id: "home", title: "Hidden China Travel", href: "/", description: "Private journeys, local knowledge and practical travel guides for China.", type: "page", keywords: ["home", "China", "Yunnan", "journeys"] },
    { id: "about", title: "About Hidden China Travel", href: "/about-us", description: "Meet Joy Liu and learn about our personal approach to travel in China.", type: "page", keywords: ["Joy Liu", "about", "local travel"] },
    { id: "traveler-stories", title: "Traveler Stories", href: "/traveler-stories", description: "Notes from families, couples and first-time visitors on private Yunnan journeys.", type: "page", keywords: ["traveler stories", "reviews", "testimonials", "private Yunnan", "Joy Liu"] },
    ...getTravelJournals().map<SearchItem>((journal) => ({
      id: `journal-${journal.slug}`,
      title: journal.title,
      href: `/traveler-stories/${journal.slug}`,
      description: journal.description,
      type: "article",
      keywords: [journal.traveler, journal.country, journal.travelStyle, journal.route, "travel journal", "Yunnan", "Stone Forest", "Dali", "Lijiang"],
      image: journal.heroImage,
    })),
    { id: "contact", title: "Contact Hidden China Travel", href: "/contact", description: "Talk with our travel team about Yunnan, China travel and trip planning.", type: "page", keywords: ["contact", "Joy Liu", "WhatsApp", "China travel planning"] },
    { id: "yunnan-guide", title: "Yunnan Travel Guide", href: "/china-destinations/yunnan", description: "Plan a first Yunnan journey through Kunming, Dali, Shaxi and Lijiang.", type: "hub", keywords: ["Yunnan travel guide", "Yunnan itinerary", "Kunming", "Dali", "Shaxi", "Lijiang"] },
  ];

  const content = getAllContent().map<SearchItem>((item) => ({
    id: item.slug,
    title: item.frontmatter.title,
    href: `/${item.slug}`,
    description: item.frontmatter.excerpt || item.frontmatter.description || item.frontmatter.metaDescription || "",
    type: item.kind === "legal" ? "page" : item.kind,
    keywords: [item.frontmatter.section || "", ...(item.frontmatter.keywords || [])].filter(Boolean),
    image: item.frontmatter.coverImage,
  }));

  return completeSearchIndex([...pages, ...content], locale);
}


/** One published catalogue for both the dropdown API and the results page. */
function completeSearchIndex(items: SearchItem[], locale: AppLocale): SearchItem[] {
  const zh = locale === "zh";
  const text = (en: string, cn: string) => zh ? cn : en;
  const services: SearchItem[] = [
    { id: "custom-tour", href: "/private-yunnan-tours", title: text("Private Yunnan Tours", "云南私人定制游"), description: text("Plan a private Yunnan journey around your dates, interests and pace.", "根据你的日期、兴趣和节奏规划云南私家行程。"), image: "/home/hero.webp", type: "page", category: "travel", displayOrder: 0, keywords: ["Yunnan private tour", "tailor-made", "custom itinerary", "云南", "私人定制", "私家团", "昆明", "大理", "沙溪", "丽江", "香格里拉"] },
    { id: "tour-packages", href: "/yunnan-tour-packages", title: text("Yunnan Tour Packages", "云南旅游套餐"), description: text("Compare published 6- and 8-day journeys or request a tailored 10-day route.", "比较已发布的6天、8天行程，或咨询10天定制路线。"), image: "/assets/destinations/yunnan/snow-mountain-8-day.webp", type: "page", category: "travel", displayOrder: 1, keywords: ["Yunnan tours", "6 days", "8 days", "10 days", "packages", "云南", "旅游套餐", "6天", "8天", "10天", "大理", "沙溪", "丽江", "香格里拉"] },
    { id: "private-driver", href: "/yunnan-private-driver", title: text("Yunnan Private Driver", "云南私人包车"), description: text("Multi-day private drivers, full-day car hire, intercity and airport transfers in Yunnan.", "云南多日包车、一日观光用车、跨城及机场车站接送。"), image: "/assets/partners/vehicles/five-seat-toyota.webp", type: "page", category: "travel", displayOrder: 100, keywords: ["Yunnan private driver", "car hire", "transfer", "Dali", "Shaxi", "Lijiang", "Shangri-La", "云南", "云南包车", "包车", "司机", "接送", "大理", "沙溪", "丽江", "香格里拉"] },
    { id: "experiences", href: "/yunnan-experiences", title: text("Yunnan Local Experiences", "云南当地文化体验"), description: text("Explore local crafts, food and cultural experiences in Yunnan.", "探索云南当地手工艺、美食和文化体验。"), image: experiences[0]?.hero.src, type: "page", category: "travel", displayOrder: 110, keywords: ["Yunnan", "Dali", "workshop", "tie dye", "云南", "大理", "扎染", "文化体验"] },
    ...experiences.map<SearchItem>((experience, index) => ({
      id: `experience-${experience.slug}`, href: experiencePath(experience.slug), title: experience.title[locale],
      description: experience.description[locale], image: experience.hero.src, duration: experience.duration[locale],
      type: "page", category: "travel", displayOrder: 111 + index,
      keywords: [experience.city[locale], ...experience.themes, "Yunnan", "云南", "体验", "tie dye", "扎染"],
    })),
  ];
  const journeys = getAllJourneys(locale).map<SearchItem>((journey) => ({
    id: `journey-${journey.slug}`, title: journey.frontmatter.title, href: `/journeys/${journey.slug}`,
    description: journey.frontmatter.excerpt, type: "journey", category: "travel",
    displayOrder: 10 + (journey.frontmatter.displayOrder ?? 50),
    image: journey.slug === "southern-yunnan-cultural-photography-tour"
      ? "/assets/blog/how-many-days-in-yunnan/yuanyang-rice-terraces.webp" : journey.frontmatter.coverImage,
    duration: journey.frontmatter.duration, route: journey.frontmatter.route,
    price: journey.frontmatter.fromPrice > 0
      ? text(`From ${formatPriceLabel(journey.frontmatter.fromPrice, journey.frontmatter.currency)} per person`, `每人 ${formatPriceLabel(journey.frontmatter.fromPrice, journey.frontmatter.currency)} 起`)
      : text("Request a tailored quote", "获取专属报价"),
    keywords: [journey.frontmatter.route, journey.frontmatter.duration, journey.slug.replaceAll("-", " "), "Yunnan private tour", "Yunnan tours", "private tours", "云南旅游", "云南私家团", ...journey.frontmatter.travelStyles],
  }));
  const tools: SearchItem[] = [
    { id: "visa-checker", href: "/china-visa-checker", title: text("China Visa Checker", "中国签证查询工具"), description: text("Check entry options by passport, stay length and route.", "根据护照、停留时间与路线查询入境方案。"), type: "page", category: "tools", keywords: ["visa", "visa free", "transit", "签证", "免签", "过境"] },
    { id: "currency-converter", href: "/china-currency-converter", title: text("China Currency Converter", "人民币汇率换算工具"), description: text("Convert currencies when planning your China travel budget.", "规划中国旅行预算时换算人民币与其他货币。"), type: "page", category: "tools", keywords: ["currency", "RMB", "CNY", "exchange rate", "汇率", "换算", "人民币"] },
    { id: "survival-kit", href: "/survival-kit", title: text("China Survival Kit", "中国行前锦囊"), description: text("Prepare for visas, payments, internet, maps and transport in China.", "准备中国签证、支付、上网、地图和交通。"), type: "hub", keywords: ["survival kit", "China travel", "visa", "payments", "internet", "签证", "支付", "上网", "行前准备"] },
  ];
  const brandedTravel = [...services, ...journeys].map(item => ({ ...item, keywords: [...item.keywords, "Hidden China Travel"] }));
  // Explicit catalogue entries win over legacy static entries with the same URL.
  return [...new Map([...items, ...tools, ...brandedTravel].map(item => [item.href, item])).values()];
}
