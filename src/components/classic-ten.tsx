
import { Testimonials } from "@/components/testimonials";
import { JsonLd } from "@/components/json-ld";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { ContentFooter } from "@/components/content-footer";
import { JourneyHero, JourneyFactCards, JourneySectionNav } from "@/components/journey-landing";

import { JourneyTrustSection } from "./journey-trust-section";
import { licensedOperator } from "@/lib/journey-trust";
import s from "./classic-ten-layout.module.css";
import { MobileCtaBar } from "@/components/mobile-cta-bar";
import { PreviewEnquiryForm } from "@/components/preview-enquiry-form";
import { PaymentTrust } from "@/components/payment-trust";
import { useLocale } from "next-intl";
import type { Journey } from "@/lib/journeys";
import type { LocaleAlternate } from "@/lib/i18n-seo";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import { breadcrumbList } from "./json-ld";
import "@/app/[lang]/private-yunnan-tours/private-yunnan-tours.css";
export function ClassicTen({journey, alternate}:{journey:Journey;alternate?:LocaleAlternate}) {
  const zh = useLocale() === "zh";
  const tr = (en:string,cn:string) => zh ? cn : en;
  const lang = zh ? "zh" : "en";
  const f = journey.frontmatter;
  const source = "/journeys/"+journey.slug;
  const ask = tr("Get My Personalized Quote","获取我的专属报价");
  const whatsapp = buildWhatsAppMessageUrl(tr(
    "Hi Hidden China Travel, I’m interested in the 10-Day Classic Yunnan Tour from Kunming to Shangri-La, including a night in Shaxi.\nDates: \nTravelers: \nHotel preferences: \nEnglish guide needed: \nReturn to Kunming: ",
    "您好，我想咨询昆明出发、沙溪住一晚、香格里拉结束的10天经典云南私人游。\n日期：\n人数：\n住宿偏好：\n是否需要英文导游：\n是否返回昆明："));

  const price="US$"+f.fromPrice.toLocaleString("en-US");
  const from=tr("From "+price+" per person","每人 "+price+" 起");
  const basis=tr("Based on two adults sharing one room. Your dates, hotels and confirmed services determine the final price.","按两位成人同住一间房计算。实际价格取决于出行日期、酒店和确认的服务。");
  const stops = [[340,352],[119,302],[119,222],[191,154],[88,37]];
  const stays=f.route.split(" → ");
  const mode=tr("Airport transfer|Private car and high-speed train|Car and village walks|Car and old town walk|Car and stone steps|Car, shuttle and cable car|Car and gorge viewpoint|Car and monastery steps|Park shuttle and boardwalk|Airport or station transfer","专车接机|专车与高铁|专车与村落漫步|专车与古镇漫步|专车与石阶步行|专车、景区车与索道|专车与峡谷观景|专车与寺院台阶|景区车与栈道步行|送机或送站").split("|");
  const cta=ask;
  const faqs=f.faqs.map(x=>[x.question,x.answer]);
  const days=f.itinerary;
  const schema = {"@context":"https://schema.org","@graph":[
    {"@type":"TouristTrip",name:f.title,offers:{"@type":"Offer",price:f.fromPrice,priceCurrency:f.currency,description:from+" · "+basis},description:f.metaDescription,image:"https://hiddenchinatravel.com"+f.coverImage,itinerary:{"@type":"ItemList",itemListElement:f.itinerary.map((day,i)=>({"@type":"ListItem",position:i+1,name:day.title,description:day.description}))}},
    breadcrumbList([{name:tr("Home","首页"),href:"/"},{name:tr("Yunnan Tour Packages","云南旅游套餐"),href:"/yunnan-tour-packages"},{name:f.title,href:source}])
  ]};

  return <main className="tailor-preview">
    <SiteHeader alternate={alternate} cta={{ href: "#plan-form", label: cta }} />
    <JourneyHero title={f.title} eyebrow={tr("CLASSIC PRIVATE TOURS","经典私人游")} image="/home/hero.webp" imageAlt={tr("Jade Dragon Snow Mountain","玉龙雪山")} description={f.heroDescription || f.excerpt} primary={{href:"#plan-form",label:cta}} secondary={{href:"#itinerary",label:tr("View the itinerary","查看每日行程")}} price={from} note={basis}/>
    <div className="payment-trust-band"><div className={"shell "+s.assurance}>
      <Link href="/licensed-operator">{tr("Licensed operator","持牌旅行社")}</Link><span>{tr("Private group","独立成团")}</span><span>{tr("No shopping stops","无购物")}</span><Link href="/booking">{tr("20% deposit","20%定金")}</Link>
    </div></div>
    <JourneyFactCards id="glance" title={tr("At a glance","旅行亮点")} cards={[
      { icon:"calendar", title:tr("10 days, 9 nights","10天9晚"), lines:[tr("Five overnight stops","五处住宿地"),f.route] },
      { icon:"route", title:tr("Just your group","私人出行"), lines:[tr("Private car and high-speed rail","专车与高铁"),tr("No shopping stops or shared departures.","独立成团，全程无购物安排。")] },
      { icon:"star", title:tr("One night in Shaxi","沙溪住一晚"), lines:[tr("Two full days in Shangri-La","香格里拉两个整天"),tr("Visit Songzanlin and Pudacuo on separate days.","松赞林寺和普达措各留一天。")] },
      { icon:"note", title:tr("Tailored quote","单独报价"), lines:[tr("English guide on request","英文导游按需安排"),tr("Based on dates, rooms, party size and guiding days.","根据出行日期、房间数、人数和导游天数核价。")] },
    ]} action={{href:"#plan-form",label:tr("Get My Route & Price","获取我的专属路线与报价")}} />
    <JourneySectionNav links={[
      {href:"#glance",label:tr("At a glance","旅行亮点")},
      {href:"#route-map",label:tr("Route","路线")},
      {href:"#itinerary",label:tr("Itinerary","行程")},
      {href:"#private-journey",label:tr("Hotels & transport","住宿与交通")},
      {href:"#included-excluded",label:tr("Pricing","价格")},
      {href:"#stories",label:tr("Reviews","评价")},
      {href:"#questions",label:tr("FAQ","问答")}
    ]} action={{href:"#plan-form",label:tr("Get a quote","获取报价")}} />
    <section id="route-map" className="section preview-routes"><div className="shell">
      <div className="preview-heading"><p className="kicker">{f.duration}</p><h2>{tr("Route map and daily stops","路线图与每日停留")}</h2><p>{f.heroNote}</p></div>
      <div className={s.overview}>
        <figure className={s.map}>
        <svg viewBox="0 0 480 455" role="img" aria-label={f.route}>
          <path d="M340 352L423 408M119 302L119 222L191 154L124 96L88 37" fill="none" stroke="currentColor" strokeWidth="4"/>
          <path d="M340 352Q245 372 119 302" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="9 6"/>
          {stops.map(([x,y],i)=><g key={x+"-"+y}><circle cx={x} cy={y} r="16" fill="currentColor"/><text x={x} y={y+6} fill="white" textAnchor="middle">{i+1}</text><text x={x+23} y={y+6}>{stays[i]}</text></g>)}
          <circle cx="124" cy="96" r="6"/><text x="142" y="100">{tr("Tiger Leaping Gorge","虎跳峡")}</text>
          <circle cx="423" cy="408" r="6"/><text textAnchor="end" x="409" y="415">{tr("Stone Forest","石林")}</text>
          <text x="116" y="387" fill="currentColor">{tr("Train to Dali","高铁至大理")}</text>
          <text x="432" y="46">↑ N</text>
        </svg>
        <figcaption>{tr("Overnight stops in order · Dashed line indicates rail · Not to scale","数字为住宿顺序 · 虚线为高铁 · 路线示意图，非等比例")}</figcaption>
      </figure>
        <table className={s.table}><thead><tr><th scope="col">{tr("Day","天数")}</th><th scope="col">{tr("Route & highlights","行程亮点")}</th><th scope="col">{tr("Overnight","住宿")}</th></tr></thead>
          <tbody>{days.map((d,i)=><tr key={d.days}><th scope="row">{i+1}</th><td>{d.title}</td><td>{i===9?"—":d.meta.replace(/^(Overnight in |住宿 · )/,"")}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="preview-centered">{tr("On day 2, return from the Stone Forest to Kunming for the train to Dali. Travel north by private car from there.","第2天从石林返回昆明乘高铁到大理，之后乘专车北上。")}</p>
<p className="preview-centered"><Link href="/yunnan-tour-packages">{lang === "zh" ? "比较全部云南旅游套餐 →" : "Compare all Yunnan tour packages →"}</Link></p>
    </div></section>
    <section className="section sample-itinerary-section" id="sample-itinerary" aria-labelledby="sample-itinerary-heading">
      <div className="shell">
        <div className="preview-heading">
      <p className="kicker">{tr("DAY 4 · DAY 5","第4天至第5天")}</p><h2 id="sample-itinerary-heading">{tr("Why stay overnight in Shaxi?","为什么在沙溪住一晚？")}</h2>
      <p>{f.overviewDescription}</p>
        </div>
        <div className="sample-itinerary-card">
      <div className="sample-itinerary-photo"><Image src={f.coverImage} alt={f.coverAlt || f.title} fill sizes="(max-width:760px) 100vw,45vw"/></div>
          <div className="sample-itinerary-content">
      <span className="sample-itinerary-label">{tr("SHAXI · TEA HORSE ROAD","沙溪 · 茶马古道")}</span>
      <h3>{tr("An evening and a morning in Shaxi","在沙溪，留一个傍晚和一个清晨")}</h3>
      <p>{tr("Walk over Yujin Bridge, follow the river past the fields and find a small restaurant on the way back to Sideng Square.","走过玉津桥，沿河看看田野，回寺登街的路上找家小馆吃晚饭。")}</p>
      <p className="sample-itinerary-note">{tr("The next morning, step back into Sideng Square before the shops get busy. There’s time to look closely at the old theatre and Xingjiao Temple before you leave for Shibaoshan and Lijiang.","清晨再去寺登街，趁店铺还没忙起来，仔细看看古戏台和兴教寺。之后再出发去石宝山和丽江。")}</p>
            <div className="sample-itinerary-actions">
      <a href="#itinerary" className="button button-primary">{tr("View all 10 days","查看完整10天行程")}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section className="section journey-faq" id="itinerary"><div className="narrow">
      <h2>{f.itineraryHeading}</h2><p>{f.itineraryIntro}</p>
      {days.map((day,i)=><details id={"day-"+(i+1)} key={day.days}><summary>{day.days} · {day.title}<span>+</span></summary>
        <p><strong>{day.meta}</strong> · {mode[i]}</p>
        {day.description.split("\n\n").map(p=><p key={p}>{p}</p>)}
        {i===5 && <p>{tr("Cable car access depends on weather, operations and ticket availability.","索道安排以天气、运营情况和余票为准。")}</p>}
        {day.image && <Image src={day.image} width={880} height={520} unoptimized style={{width:"100%",height:"auto"}} alt={day.imageAlt || day.title}/>}
      </details>)}
    </div></section>
    <JourneyTrustSection showCredentials={false} showMuslimFriendly={false} hotelCities={["kunming","dali","lijiang","shangri-la"]}
      kicker={tr("9 NIGHTS · 5 STOPS","9晚 · 5个住宿地")}
      heading={tr("Where you’ll stay and how you’ll travel","住宿、车辆与导游")}
      description={tr("One night in Kunming, two in Dali, one in a Shaxi courtyard inn, two in Lijiang and three in Shangri-La. We’ll confirm the hotels in writing or coordinate pickups at the hotels you book.","昆明1晚、大理2晚、沙溪庭院客栈1晚、丽江2晚、香格里拉3晚。酒店名称书面确认，也可在自订酒店安排接送。")}
      hotelTitle={tr("Sample stays along the route","沿途酒店示例")} hotelCopy={tr("Photos show examples in four cities. Your Shaxi inn near Sideng Square will be proposed separately, subject to availability.","图中为四个城市的住宿示例。沙溪寺登街附近的客栈将按房态单独推荐。")}
      vehicleTitle={tr("A vehicle for your group and luggage","按人数与行李选车")} vehicleCopy={tr("Tell us your group size and number of bags. The vehicles shown are examples. We’ll confirm access and pickup points for old town hotels.","请告知人数和行李件数，图片仅为车型参考。古镇酒店将提前确认通行和接送地点。")}/>
    <div className="shell preview-heading"><h3>{tr("Your driver and guide","司机和导游")}</h3><p>{tr("Your driver handles transport and usually speaks Chinese. English support is available online. Ask us to quote an English-speaking guide for the days you choose.","司机负责交通，通常说中文。我们提供英文在线支持，需要英文导游可按所选天数单独报价。")}</p></div>
    <section className="section preview-inclusions" id="included-excluded"><span id="quote" /><div className="shell">
      <div className="preview-heading"><p className="kicker">{f.duration}</p><h2>{tr("How much does this 10-day Yunnan tour cost?","云南10天私人游多少钱？")}</h2><h3>{from}</h3><p>{basis}</p><p>{tr("We’ll confirm each inclusion and any extra costs in writing before booking.","预订前会书面列出包含项目和需另付的费用。")}</p></div>
      <div className="preview-inclusion-grid">
      <article><span className="journey-detail-label">{tr("Services we can arrange","可代为安排")}</span><ul>{f.inclusions.map(x=><li key={x}>{x}</li>)}</ul></article>
      <article><span className="journey-detail-label">{tr("Budget separately","另计预算")}</span><ul>{f.exclusions.map(x=><li key={x}>{x}</li>)}</ul></article>
      </div>
    <p className="preview-centered"><Link href="/yunnan-private-tour-cost">{lang === "zh" ? "查看云南私人定制游预算指南：人数、酒店及导游费用 →" : "Read our Yunnan private tour cost guide: group budgets, hotels and guiding →"}</Link></p>
      <p className="preview-centered"><a className="button button-primary" href="#plan-form">{ask}</a></p>
    </div></section>
    <Testimonials firstReview="melissa-planning" />
    <section className="section preview-plan" id="local-team"><div className="shell preview-plan-grid">
      <div className="preview-plan-joy"><div className="preview-joy-photo"><Image src="/brand/founder/portrait.webp" alt="Joy Liu" fill sizes="(max-width:700px) 100vw,42vw"/></div><h2>{tr("Meet Joy Liu","认识 Joy Liu")}</h2><p>{tr("Joy founded Hidden China Travel. She and the local team help you plan the route, check connections and coordinate your trip in Yunnan.","Joy 是 Hidden China Travel 创始人。她和本地团队会一起规划路线、核对交通衔接并协调旅途安排。")}</p></div>
      <div><p className="kicker">{tr("LICENSED LOCAL OPERATOR","持牌地接旅行社")}</p><h3>{zh?licensedOperator.nameZh:licensedOperator.nameEn}</h3><p>{tr("Travel agency licence","旅行社业务经营许可证")} · {licensedOperator.permitNumber}</p><p>{tr("Check the agency name on your contract, payment instructions and receipt. All three should match the operator named here.","请核对合同、收款方和收据。三者主体应与此处列出的持牌旅行社一致。")}</p>
      <p><Link href="/licensed-operator">{tr("View agency credentials","查看旅行社资质")} →</Link></p><p><Link href="/booking">{tr("Booking and cancellation terms","预订与退改政策")} →</Link></p><p><Link href="/traveler-stories">{tr("Read traveler stories","查看旅客故事")} →</Link></p></div>
    </div></section>
    <section className="section journey-faq" id="questions"><div className="narrow"><h2>{tr("Booking and frequently asked questions","预订与常见问题")}</h2>{faqs.map(([q,a])=><details key={q}><summary>{q}<span>+</span></summary><p>{a}</p></details>)}</div></section>
    <section className="payment-trust-band"><div className="shell"><PaymentTrust locale={lang} /></div></section>
    <section className="section preview-plan" id="plan"><span id="ask-joy" /><div className="shell preview-plan-grid">
      <div className="preview-plan-joy"><p className="kicker">{f.shortTitle} · {f.duration}</p><h2>{ask}</h2><p>{tr("Tell us your dates, group size and room preferences. If you fly home from Kunming, please include the departure time.","请告诉我们出行日期、人数和房间需求。如需从昆明返程，请附上航班时间。")}</p><p>{tr("Free consultation. No payment to enquire. We use your details to reply about this trip.","免费咨询，无需付款。联系信息仅用于回复本次行程咨询。")}</p><p><Link href={whatsapp}>{tr("Chat with us on WhatsApp","通过 WhatsApp 咨询")} →</Link></p></div>
      <PreviewEnquiryForm locale={lang} journeyTitle={f.title}/>
    </div></section>
    <MobileCtaBar whatsappHref={whatsapp} formHref="#plan-form" whatsappLabel="" formLabel={ask} formOnly formCtaLocation="preview_mobile_route_price" />
    <JsonLd data={schema}/>
    <ContentFooter reviewsInPage journeyWhatsapp={whatsapp}/>
  </main>;
}