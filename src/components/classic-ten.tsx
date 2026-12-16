import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import type { Journey } from "@/lib/journeys";
import type { LocaleAlternate } from "@/lib/i18n-seo";
import { SiteHeader } from "./site-header";
import { JourneyHero } from "./journey-landing";
import { ContentFooter } from "./content-footer";
import { MobileCtaBar } from "./mobile-cta-bar";
import { QuickAsk } from "./quick-ask";
import { Testimonials } from "./testimonials";
import { breadcrumbList } from "./json-ld";
import s from "./classic-ten.module.css";

function Photo({src,alt}:{src:string;alt:string}) {
  return <div className={s.photo}><Image src={src} alt={alt} fill unoptimized sizes="(max-width:760px) 100vw, 620px" /></div>;
}

export function ClassicTen({journey, alternate}:{journey:Journey;alternate?:LocaleAlternate}) {
  const zh = useLocale() === "zh";
  const tr = (en:string,cn:string) => zh ? cn : en;
  const mobile = useTranslations("mobileCta");
  const f = journey.frontmatter;
  const source = "/journeys/"+journey.slug;
  const ask = tr("Get a tailored quote","获取专属报价");
  const whatsapp = buildWhatsAppMessageUrl(tr(
    "Hi Hidden China Travel, I’m interested in the 10-Day Classic Yunnan Tour from Kunming to Shangri-La, including a night in Shaxi.\nDates: \nTravelers: \nHotel preferences: \nEnglish guide needed: \nReturn to Kunming: ",
    "您好，我想咨询昆明出发、沙溪住一晚、香格里拉结束的10天经典云南私人游。\n日期：\n人数：\n住宿偏好：\n是否需要英文导游：\n是否返回昆明："));
  const stays = [
    [tr("Kunming","昆明"),1,tr("A central hotel for an evening near Green Lake.","建议住市中心，傍晚方便到翠湖散步。")],
    [tr("Dali","大理"),2,tr("Choose old town lanes for dinner or the lakeshore for morning views.","喜欢逛街吃饭可选古城附近，想清晨看海可选洱海边。")],
    [tr("Shaxi","沙溪"),1,tr("A courtyard inn within walking distance of Sideng Square. Ask for a ground-floor room if needed.","建议住步行能到寺登街的庭院客栈，需要一楼房间可提前说明。")],
    [tr("Lijiang","丽江"),2,tr("A Naxi-style inn near the edge of the old town for easier pickups.","建议选古城边的纳西风格客栈，方便早晨乘车去雪山。")],
    [tr("Shangri-La","香格里拉"),3,tr("A Tibetan-style hotel near Dukezong. Ask about room heating for cooler nights.","建议选独克宗附近的藏式酒店，天冷时可先确认客房供暖。")]
  ] as const;
  const stops = [[340,352],[119,302],[119,222],[191,154],[88,37]] as const;
  const modes = tr("Private transfer|Private car + high-speed train|Car and village walks|Private car + evening on foot|Private car + stone steps|Car, park shuttle and cable car|Car + gorge viewpoint|Car + monastery steps|Park shuttle and boardwalks|Private transfer","专车接机|专车与高铁|专车与村落步行|专车与古镇漫步|专车与石阶步行|专车、景区车与索道|专车与峡谷观景|专车与寺院台阶|景区车与栈道步行|专车送机或送站").split("|");
  const comparison = [
    ["6",tr("First Encounter","初见云南"),tr("Dali, Shaxi and Lijiang. Finish in Lijiang and skip the highlands.","大理、沙溪、丽江，丽江结束，不去香格里拉。"),"/journeys/kunming-dali-shaxi-lijiang-6-days"],
    ["8",tr("The Essence of Yunnan","云南精华"),tr("Visit the gorge and Shangri-La, then return to Kunming. No night in Shaxi.","游虎跳峡与香格里拉，返回昆明，不在沙溪留宿。"),"/journeys/kunming-dali-lijiang-shangri-la-private-tour"],
    ["10",tr("Classic Yunnan","经典云南"),tr("Stay in Shaxi and spend three nights in Shangri-La. Depart from there.","沙溪住一晚，香格里拉住三晚，从香格里拉离开。"),"#itinerary"]
  ];
  const schema = {"@context":"https://schema.org","@graph":[
    {"@type":"TouristTrip",name:f.title,description:f.metaDescription,image:"https://hiddenchinatravel.com"+f.coverImage,itinerary:{"@type":"ItemList",itemListElement:f.itinerary.map((day,i)=>({"@type":"ListItem",position:i+1,name:day.title,description:day.description}))}},
    breadcrumbList([{name:tr("Home","首页"),href:"/"},{name:tr("Yunnan Tour Packages","云南旅游套餐"),href:"/yunnan-tour-packages"},{name:f.title,href:source}])
  ]};
  return <main className={"journey-page "+s.root}>
    <SiteHeader alternate={alternate} cta={{href:"#ask-joy",mailHref:"#ask-joy",label:ask,location:"header_journey_price"}} />
    <JourneyHero title={f.title} name={f.shortTitle} eyebrow={f.heroEyebrow || f.duration} image={f.coverImage} imageAlt={f.coverAlt || f.title}
      description={f.heroDescription || f.excerpt} primary={{href:"#itinerary",label:tr("Explore the 10 days","查看每日行程")}} secondary={{href:"#ask-joy",label:ask}}
      includes={f.heroIncludes} chat={{href:whatsapp,label:tr("Ask on WhatsApp","通过 WhatsApp 咨询")}} note={f.heroNote || ""}/>
    <nav className={s.nav} aria-label={tr("On this page","本页导航")}>{[["route",tr("Route","路线")],["itinerary",tr("Itinerary","行程")],["shaxi",tr("Shaxi","沙溪")],["stays",tr("Stays","住宿")],["details",tr("Pricing","费用")],["faq",tr("FAQs","问答")],["compare",tr("Compare","对比")]].map(([id,label])=><a key={id} href={"#"+id}>{label}</a>)}</nav>
    <section id="route" className={s.split}>
      <div><span className={s.label}>{f.duration}</span><h2>{f.overviewTitle}</h2><p>{f.overviewDescription}</p>
      <p><strong>{tr("Start in Kunming. Finish in Shangri-La.","昆明出发，香格里拉结束。")}</strong> {tr("On day 2, drive out to the Stone Forest and back to Kunming for the train to Dali. From Dali, travel north by private car.","第2天专车往返昆明和石林，回昆明后乘高铁到大理，再从大理乘专车一路北上。")}</p>
      <p>{tr("The main transfer day comes early. Two nights in Dali and two in Lijiang give you a full day in each. In Shangri-La, three nights leave separate days for Songzanlin and Pudacuo.","转场最紧凑的一天在行程前段。大理和丽江各住两晚，各有一个完整游览日。香格里拉连住三晚，松赞林寺和普达措分开两天游览。")}</p>
      <a className={s.more} href="#details">{tr("How your quote is calculated","了解报价方式")} →</a></div>
      <figure className={s.map}>
        <svg viewBox="0 0 480 455" role="img" aria-label={f.route}>
          <path d="M340 352L423 408M119 302L119 222L191 154L124 96L88 37" fill="none" stroke="#286050" strokeWidth="4"/>
          <path d="M340 352Q245 372 119 302" fill="none" stroke="#97552f" strokeWidth="4" strokeDasharray="9 6"/>
          {stops.map(([x,y],i)=><g key={x+"-"+y}><circle cx={x} cy={y} r="16" fill="#164b41"/><text x={x} y={y+6} fill="white" textAnchor="middle">{i+1}</text><text x={x+23} y={y+6}>{stays[i][0]}</text></g>)}
          <circle cx="124" cy="96" r="6"/><text x="142" y="100">{tr("Tiger Leaping Gorge","虎跳峡")}</text>
          <circle cx="423" cy="408" r="6"/><text textAnchor="end" x="409" y="415">{tr("Stone Forest","石林")}</text>
          <text x="145" y="390" fill="#87431d">{tr("Train to Dali","高铁至大理")}</text>
          <text x="432" y="46">↑ N</text>
        </svg>
        <figcaption>{tr("Overnight stops in order · Dashed line indicates rail · Not to scale","数字为住宿顺序 · 虚线为高铁 · 路线示意图，非等比例")}</figcaption>
      </figure>
    </section>
    <section id="itinerary" className={s.block}>
      <span className={s.label}>{tr("DAY BY DAY","每日行程")}</span><h2>{f.itineraryHeading}</h2><p>{tr("Select a row for photos and travel details. Day 2 has the tightest train connection.","展开各行可看照片和交通安排。第2天石林游览后需赶高铁，时间最紧凑。")}</p>
      <div className={s.columns} aria-hidden="true"><span>{tr("Day","天数")}</span><span>{tr("Route and plan","路线与游览安排")}</span><span>{tr("Overnight","住宿")}</span></div>
      {f.itinerary.map((d,i)=><details className={s.day} key={d.days}>
        <summary><strong>{d.days}</strong><span>{d.title}</span><span>{i===9 ? tr("Departure","离开") : d.meta.replace(/^(Overnight in |住宿 · )/,"")}</span></summary>
        <div className={s.body}><div><strong>{modes[i]}</strong>{d.description.split("\n\n").map(p=><p key={p}>{p}</p>)}
        {i===5 && <p>{tr("Cable cars depend on weather, operations and ticket availability. Let us know about any altitude or walking concerns when planning.","索道以天气、运营和票务情况为准。如有海拔或步行方面的顾虑，请提前告知。")}</p>}</div>
        {d.image && <Photo src={d.image} alt={d.imageAlt || d.title}/>}</div>
      </details>)}
    </section>
    <section className={s.block}>
      <span className={s.label}>{tr("DAYS 3–9","第3至9天")}</span>
      <h2>{tr("Journey highlights","沿途亮点")}</h2>
      <div className={s.spread}>
        {[1,2,3,4].map(i=>{
          const x=f.experiences[i];
          return <article key={x.title}>
            <h3>{x.title}</h3><p>{x.description}</p>
            <Photo src={x.image} alt={x.imageAlt || x.title}/>
          </article>;
        })}
      </div>
    </section>
    <section id="shaxi" className={s.shaxi}>

      <div><span className={s.label}>{tr("DAYS 4–5 · SHAXI","第4至5天 · 沙溪")}</span><h2>{tr("An evening and a morning in Shaxi","在沙溪，留一个傍晚和一个清晨")}</h2>
      <p>{tr("By late afternoon you could already be on the road to Lijiang. We stop for the night. Walk over Yujin Bridge, follow the river past the fields and find a small restaurant on your way back to the square.","下午本可以继续赶往丽江，我们把这一晚留在沙溪。走过玉津桥，沿河看看田野，回寺登街的路上找家小馆吃晚饭。")}</p>
      <p>{tr("In the morning, take a second look at the carved theatre across from Xingjiao Temple. There’s time for breakfast and a walk before the drive to the grottoes at Shibaoshan.","清晨再去兴教寺对面，仔细看看古戏台的木雕。吃完早餐，在街巷里转一圈，再出发去看石宝山石窟。")}</p></div>
      <div className={s.pair}>
        <figure><Photo src="/assets/blog/dali-hidden-gems-off-the-beaten-path/cover-shaxi.webp" alt={tr("Historic Shaxi","沙溪古镇")}/><figcaption>{tr("Shaxi · Tea Horse Road","沙溪 · 茶马古道")}</figcaption></figure>
        <figure><Photo src={f.experiences[0].image} alt={tr("A lane in Shaxi","沙溪街巷")}/><figcaption>{tr("A side street in the old town","古镇街角")}</figcaption></figure>
      </div>
    </section>
    <section className={s.block} id="stays"><h2>{tr("Nine nights, five places to stay","九晚住宿，五处落脚点")}</h2>
      <p>{tr("These are suggested locations. We’ll name the properties and room types in your proposal, or check pickup points for hotels you book yourself.","以下为选址建议。具体酒店与房型写入报价方案。自订酒店也可以，我们会核对接送地点。")}</p>
      <table className={s.stays}><thead><tr><th scope="col">{tr("Stay","住宿地")}</th><th scope="col">{tr("Nights","晚数")}</th><th scope="col">{tr("Where to stay","选址建议")}</th></tr></thead>
        <tbody>{stays.map(([name,n,copy])=><tr key={name}><th scope="row">{name}</th><td>{n}</td><td>{copy}</td></tr>)}</tbody>
      </table>
    </section>
    <section className={s.split}><Photo src="/assets/partners/vehicles/seven-seat-mpv-captain-seats.webp" alt={tr("Example seating in a seven-seat MPV","七座商务车座椅示例")}/>
      <div><h2>{tr("Your car, driver and guide","专车、司机与导游")}</h2><p>{tr("Tell us how many people and suitcases are travelling. We’ll suggest a vehicle that fits both and agree on meeting points where cars cannot enter the old towns.","请告诉我们人数和行李件数，我们据此推荐车型。古镇内车辆不能通行的路段会提前约好会合点。")}</p>
      <p>{tr("Your driver handles transport. Most drivers speak Chinese. If you’d like an English-speaking guide for the Stone Forest, the villages or Songzanlin, ask for those days to be priced separately. English support is also available online.","司机负责交通，多数司机说中文。石林、村落或松赞林寺等地可按天加订英文导游，单独报价。旅途中也有英文在线客服。")}</p></div>
    </section>
    <section id="details" className={s.cost}><div className={s.block}>
      <span className={s.label}>{tr("PRIVATE TOUR · PRICE ON REQUEST","私人行程 · 按需报价")}</span>
      <h2>{tr("What goes into your quote?","报价会列出哪些费用？")}</h2>
      <p>{tr("We calculate the total for your group using your dates, room needs and guide preferences. The written proposal identifies each included service and any extra charges before you book.","根据日期、人数、房间需求和导游安排核算整团总价。预订前，书面方案会列明包含的服务和需要另付的费用。")}</p>
      <div className={s.three}>{[
        [tr("Transport","交通"),tr("Ask for private transfers and sightseeing drives, the Kunming–Dali train and agency service fees to be itemized. We confirm the vehicle and train class with you.","报价可逐项列明接送、观光用车、昆明至大理高铁及旅行社服务费。车型与座席需确认。")],
        [tr("Your choices","按需选择"),tr("Choose hotels or book your own. Tell us which entrance tickets, cable cars, workshops and guiding days to arrange. Workshops require host confirmation.","酒店可代订或自订。景区门票、索道、手工体验和导游请按需选择，体验须待接待方确认。")],
        [tr("Budget separately","另计预算"),tr("Allow for flights, meals, personal purchases and onward travel from Shangri-La unless listed in your quote. A return to Kunming can be added.","机票、餐饮、个人消费及香格里拉之后的交通请另留预算，书面报价注明包含的除外。可加订返昆明交通。")]
      ].map(([h,p])=><article key={h}><h3>{h}</h3><p>{p}</p></article>)}</div>
      <a className="button button-primary" href="#ask-joy">{ask}</a>
    </div></section>
    <Testimonials />
    <section id="faq" className={s.block}><h2>{tr("Before you book","预订前常见问题")}</h2>
      {f.faqs.map(x=><details key={x.question} className={s.faq}><summary>{x.question}</summary><p>{x.answer}</p></details>)}
    </section>
    <section id="compare" className={s.block}><h2>{tr("Which route fits your trip?","哪条路线更适合你？")}</h2>
      <div className={s.three}>{comparison.map(([n,title,description,href])=><article key={n}><span className={s.label}>{n}{tr(" DAYS","天")}</span><h3>{title}</h3><p>{description}</p>{n==="10"?<a className={s.more} href={href}>{tr("Review this itinerary","回看本行程")} ↑</a>:<Link className={s.more} href={href}>{tr("See the itinerary","查看行程")} →</Link>}</article>)}</div>
      <Link className={s.more} href="/yunnan-tour-packages">{tr("Compare all three packages","比较三条路线")} →</Link>
    </section>
    <section className={s.cost} id="ask-joy"><div className={s.split}>
      <div><span className={s.label}>{f.shortTitle} · {f.duration}</span><h2>{ask}</h2><p>{tr("Send your travel month and group size. If you already have flights, tell us where you’ll fly home from so we can check the last day first.","告诉我们出行月份和人数。如果已订机票，请附上返程城市和时间，方便先核对最后一天的交通。")}</p></div>
      <QuickAsk source={source} sourceTitle={f.title} journeyWhatsapp={whatsapp} intent="trip" id="ten-day-enquiry" layout="embedded"/>
    </div></section>
    <MobileCtaBar whatsappHref={whatsapp} formHref="#ask-joy" whatsappLabel={mobile("whatsappLabel")} formLabel={ask} statusLabel={mobile("statusLabel")}/>
    <ContentFooter reviewsInPage journeyWhatsapp={whatsapp}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
  </main>;
}
