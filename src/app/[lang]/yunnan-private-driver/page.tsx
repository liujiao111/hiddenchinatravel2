import type { Metadata } from "next";
import Image from "next/image";
import { DriverVehicleGallery } from "@/components/driver-vehicle-gallery";
import { setRequestLocale } from "next-intl/server";
import { LocaleLink as Link } from "@/components/locale-link";
import { SiteHeader } from "@/components/site-header";
import { JourneyFactCards } from "@/components/journey-landing";
import { ContentFooter } from "@/components/content-footer";
import { RelatedTravelerStories } from "@/components/related-traveler-stories";
import { Testimonials } from "@/components/testimonials";
import { getDriverLiveTestPaymentLink, getDriverStripeTestMode } from "@/lib/stripe-test";
import { JsonLd } from "@/components/json-ld";
import { localizedStaticMetadata, localeUrl, type AppLocale } from "@/lib/i18n-seo";
import { licensedOperator } from "@/lib/journey-trust";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import { driverDirectPrices } from "@/lib/driver-direct-prices";
import { driverUsd } from "@/lib/driver-usd-prices";
import { StandardTransferSection } from "@/components/yunnan-private-driver-booking";
import "./yunnan-private-driver.css";

type Props = { params: Promise<{ lang: AppLocale }> };
type Pair = [string, string];

const waText = "Hello, I need a private driver in Yunnan.\n\nTravel date:\nRoute:\nPickup location:\nDrop-off location:\nPassengers:\nLarge suitcases:\nPlanned stops:\nNumber of days:";
const whatsapp = buildWhatsAppMessageUrl(waText);
const heroImage = "https://img.hiddenchinatravel.com/destinations/yunnan/111.webp";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const zh = lang === "zh";
  const title = zh ? "云南私人包车与司机服务｜昆明大理丽江接送与包车价格" : "Yunnan Private Driver & Car Hire | Transfers & Day Trips";
  const description = zh
    ? "云南私人包车与司机服务：昆明、大理、丽江、香格里拉机场接送、跨城包车、一日游及多日包车。查看5座、7座美元报价，在线预订或定制路线。"
    : "Hire a private driver in Yunnan for Kunming, Dali, Lijiang and Shangri-La. Compare car prices, book private transfers or plan flexible multi-day journeys with local support.";
  const imageAlt = zh ? "云南湖畔公路上的私人包车商务车" : "Private MPV on a lakeside road in Yunnan";
  return localizedStaticMetadata(lang, "/yunnan-private-driver", {
    title, description,
    openGraph: { title, description, type: "website", images: [{ url: heroImage, alt: imageAlt }] },
    twitter: { card: "summary_large_image", title, description, images: [heroImage] }
  });
}

const faqs: Pair[] = [
  ["How much does a private driver in Yunnan cost?", "云南私人包车大概多少钱？"],
  ["Can I book and pay online?", "可以在线下单付款吗？"],
  ["Do I pay in full or pay a deposit?", "需要付全款还是定金？"],
  ["When is the remaining balance due?", "什么时候支付尾款？"],
  ["Does my driver speak English?", "司机会讲英语吗？"],
  ["Is the driver also my tour guide?", "司机也负责讲解吗？"],
  ["How many travellers and suitcases fit?", "车能坐几人、放几个大箱？"],
  ["Are expressway tolls included?", "报价包含高速费吗？"],
  ["Can we stop at attractions?", "中途能停景点吗？"],
  ["What happens after 6:00 PM?", "超过晚上6点怎么办？"],
  ["Can I change my confirmed route?", "确认之后还能改路线吗？"],
  ["What is the cancellation policy?", "取消与退款规则是什么？"],
  ["When will I receive vehicle details?", "什么时候能拿到司机车辆信息？"],
  ["What if a vehicle cannot be confirmed?", "无法安排车辆怎么办？"]
];

const faqAnswers: Pair[] = [
  ["Standard five-seat intercity journeys cost US$105–135 per vehicle depending on route. Day hire starts at approximately US$150 per day. Vehicle, driver, fuel, tolls and parking are included, with no hidden fees. Seven-seat adds US$23 on direct transfers and US$30 on scenic transfers or per day on day and multi-day hire; airport transfers have separate prices.", "标准5座跨城路线按具体行程 US$105–135/车，周边一日游包车从 US$150/天起。车辆、司机、燃油、高速费及停车费均包含，无隐藏费用。7座直达路线增加约 US$23，途经沙溪／虎跳峡的线路以及一日、多日包车每次／每天增加约 US$30；机场接送另有报价。"],
  ["Yes. Select a priced standard service, enter your trip details and continue to Stripe to pay in full. We confirm driver allocation after payment. Custom and unpriced routes require a quotation first. If we cannot provide a paid service, your payment is refunded in full.", "可以。选择已定价标准服务并填写用车信息后，前往 Stripe 支付全款，再由我们确认派车。定制及未定价路线先询价；如无法提供已付款的服务，所付款项全额退还。"],
  ["Priced standard services are paid in full through Stripe before driver allocation. Multi-day driver products accept a 20% online deposit in USD; any bespoke service follows the written quote.", "已定价标准服务通过 Stripe 支付全款后安排派车。多日包车产品以美元在线支付20%定金，其他定制服务以书面报价为准。"],
  ["For deposit bookings, the written quote specifies the balance and when it is due.", "采用定金的订单会在书面报价中列明尾款金额和付款时间。"],
  ["Not always. Many local drivers speak Chinese; English-language coordination is available via Hidden China Travel on WhatsApp.", "不一定，很多当地司机主要讲中文；Hidden China Travel 可以通过 WhatsApp 提供英文沟通协调。"],
  ["No. A driver provides transport and agreed stops, not professional sightseeing commentary. Request an English-speaking guide separately if needed.", "不是。司机负责交通与约定停靠点，不默认包含专业景点讲解；可单独询价英文导游。"],
  ["A standard five-seat car is best for 1–3 travellers and up to three large cases, subject to suitcase dimensions. A seven-seat MPV seats up to six travellers, subject to luggage space. Larger vehicles are quoted individually.", "标准5座车建议1–3人及最多3个大箱，但实际需按行李尺寸和后备箱核实。7座商务车最多可坐6位旅客，仍需核实行李空间；更大车型另行报价。"],
  ["Our standard intercity and city-area prices include the car, driver, fuel, expressway tolls and parking. No hidden fees for the agreed route and hours. Airport and railway station transfers follow separately quoted terms.", "标准跨城及市区包车包含车辆、司机、燃油、高速费和停车费，约定路线和用车时间内无任何隐藏费用；机场及高铁站接送按各自报价规则执行。"],
  ["Direct transfers do not include sightseeing stops. Choose one of our via-Shaxi or Tiger Leaping Gorge services for planned visits; additional changes are quoted separately.", "直达接送不包含观光停靠。可直接选择经沙溪、虎跳峡的跨城产品；其他加停需求另行核价。"],
  ["A private day trip normally runs from 9:00 AM–6:00 PM and includes 30 complimentary minutes if agreed. Thereafter US$15 per started hour applies to approved overtime.", "周边一日游包车通常为09:00–18:00，按约定可免费延时30分钟；此后需提前获同意，按每开始1小时加收 US$15计费。"],
  ["Changes can affect availability, tolls, time and price. We confirm any difference in writing before you proceed.", "变更路线可能影响车源、过路费、时长和价格，我们会先书面确认变更。"],
  ["We confirm cancellation and refund terms in writing before payment. For deposit bookings under our standard driver terms, cancellation at least three full days ahead returns the deposit. Later cancellations retain 30% of the deposit.", "付款前会书面确认退改条款。适用标准定金条款的包车订单，至少提前3个完整自然日取消可全退定金；更晚取消扣留定金的30%。"],
  ["We send the vehicle and pickup details after confirmation, with driver contact details before the journey.", "确认车源后提供车辆和接送安排，出发前提供司机联系方式。"],
  ["If the licensed operator cannot provide the confirmed service, all payments collected for that service are refunded in full.", "如持证经营方无法提供确认的服务，该服务已收款项全额退还。"]
];

export default async function YunnanPrivateDriverPage({ params }: Props) {
  const { lang } = await params;
  setRequestLocale(lang);
  const stripeTestMode = getDriverStripeTestMode();
  const liveVerificationLink = stripeTestMode === "live" ? getDriverLiveTestPaymentLink()?.toString() : undefined;
  const zh = lang === "zh";
  const T = (en: string, cn: string) => zh ? cn : en;
  const heading = (kicker: string, en: string, cn: string, introEn?: string, introCn?: string) => <div className="driver-section-head"><p className="kicker">{kicker}</p><h2>{T(en, cn)}</h2>{introEn ? <p>{T(introEn, introCn || introEn)}</p> : null}</div>;
  const coverage = [
    { name: T("Kunming", "昆明"), detail: T("Stone Forest, Dianchi Lake, Western Hills, Green Lake and city sights.", "石林、滇池、西山、翠湖及昆明周边景点。"), img: "/assets/blog/kunming-travel-guide/kunming-city.webp" },
    { name: T("Dali", "大理"), detail: T("Erhai Lake, Xizhou, Shuanglang, Dali Old Town and Cangshan.", "洱海环线、喜洲、双廊、大理古城和苍山周边。"), img: "/assets/destinations/yunnan/dali-erhai-cover.webp" },
    { name: T("Shaxi", "沙溪"), detail: T("Shaxi Ancient Town, Sideng Street and the old Tea Horse Road.", "沙溪古镇、寺登街与茶马古道沿线。"), img: "/assets/destinations/yunnan/shaxi.webp" },
    { name: T("Lijiang", "丽江"), detail: T("Jade Dragon Snow Mountain, Blue Moon Valley, Shuhe and Baisha.", "玉龙雪山、蓝月谷、束河、白沙及周边。"), img: "/assets/destinations/yunnan/shuhe.webp" },
    { name: T("Tiger Leaping Gorge", "虎跳峡"), detail: T("Dramatic Jinsha River canyon and scenic roadside stops, subject to access.", "金沙江峡谷风光及沿线观景停靠，具体以开放和道路情况为准。"), img: "/assets/destinations/yunnan/tiger-leaping.webp" },
    { name: T("Shangri-La", "香格里拉"), detail: T("Pudacuo, Napa Lake, Songzanlin Monastery and Dukezong.", "普达措、纳帕海、松赞林寺、独克宗古城及周边。"), img: "/assets/destinations/yunnan/shangri-la.webp" },
    { name: T("Other Yunnan Destinations", "其他云南目的地"), detail: T("Travel elsewhere across Yunnan? Tell us your route and we'll arrange a suitable driver, subject to access and availability.", "云南省内其他未列出的城市、县镇和景点也可安排；告诉我们路线，确认道路、车源后为你服务。"), img: "/assets/destinations/yunnan/lijiang-shangri-la/baishuitai-white-water-terraces.webp" },
  ];
  const included = [
    T("Private vehicle and local driver", "私人用车和当地司机"),
    T("Vehicle, driver, fuel, expressway tolls and parking for standard intercity and city hire (airport/station transfers excluded)", "标准跨城及市区包车一价全包：车辆、司机、燃油、高速费及停车费（机场／车站接送除外）"),
    T("Agreed hotel or station pickup and drop-off", "双方约定的酒店或车站接送"),
    T("English-language coordination through Hidden China Travel", "Hidden China Travel 英文沟通协调"),
    T("Day trip times agreed before booking", "一日游用车时段提前确认"),
    T("Up to 30 minutes of agreed complimentary overtime for day hire", "一日包车经约定可免费延时30分钟")
  ];
  const excluded = [
    T("Other costs not explicitly listed as included in your confirmed quotation", "确认报价中未明确列出的其他费用"),
    T("Attraction tickets, meals and personal expenses", "门票、餐饮及个人消费"),
    T("Professional English-speaking tour guide", "专业英文导游"),
    T("Unplanned sightseeing or major route changes", "临时观光停靠或重大路线变更"),
    T("Overtime beyond the complimentary 30 minutes", "超过免费延时30分钟的费用")
  ];
  const questions = faqs.map(([en,cn],i)=>({question:T(en,cn),answer:T(faqAnswers[i][0],faqAnswers[i][1])}));
  const fiveSeatUsd = (id: "dali-lijiang-direct" | "lijiang-shangri-la" | "dali-day") => {
    const cny = driverDirectPrices[id]?.five;
    return cny === undefined ? undefined : driverUsd(cny);
  };
  const daliLijiangUsd = fiveSeatUsd("dali-lijiang-direct");
  const lijiangShangriLaUsd = fiveSeatUsd("lijiang-shangri-la");
  const dayHireUsd = fiveSeatUsd("dali-day");
  const heroRoutePrices = [daliLijiangUsd, lijiangShangriLaUsd].filter((value): value is number => value !== undefined);
  const heroFromUsd = heroRoutePrices.length ? Math.min(...heroRoutePrices) : undefined;
  const heroPriceCapsules = [
    daliLijiangUsd === undefined ? null : { key: "dali-lijiang", route: T("Dali → Lijiang", "大理 → 丽江"), note: T("5-seat · hotel to hotel", "5座 · 酒店到酒店"), price: `US$${daliLijiangUsd}` },
    lijiangShangriLaUsd === undefined ? null : { key: "lijiang-shangri-la", route: T("Lijiang → Shangri-La", "丽江 → 香格里拉"), note: T("5-seat · hotel to hotel", "5座 · 酒店到酒店"), price: `US$${lijiangShangriLaUsd}` },
    dayHireUsd === undefined ? null : { key: "day-hire", route: T("Day hire", "一日包车"), note: T("from · 5-seat · per day", "起 · 5座 · 每天"), price: `US$${dayHireUsd}` },
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return <main className="driver-page">
    <SiteHeader minimal searchPlaceholder="Yunnan private driver" />
    <section className="driver-service-hero" aria-labelledby="driver-service-hero-title">
      <div className="shell">
        <nav className="breadcrumbs driver-service-hero-breadcrumbs" aria-label={T("Breadcrumb", "面包屑导航")}>
          <Link href="/">{T("Home", "首页")}</Link>
          <span aria-hidden="true">›</span>
          <Link href="/yunnan-tour-packages">{T("Journeys", "旅程")}</Link>
          <span aria-hidden="true">›</span>
          <span>{T("Yunnan Private Driver", "云南私人包车")}</span>
        </nav>
        <div className="driver-service-hero-grid">
          <div className="driver-service-hero-copy">
            <p className="kicker">{T("PRIVATE DRIVER · YUNNAN", "云南私人包车服务")}</p>
            <h1 id="driver-service-hero-title">
              {heroFromUsd === undefined
                ? T("Private driver in Yunnan", "云南私人包车")
                : T("Private driver in Yunnan — from ", "云南私人包车 — 每车 ")}
              {heroFromUsd === undefined ? null : (
                <span className="driver-service-hero-price-lead">
                  {T(`US$${heroFromUsd} per car`, `US$${heroFromUsd} 起`)}
                </span>
              )}
            </h1>
            <p className="driver-service-hero-description">
              {T(
                "Private transfers, day trips and multi-day drivers across Dali, Lijiang, Shangri-La and Kunming. Hotel pickup, fuel, tolls and parking included.",
                "大理、丽江、香格里拉与昆明之间的私人接送、一日游与多日包车。含酒店接送、油费、高速费与停车费。"
              )}
            </p>
            {heroPriceCapsules.length ? (
              <ul className="driver-service-hero-prices" aria-label={T("Popular route prices", "热门路线价格")}>
                {heroPriceCapsules.map(item => (
                  <li key={item.key}>
                    <span>{item.route}</span>
                    <strong>{item.price}</strong>
                    <small>{item.note}</small>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="driver-service-hero-actions">
              <a className="button button-primary" href="#standard-transfers">{T("See Routes & Prices", "查看路线与价格")}</a>
              <a className="button button-outline" href={whatsapp} target="_blank" rel="noopener noreferrer">{T("WhatsApp us", "WhatsApp 咨询")}</a>
            </div>
            <ul className="driver-service-hero-trust">
              <li>{T(`Licensed travel agency ${licensedOperator.permitNumber}`, `持证旅行社 ${licensedOperator.permitNumber}`)}</li>
              <li>{T("No hidden fees", "无隐藏费用")}</li>
              <li>{T("Pay online in USD", "美元在线支付")}</li>
              <li>{T("English help via WhatsApp", "WhatsApp 英文协助")}</li>
            </ul>
          </div>
          <figure className="driver-service-hero-media">
            <Image
              src={heroImage}
              alt={T("Private MPV on a lakeside road in Yunnan", "云南湖畔公路上的私人包车商务车")}
              fill
              priority
              unoptimized
              sizes="(min-width: 1220px) 600px, (min-width: 901px) 48vw, 100vw"
            />
          </figure>
        </div>
      </div>
    </section>

    <nav className="driver-desktop-nav" aria-label={T("Private driver page navigation", "包车页面导航")}>
      <div className="shell driver-desktop-nav-inner">
        <Link href="/" aria-label="Hidden China Travel"><Image src="/brand/logo.webp" width={92} height={46} alt="" /></Link>
        <div className="driver-desktop-nav-links">
          <a href="#standard-transfers">{T("Services", "包车服务")}</a>
          <a href="#vehicles">{T("Vehicles", "如何选择车辆")}</a>
          <a href="#service-areas">{T("Coverage", "覆盖地区")}</a>
          <a href="#driver-faq">{T("FAQs", "常见问题")}</a>
        </div>
      </div>
    </nav>

    <StandardTransferSection locale={lang} stripeTestMode={stripeTestMode} />

    <JourneyFactCards id="custom-routes" title={T("More Than a Ride — A More Relaxed Way to Travel", "不只是包车，更是一路省心的旅行")} cards={[
      { icon: "note", title: T("The Little Details Matter", "小细节，少一点旅途麻烦"), lines: [T("From clear pickup instructions to practical travel needs, we help prepare the details before you get in.", "从清晰的接送点到旅途中的实际需求，我们提前沟通准备，减少临时麻烦。"), T("Need water, charging access or a child seat? Tell us in advance so we can confirm what's available.", "需要饮用水、充电设备或儿童座椅？提前告诉我们，以便确认安排。")] },
      { icon: "party", title: T("Room for Everyone", "一家人同行，也能从容舒适"), lines: [T("Parents, kids and suitcases all matter. We check passenger numbers, luggage space and suitable vehicle options before confirmation.", "爸妈坐得舒适，孩子有空间，行李放得下。确认前核对人数、行李与合适车型。"), T("A family trip should fit the people travelling, not just the route.", "一家人出行，节奏应该照顾每个人，而不只是赶路。")] },
      { icon: "route", title: T("Your Journey, Your Pace", "把时间留给沿途的风景"), lines: [T("Plan scenic stops, photo breaks and time to rest along your route, with the schedule agreed in advance.", "想拍照就多留一会儿，累了就安排休息；沿途停靠与用车时间提前商定。"), T("Flexible day trips and multi-day charters are designed around your plans, subject to road and safety conditions.", "一日游与多日包车可按需求规划，具体以路况、安全和约定行程为准。")] },
      { icon: "person", title: T("Local Knowledge, Less Hassle", "熟悉云南的路，也懂旅途的细节"), lines: [T("Local drivers know practical routes and pickup points, and may suggest stops or places to eat along the way.", "当地司机熟悉常走路线与接送点，也可根据经验提供沿途停靠或用餐建议。"), T("We coordinate in English when needed; professional sightseeing guiding is a separate service.", "需要时由我们协助英文沟通；专业景点讲解需另行安排。")] },
    ]}>
      <a href="#driver-quote-form" data-custom-driver-quote>{T("Tell Us About Your Trip", "告诉我们你的行程")} →</a>
    </JourneyFactCards>
    <Testimonials firstReview="melissa-driver" />
    <RelatedTravelerStories locale={lang} context={{ services: ["private-driver"] }} focus="driver" limit="all" />

    <section id="multi-day-driver">
      <div className="driver-editorial-close">
        <Image src="/assets/destinations/yunnan/shaxi/shaxi-riverside-valley.webp" alt="" fill sizes="100vw" />
        <div className="journey-hero-shade" />
        <div className="shell driver-editorial-close-inner"><div className="driver-editorial-close-copy">
          <p className="kicker">{T("CUSTOM & MULTI-DAY PRIVATE DRIVERS", "定制与多日私人包车")}</p>
          <h2 className="journey-final-title">{T("Your Route. Your Pace. Your Private Driver.", "你的路线，你的节奏，专属司机。")}</h2>
          <p>{T("Planning a multi-day journey across Yunnan? Whether you're exploring ancient towns, mountain villages or scenic routes between Dali, Lijiang and Shangri-La, we'll arrange a private vehicle and local driver around your itinerary.", "计划开启一段云南多日之旅？无论是探访古镇、山村，还是游览大理、丽江与香格里拉之间的风景路线，我们都将根据你的行程安排专属车辆与当地司机。")}</p>
          <p><strong>{T("Multi-day private drivers from US$150 per vehicle per day", "多日私人包车 US$150/车/天 起")}</strong></p>
          <div className="driver-editorial-actions">
            <a className="button button-blue" href="#driver-quote-form" data-custom-driver-quote>{T("Get a Custom Driver Quote", "获取定制包车报价")} <span aria-hidden="true">→</span></a>
            <a className="button button-outline-light" href={whatsapp} target="_blank" rel="noopener noreferrer">{T("Chat on WhatsApp", "WhatsApp 咨询")}</a>
          </div>
        </div></div>
      </div>
    </section>


    {liveVerificationLink ? <section className="driver-section driver-section-soft" id="stripe-live-test-product">
      <div className="shell">
        <div className="driver-section-head">
          <p className="kicker">STRIPE LIVE · PAYMENT VERIFICATION</p>
          <h2>{T("Test Payment — US$1", "支付测试产品 — US$1")}</h2>
          <p>{T("A separate checkout product for testing real payment processing. No transport, tour or booking is included.", "用于验证真实 Stripe 收款的独立测试产品，不包含包车、旅游服务或有效预订。")}</p>
        </div>
        <div className="driver-list-card" style={{ maxWidth: 560 }}>
          <h3>{T("US$1 Live Payment Test", "US$1 生产环境支付测试")}</h3>
          <p>{T("Amount charged: US$1.00 (real card charge). This is not Stripe sandbox mode and test card numbers will not work.", "实扣金额：US$1.00。此为 Stripe 生产环境真实扣款，不能使用沙盒测试卡号。")}</p>
          <p>{T("Only pay if you intend to verify this checkout. Any refund must be processed separately; paying does not create an order.", "仅在需要验证收款时支付；退款需另行处理，付款不会生成包车订单。")}</p>
          <a className="button button-blue" href={liveVerificationLink} target="_blank" rel="noopener noreferrer nofollow">
            {T("Pay US$1 to Test Stripe", "支付 US$1 测试 Stripe")}
          </a>
        </div>
      </div>
    </section> : null}

    <section className="driver-section driver-section-soft" id="inclusions">
      <div className="shell">
        {heading("04 / SERVICE DETAILS","What the Service Includes","服务包含与不包含", "All-inclusive driver rates: car, driver, fuel, tolls and parking; no hidden charges on agreed routes. Airport/station transfers use separate terms.", "跨城与市区包车一价全包：车、司机、油费、高速费、停车费，约定路线无隐藏费用；机场及车站接送单独核价。")}
        <div className="driver-inclusions-grid">
          <div className="driver-list-card"><h3>{T("Included","通常包含")}</h3><ul>{included.map(x=><li key={x}>{x}</li>)}</ul></div>
          <div className="driver-list-card"><h3>{T("Not Included","通常不包含")}</h3><ul>{excluded.map(x=><li key={x}>{x}</li>)}</ul></div>
        </div>
        <p className="driver-detail-note">{T("For agreed full-day hire only: overtime beyond the first 30 complimentary minutes is US$15 per started hour, subject to driver availability and route approval. Your written quote takes precedence.", "仅适用于已确认的一日包车：经约定的免费延时30分钟之后，每开始1小时加收 US$15，需事先取得司机和运营方同意；具体以书面报价为准。")}</p>
      </div>
    </section>

    <section className="driver-section" id="vehicles">
      <div className="shell">
        {heading("05 / VEHICLE & LUGGAGE","How to Choose a Vehicle","如何选择车辆", "Five-seat and seven-seat USD prices are shown for standard routes. Seven-seat adds about US$23 on direct transfers and US$30 on scenic routes or per day on day/multi-day hire. Request a quote for larger vehicles.", "5座与7座标准路线均显示美元价格，7座直达路线增加约 US$23，途经景点路线增加约 US$30，一日／多日包车每天加约 US$30；更大车型请询价。")}
        <DriverVehicleGallery zh={zh} />
      </div>
    </section>

    <section className="driver-section driver-section-soft" id="english-support">
      <div className="shell driver-support-grid">
        <div><p className="kicker">06 / PEOPLE & COMMUNICATION</p><h2>{T("Your Driver and English-language Support","你的司机与英文沟通支持")}</h2><p>{T("Your local driver handles safe transport, agreed pickups and the confirmed driving route. Many drivers speak limited English and do not provide professional sightseeing commentary.", "当地司机负责安全驾驶、约定接送与行驶路线；部分司机英文有限，也不默认提供专业景区讲解。")}</p><p>{T("Hidden China Travel helps coordinate pickup details, hotel locations and route communication in English via WhatsApp. An English-speaking guide can be quoted separately.", "Hidden China Travel 通过 WhatsApp 协助以英文沟通接送地点、酒店和路线；如需专业英文导游，可以另行询价。")}</p></div>
        <div className="driver-support-card"><span className="driver-index">01</span><h3>{T("Local driver","当地司机")}</h3><p>{T("Driving, pickup and the agreed route.", "负责车辆接送与确认的路线。")}</p><span className="driver-index">02</span><h3>{T("Hidden China Travel","Hidden China Travel")}</h3><p>{T("English-language help with coordination.", "负责英文沟通与协调支持。")}</p><span className="driver-index">03</span><h3>{T("Optional licensed guide","可选持证导游")}</h3><p>{T("Sightseeing explanations by separate quotation.", "景区文化讲解需另外报价。")}</p></div>
      </div>
    </section>

    <section className="driver-section" id="service-areas">
      <div className="shell">
        {heading("07 / SERVICE AREAS","Private Driver Services Across Yunnan","云南私人包车覆盖地区", "From classic routes to lesser-known Yunnan destinations, private driving is available across the province.", "从热门城市到未列出的云南省内目的地，均可提供私人包车服务，具体路线按道路和车源确认。")}
        <div className="driver-area-grid">{coverage.map(item=><article className="driver-area-card" key={item.name}><div><Image src={item.img} alt={item.name} fill sizes="(max-width:600px) 100vw, 25vw" /></div><h3>{item.name}</h3><p>{item.detail}</p></article>)}</div>
        <p className="driver-detail-note">{T("Want to visit Tiger Leaping Gorge on the way to Shangri-La? Choose the scenic transfer below or send us your stops and pickup details for a quote.", "想从丽江途经虎跳峡前往香格里拉？可选择含虎跳峡停靠的跨城包车，或提交接送地点和停留需求获取报价。")} <a href="#standard-transfers">{T("View private driver options", "查看包车路线和价格")} →</a></p>
      </div>
    </section>

    <section className="driver-section driver-section-soft driver-seo-guides" id="private-driver-route-guides">
      <div className="shell">
        {heading("POPULAR PRIVATE DRIVER ROUTES","Popular Yunnan Private Driver Routes","热门云南私人包车路线",
          "Choose a private transfer with hotel pickup, suitable luggage space and optional agreed sightseeing stops. View vehicle prices or request a tailored route.",
          "从酒店接送、适合人数与行李的车型，到提前商定的沿途停靠，选择合适的云南包车路线并查看价格或咨询定制安排。")}
        <div className="driver-seo-guide-grid">
          <article className="driver-list-card">
            <div className="driver-seo-guide-media"><Image src="/assets/blog/yunnan-private-driver/dali-lijiang.webp" alt="Dali–Lijiang private transfer route in Yunnan" fill sizes="(max-width: 680px) 100vw, (max-width: 1200px) 48vw, 530px" loading="lazy" /></div>
            
            <h3>{T("Dali ↔ Lijiang Private Transfer","大理 ⇄ 丽江私人接送")}</h3>
            <p>{T("Direct hotel-to-hotel transfers in either direction, with a private five- or seven-seat vehicle. Confirm your pickup and drop-off before payment.", "支持双向酒店接送，提供5座或7座私人车辆。付款前请核对接送地点及车型。")}</p>
            <a href="#standard-transfers">{T("See transfer prices & book","查看接送价格并预订")} →</a>
          </article>
          <article className="driver-list-card">
            <div className="driver-seo-guide-media"><Image src="/assets/blog/yunnan-private-driver/dali-shaxi.webp" alt="Shaxi Ancient Town traditional square in Yunnan" fill sizes="(max-width: 680px) 100vw, (max-width: 1200px) 48vw, 530px" loading="lazy" /></div>
            
            <h3>{T("Dali → Shaxi → Lijiang Scenic Transfer","大理 → 沙溪 → 丽江包车")}</h3>
            <p>{T("Travel from Dali to Lijiang with a planned stop in Shaxi Ancient Town. Your driver carries your luggage while you explore the old town.", "从大理前往丽江，中途提前约定沙溪古镇停靠；行李随车，游览时间提前确认。")}</p>
            <a href="#standard-transfers">{T("See scenic transfer prices","查看途经沙溪包车价格")} →</a>
          </article>
          <article className="driver-list-card">
            <div className="driver-seo-guide-media"><Image src="/assets/blog/yunnan-private-driver/lijiang-shangri-la.webp" alt="Shangri-La landscape in Yunnan" fill sizes="(max-width: 680px) 100vw, (max-width: 1200px) 48vw, 530px" loading="lazy" /></div>
            
            <h3>{T("Lijiang ↔ Shangri-La Private Transfer","丽江 ⇄ 香格里拉私人接送")}</h3>
            <p>{T("Private door-to-door transfers between Lijiang and Shangri-La. Choose a direct journey or enquire about a scenic stop on the way.", "丽江与香格里拉之间提供酒店到酒店私人接送；可选择直达，或询问沿途观景停靠方案。")}</p>
            <a href="#standard-transfers">{T("See private transfer prices","查看私人接送价格")} →</a>
          </article>
          <article className="driver-list-card">
            <div className="driver-seo-guide-media"><Image src="/assets/blog/yunnan-private-driver/lijiang-tiger-leaping-gorge.webp" alt="Tiger Leaping Gorge canyon in Yunnan" fill sizes="(max-width: 680px) 100vw, (max-width: 1200px) 48vw, 530px" loading="lazy" /></div>
            
            <h3>{T("Lijiang → Tiger Leaping Gorge → Shangri-La","丽江 → 虎跳峡 → 香格里拉")}</h3>
            <p>{T("One-way scenic transfer with an agreed Upper Tiger Leaping Gorge visit. Stop duration and access are confirmed before the journey.", "丽江出发，途经上虎跳峡观景后前往香格里拉。停留时间和景区开放情况需提前确认。")}</p>
            <a href="#standard-transfers">{T("Check scenic transfer & book","查看观景接送并预订")} →</a>
          </article>
        </div>
        <p className="driver-detail-note">{T("Prices are per vehicle for the agreed route. Choose a priced service to pay online or send your travel details for a custom quote. Sightseeing tickets, meals and unplanned detours are not included.", "标准路线按车报价，可选择产品在线支付，或提交需求获取定制报价。门票、餐饮及临时改线不包含在约定车费内。")} <a href="#standard-transfers">{T("See routes and prices","查看路线与价格")} →</a></p>
      </div>
    </section>

    <section className="driver-section driver-section-soft journey-support-flow driver-process" id="booking-process">
      <div className="shell journey-section-layout">
        <header className="driver-flow-heading"><p className="kicker">08 / HOW BOOKING WORKS</p><h2>{T("From Route to Confirmed Pickup","从选线路到司机接送")}</h2><p>{T("Choose your service, pay securely, then connect with Joy to confirm your driver and pickup details.","选好服务、安全付款后，与 Joy 联系确认司机和接送安排。")}</p></header>
        <div className="journey-support-grid">{[
          [T("Choose a service","选服务"),T("Pick a standard transfer or describe your custom route.","选择标准接送，或发送定制路线。")],
          [T("Share your date","提交日期"),T("Tell us pickup, drop-off, passengers and luggage.","提供接送点、人数和行李情况。")],
          [T("Review USD price","核对美元价格"),T("Review the displayed standard-route total, or request a written quote for custom routes.","核对标准产品显示的美元价格；定制路线先获得书面报价。")],
          [T("Pay securely online","安全在线付款"),T("Pay the full amount or 20% multi-day deposit securely via Stripe.","通过 Stripe 安全支付全款，或多日包车20%定金。")],
          [T("Connect & confirm pickup","联系确认接送"),T("After payment, Our travel team will contact you. You can also message us on WhatsApp or WeChat with your order number. We’ll confirm your driver and pickup details.","付款后 我们的旅行顾问会联系你；你也可以主动加 WhatsApp 或微信并提供订单号，我们将确认司机与接送安排。")]
        ].map(([h,p],i)=><article key={h}><span>{String(i+1).padStart(2,"0")}</span><h3>{h}</h3><p>{p}</p></article>)}</div>
        <p className="driver-detail-note driver-flow-note">{T("Custom enquiries are free. For priced standard routes, Stripe collects the listed full amount or the 20% multi-day deposit before vehicle allocation; if we cannot provide the service, your payment is refunded.","定制路线询价免费。标准路线选择后，Stripe 收取显示的全款或多日包车20%定金，随后确认车源；如无法提供服务将退款。")}</p>
      </div>
    </section>

    <section className="driver-section" id="payment-policy">
      <div className="shell">
        {heading("09 / TERMS & PAYMENT","Payment and Cancellation Policy","付款与取消政策", "Driver-only service terms are separate from multi-day tour packages and are confirmed before payment.", "本页单独包车服务条款与多日旅游套餐不同，具体在付款前书面确认。")}
        <div className="driver-terms-grid">
          <article><h3>{T("Payment","付款")}</h3><p>{T("Priced intercity transfers and day trips are paid in full at checkout. Multi-day private-driver products take a 20% deposit at checkout; the remaining balance and due date are agreed in writing. Vehicle allocation follows payment.", "已定价跨城接送和周边一日游在线支付全款。多日包车在线支付20%定金，余款金额及截止时间以书面确认内容为准；付款后再安排确认车源。")}</p></article>
          <article><h3>{T("Cancellation","取消")}</h3><p>{T("Your written quote states the cancellation and refund terms for the agreed payment type before you pay.", "付款前，书面报价会列明对应付款方式的取消、改期和退款条件。")}</p></article>
          <article><h3>{T("Operator cannot provide the car","经营方无法派车")}</h3><p>{T("If the licensed operator cannot confirm or provide the booked vehicle, all payments collected for the unavailable service are refunded in full.", "如果持证经营方无法确认或提供已预订车辆，应全额退回该服务所收款项。")}</p></article>
        </div>
        <p className="driver-detail-note">{T("Example only: for a US$540 multi-day service with a US$108 deposit, a late cancellation fee of 30% of the deposit is US$32.40, leaving a US$75.60 deposit refund.", "举例说明：若多日包车总价 US$540、20%定金 US$108，假如约定的临近取消费用为定金30%，则扣 US$32.40、退 US$75.60。")}</p>
        <p className="driver-detail-note"><Link href="/private-yunnan-tours">{T("Need hotels, guides and a complete itinerary? Explore our private Yunnan tours.","需要包含酒店、向导和完整行程？查看云南私人定制游。")}</Link></p>
        <p className="driver-operator-note">{T("Contracts and payments are handled by", "旅游合同及收款由持证经营方负责：")} <strong>{zh ? licensedOperator.nameZh : licensedOperator.nameEn}</strong> · {T("Licence", "许可证")} {licensedOperator.permitNumber}. <Link href="/licensed-operator">{T("View operator details", "查看资质信息")}</Link>.</p>
      </div>
    </section>

    <section className="driver-section driver-faq journey-faq" id="driver-faq">
      <div className="narrow">
        {heading("10 / YOUR QUESTIONS","Private Driver FAQs","云南包车常见问题", "Practical answers before you send an enquiry.", "提交需求前，先看看常见的路线与费用问题。")}
        {questions.map(x=><details key={x.question}><summary>{x.question}<span aria-hidden="true">+</span></summary><p>{x.answer}</p></details>)}
      </div>
    </section>

    <section id="custom-quote">
      <div className="driver-editorial-close">
        <Image src="/assets/destinations/yunnan/lijiang-shangri-la/yangtze-first-bend-shigu.webp" alt="" fill sizes="100vw" />
        <div className="journey-hero-shade" />
        <div className="shell driver-editorial-close-inner"><div className="driver-editorial-close-copy">
          <h2 className="journey-final-title">{T("Ready to Arrange Your Yunnan Private Driver?", "准备安排云南私人包车了吗？")}</h2>
          <p>{T("Share your route, travel dates and group size. We’ll check availability and send you a written quote.", "告诉我们你的路线、日期和人数，我们会核实车源并提供书面报价。")}</p>
          <div className="driver-editorial-actions">
            <a className="button button-blue" href="#driver-quote-form">{T("Get a Custom Quote", "获取定制报价")} <span aria-hidden="true">→</span></a>
            <a className="button button-outline-light" href={whatsapp} target="_blank" rel="noopener noreferrer">{T("Chat on WhatsApp", "WhatsApp 咨询")}</a>
          </div>
        </div></div>
      </div>
    </section>
    <ContentFooter reviewsInPage />
    <JsonLd data={{
      "@context":"https://schema.org",
      "@graph":[
        {"@type":"WebPage",name:T("Yunnan Private Driver and Car Service","云南私人包车与司机服务"),url:localeUrl(lang,"/yunnan-private-driver"),inLanguage:zh?"zh-Hans":"en"},
        {"@type":"Service",name:T("Private car with driver in Yunnan","云南私人包车服务"),serviceType:"Private vehicle with local driver",areaServed:[{"@type":"Place",name:"Yunnan, China"}],provider:{"@type":"TravelAgency",name:licensedOperator.nameEn}},
        {"@type":"FAQPage",mainEntity:questions.map(x=>({"@type":"Question",name:x.question,acceptedAnswer:{"@type":"Answer",text:x.answer}}))}
      ]
    }} />
  </main>;
}
