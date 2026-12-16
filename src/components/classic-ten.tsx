import { RelatedTravelerStories } from "@/components/related-traveler-stories";
import { Testimonials } from "@/components/testimonials";
import { JsonLd } from "@/components/json-ld";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { SiteHeader } from "@/components/site-header";
import { ContentFooter } from "@/components/content-footer";
import { JourneyHero, JourneyFactCards } from "@/components/journey-landing";
import { RealJourneyEvidence } from "@/components/real-journey-evidence";
import { JourneyCard } from "@/components/journey-card";
import { MobileCtaBar } from "@/components/mobile-cta-bar";
import { PreviewEnquiryForm } from "@/components/preview-enquiry-form";
import { PaymentTrust } from "@/components/payment-trust";
import { useLocale } from "next-intl";
import type { Journey } from "@/lib/journeys";
import type { LocaleAlternate } from "@/lib/i18n-seo";
import { buildWhatsAppMessageUrl } from "@/lib/whatsapp";
import { breadcrumbList } from "./json-ld";
import "@/app/[lang]/private-yunnan-tours/private-yunnan-tours.css";

const chineseCopy:Record<string,string>={
  "Get a Suggested Route & Price": "获取定制路线与报价",
  "At a glance": "旅行亮点",
  "Get My Route & Price": "获取我的专属路线与报价",
  "SEASONAL ADVICE": "云南旅行季节",
  "When to go": "什么时候来",
  "March to May and September to November are generally the most comfortable periods for classic Dali, Lijiang and Shangri-La routes.": "通常3至5月、9至11月更适合游览大理、丽江和香格里拉，整体气候较舒适。",
  "Summer is greener but wetter. Winter is quieter, with colder conditions at higher elevations.": "夏季植被葱郁但降雨较多；冬季游客相对较少，高海拔地区则更冷。",
  "Local Planning. Licensed Delivery.": "云南本地策划 · 持证旅行社履约",
  "Yunnan-rooted route planning": "来自云南的本地路线规划",
  "Route advice informed by local knowledge of seasons, travel times and the real pace between stops": "综合季节、车程和实际游览节奏提供本地路线建议",
  "Planning backed by local operations": "本地团队协调执行",
  "Joy and our travel specialists plan your route together; our licensed Yunnan operator’s team coordinates booking and delivery": "Joy 与专业旅行顾问共同协助前期路线沟通，昆明滇果果国际旅行社有限公司的持证团队负责预订与履约安排",
  "Licensed tour operator": "持证旅行社",
  "Travel contract and payment with Kunming Dianguoguo International Travel Agency Co., Ltd.": "由昆明滇果果国际旅行社有限公司签约及收款",
  "Permit L-YN-101848": "旅行社许可证 L-YN-101848",
  "Confirmed before departure": "出发前逐项确认",
  "Named hotels, guide-language choice and vehicle class agreed in writing": "书面确认酒店名称、向导语言及车辆类型",
  "Local operations team coordinates pickups and logistics": "当地团队协调接送与旅行安排",
  "Check our licensed operator": "查看旅行社资质",
  "THREE SIMPLE STEPS": "三个简单步骤",
  "How planning works": "定制流程",
  "Share the basics": "告诉我们你的需求",
  "Tell us your trip length, group size and places or experiences that interest you. Dates can follow later.": "留下大致天数、人数，以及想去的地方或想体验的活动；具体日期可以稍后补充。",
  "Receive a route and price": "收到路线与初步报价",
  "Our travel team suggests a realistic route and an initial price range based on your trip length, group size and interests.": "我们的旅行顾问会结合天数、人数及兴趣，提供合理的参考路线和初步价格范围。",
  "Adjust before booking": "预订前调整",
  "Review changes to hotels, pace and experiences before booking; any change to included services or price is confirmed in writing.": "在预订前调整酒店、节奏与体验项目，服务内容和报价变化均会书面确认。",
  "There is no payment or booking commitment when requesting an initial proposal.": "索取初步方案不需要付款，也没有预订义务。",
  "Joy, founder of Hidden China Travel": "Hidden China Travel 创始人 Joy",
  "LOCAL PLANNING, LICENSED DELIVERY": "云南本地策划 · 持证团队服务",
  "Prefer WhatsApp?": "想用 WhatsApp 沟通？",
  "Chat with our travel team →": "与旅行顾问聊聊 →",
  "CLEAR TERMS, NO SURPRISES": "条款清楚 · 预订安心",
  "Clear Booking and Payment": "预订与付款说明",
  "Review your proposal": "确认书面方案",
  "Check the written route, named hotels, inclusions, exclusions and total price before you commit.": "签约前查看路线、酒店名称、费用包含与不包含项目及总价。",
  "Sign and confirm": "签订合同并确认",
  "Sign the licensed travel agency’s contract and pay a 20% deposit to secure your vehicle and begin confirming hotels.": "与持证旅行社签订旅游合同，支付 20% 定金，用于锁定车辆并开始确认酒店。",
  "Complete the balance": "支付尾款",
  "Your signed contract controls the payment schedule, cancellation terms and refunds.": "付款安排、取消及退款均以双方签署的旅游合同为准。",
  "Frequently Asked Questions": "常见问题",
  "Your Yunnan journey starts with a conversation.": "一段云南旅程，从一次沟通开始。",
  "Tell us about your party and interests. Get a suggested route and initial price range, with no commitment to book.": "告诉我们同行人数和旅行兴趣，即可获取参考路线与初步报价，无需立即预订。",
};
export function ClassicTen({journey, alternate}:{journey:Journey;alternate?:LocaleAlternate}) {
  const zh = useLocale() === "zh";
  const tr = (en:string,cn:string) => zh ? cn : en;
  const lang = zh ? "zh" : "en";
  const f = journey.frontmatter;
  const source = "/journeys/"+journey.slug;
  const ask = tr("Get a tailored quote","获取专属报价");
  const whatsapp = buildWhatsAppMessageUrl(tr(
    "Hi Hidden China Travel, I’m interested in the 10-Day Classic Yunnan Tour from Kunming to Shangri-La, including a night in Shaxi.\nDates: \nTravelers: \nHotel preferences: \nEnglish guide needed: \nReturn to Kunming: ",
    "您好，我想咨询昆明出发、沙溪住一晚、香格里拉结束的10天经典云南私人游。\n日期：\n人数：\n住宿偏好：\n是否需要英文导游：\n是否返回昆明："));

  const L = (text: string) => lang === "zh" ? (chineseCopy[text] ?? text) : text;
  const cta=ask;
  const faqs=f.faqs.map(x=>[x.question,x.answer]);
  const days=f.itinerary;
  const schema = {"@context":"https://schema.org","@graph":[
    {"@type":"TouristTrip",name:f.title,description:f.metaDescription,image:"https://hiddenchinatravel.com"+f.coverImage,itinerary:{"@type":"ItemList",itemListElement:f.itinerary.map((day,i)=>({"@type":"ListItem",position:i+1,name:day.title,description:day.description}))}},
    breadcrumbList([{name:tr("Home","首页"),href:"/"},{name:tr("Yunnan Tour Packages","云南旅游套餐"),href:"/yunnan-tour-packages"},{name:f.title,href:source}])
  ]};

  return <main className="tailor-preview">
    <SiteHeader alternate={alternate} cta={{ href: "#plan-form", label: cta }} />
    <JourneyHero title={f.title} eyebrow={tr("CLASSIC PRIVATE TOURS","经典私人游")} image="/home/hero.webp" imageAlt={tr("Jade Dragon Snow Mountain","玉龙雪山")} description={f.heroDescription || f.excerpt} primary={{href:"#plan-form",label:cta}} secondary={{href:"#itinerary",label:tr("View the itinerary","查看每日行程")}} price={tr("10 days / 9 nights · Kunming to Shangri-La","10天9晚 · 昆明出发，香格里拉结束")} note={f.heroNote || ""}/>
    <section className="payment-trust-band"><div className="shell"><PaymentTrust locale={lang} /></div></section>
    <JourneyFactCards id="glance" title={L("At a glance")} cards={[
      { icon:"calendar", title:tr("10 days, 9 nights","10天9晚"), lines:[tr("Five overnight stops","五处住宿地"),f.route] },
      { icon:"route", title:tr("Just your group","私人出行"), lines:[tr("Private car and high-speed rail","专车与高铁"),tr("No shopping stops or shared departures.","独立成团，全程无购物安排。")] },
      { icon:"star", title:tr("One night in Shaxi","沙溪住一晚"), lines:[tr("Two full days in Shangri-La","香格里拉两个整天"),tr("Visit Songzanlin and Pudacuo on separate days.","松赞林寺和普达措各留一天。")] },
      { icon:"note", title:tr("Tailored quote","单独报价"), lines:[tr("English guide on request","英文导游按需安排"),tr("Based on dates, rooms, party size and guiding days.","根据出行日期、房间数、人数和导游天数核价。")] },
    ]} action={{href:"#plan-form",label:L("Get My Route & Price")}} />
    <section className="section preview-fit"><div className="shell preview-two">
      <article><p className="kicker">{tr("YOUR KIND OF TRIP","适合人群")}</p><h2>{tr("Who it’s for","适合谁？")}</h2><p>{tr("A first visit to Yunnan for couples, families and friends who want both the classic sights and time in the old towns.","适合初次到云南、想兼顾经典景点和古镇生活的情侣、家庭与朋友。")}</p><p>{tr("You’ll visit the upper gorge viewpoint without committing to a multi-day hike.","虎跳峡安排上虎跳观景，不需要参加多日徒步。")}</p></article>
      <article><p className="kicker">{L("SEASONAL ADVICE")}</p><h2>{L("When to go")}</h2><p>{L("March to May and September to November are generally the most comfortable periods for classic Dali, Lijiang and Shangri-La routes.")}</p><p>{L("Summer is greener but wetter. Winter is quieter, with colder conditions at higher elevations.")}</p></article>
    </div></section>
    <section className="section preview-routes" id="routes"><span id="ideas" /><span id="places" /><div className="shell"><div className="preview-heading">
      <p className="kicker">{tr("KUNMING TO SHANGRI-LA","昆明至香格里拉")}</p>
      <h2>{tr("From Erhai Lake to the Tibetan highlands","从洱海到藏地高原")}</h2><p>{f.overviewDescription}</p></div>
      <div className="journeys-card-grid preview-reused-journeys">
        <JourneyCard journey={{title:tr("Kunming, Dali and Shaxi","昆明、大理与沙溪"),destination:tr("DAYS 1–4","第1至4天"),image:f.experiences[1].image,imageAlt:f.experiences[1].title,subtitle:tr("Explore the Stone Forest, take the train to Dali and follow the west shore of Erhai.","游览石林，乘高铁到大理，沿洱海西岸走访白族村落。"),features:[tr("Xizhou market and Zhoucheng","喜洲早市与周城"),tr("An evening by Yujin Bridge","玉津桥畔的傍晚")],href:"#itinerary",ctaLabel:tr("View days 1–4","查看第1至4天")}}/>
        <JourneyCard journey={{title:tr("Lijiang and Shangri-La","丽江与香格里拉"),destination:tr("DAYS 5–10","第5至10天"),image:"/assets/destinations/yunnan/tiger-leaping.webp",imageAlt:tr("Tiger Leaping Gorge","虎跳峡"),subtitle:tr("Continue via Shibaoshan to Lijiang, then cross the gorge on the way to Shangri-La.","经石宝山前往丽江，再经虎跳峡进入香格里拉。"),features:[tr("Jade Dragon Snow Mountain and Blue Moon Valley","玉龙雪山与蓝月谷"),tr("Three nights in Shangri-La","香格里拉连住三晚")],href:"#day-5",ctaLabel:tr("View days 5–10","查看第5至10天")}}/>
      </div>
<p className="preview-centered"><Link href="/yunnan-tour-packages">{lang === "zh" ? "比较全部云南旅游套餐 →" : "Compare all Yunnan tour packages →"}</Link></p>
    <p className="preview-centered"><Link href="/yunnan-private-tour-cost">{lang === "zh" ? "查看云南私人定制游预算指南：人数、酒店及导游费用 →" : "Read our Yunnan private tour cost guide: group budgets, hotels and guiding →"}</Link></p>
    </div>
    </section>
    <section className="section sample-itinerary-section" id="sample-itinerary" aria-labelledby="sample-itinerary-heading">
      <div className="shell">
        <div className="preview-heading">
      <p className="kicker">{tr("DAY 4 · DAY 5","第4天至第5天")}</p><h2 id="sample-itinerary-heading">{tr("Why stay overnight in Shaxi?","为什么在沙溪住一晚？")}</h2>
      <p>{tr("Leave the drive to Lijiang for tomorrow.","把去丽江的车程留到明天。")}</p>
        </div>
        <div className="sample-itinerary-card">
      <div className="sample-itinerary-photo"><Image src={f.coverImage} alt={f.coverAlt || f.title} fill sizes="(max-width:760px) 100vw,45vw"/></div>
          <div className="sample-itinerary-content">
      <span className="sample-itinerary-label">{tr("SHAXI · TEA HORSE ROAD","沙溪 · 茶马古道")}</span>
      <h3>{tr("An evening and a morning in Shaxi","在沙溪，留一个傍晚和一个清晨")}</h3>
      <p>{tr("Walk over Yujin Bridge, follow the river past the fields and find a small restaurant on the way back to Sideng Square.","走过玉津桥，沿河看看田野，回寺登街的路上找家小馆吃晚饭。")}</p>
      <p className="sample-itinerary-note">{tr("After breakfast, return to the old theatre before heading to the grottoes of Shibaoshan.","早饭后再去古戏台看看，然后出发去石宝山石窟。")}</p>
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
        <p><strong>{day.meta}</strong></p>
        {day.description.split("\n\n").map(p=><p key={p}>{p}</p>)}
        {i===5 && <p>{tr("Cable car access depends on weather, operations and ticket availability.","索道安排以天气、运营情况和余票为准。")}</p>}
        {day.image && <Image src={day.image} width={880} height={520} unoptimized style={{width:"100%",height:"auto"}} alt={day.imageAlt || day.title}/>}
      </details>)}
    </div></section>
    <RealJourneyEvidence locale={lang} />
    <section className="section preview-inclusions" id="included-excluded"><span id="quote" /><div className="shell">
    <div className="preview-heading"><p className="kicker">{f.duration}</p><h2>{tr("Your private tour quote","私人行程报价")}</h2><p>{tr("We confirm the total and included services in writing before booking.","预订前书面确认总价与包含项目。")}</p></div>
      <div className="preview-inclusion-grid">
      <article><span className="journey-detail-label">{tr("Services we can arrange","可代为安排")}</span><ul>{f.inclusions.map(x=><li key={x}>{x}</li>)}</ul></article>
      <article><span className="journey-detail-label">{tr("Budget separately","另计预算")}</span><ul>{f.exclusions.map(x=><li key={x}>{x}</li>)}</ul></article>
      </div>
    <p className="preview-inclusions-note">{tr("Drivers provide transport. An English-speaking guide is quoted separately for the days you choose.","司机负责交通，英文导游按所选日期单独报价。")}</p>
    </div></section>
    <section className="section preview-custom" id="possibilities"><div className="shell"><div className="preview-heading"><p className="kicker">{f.duration}</p><h2>{tr("Where you’ll stay","沿途住宿")}</h2><p>{tr("Suggested locations only. You can book your own hotels.","以下为住宿建议，也可以自行预订酒店。")}</p></div><div className="preview-two">
      <article><h3>{tr("Nights 1–4","前4晚")}</h3><ul><li>{tr("Kunming · 1 night near Green Lake","昆明1晚 · 翠湖附近")}</li><li>{tr("Dali · 2 nights near the old town or Erhai","大理2晚 · 古城或洱海边")}</li><li>{tr("Shaxi · 1 night in a courtyard inn near Sideng Square","沙溪1晚 · 寺登街附近庭院客栈")}</li></ul></article>
      <article><h3>{tr("Nights 5–9","后5晚")}</h3><ul><li>{tr("Lijiang · 2 nights at a Naxi-style inn","丽江2晚 · 纳西风格客栈")}</li><li>{tr("Shangri-La · 3 nights near Dukezong","香格里拉3晚 · 独克宗附近")}</li></ul></article>
    </div></div></section>
    
    <span id="local-team" /><JourneyFactCards id="why-travel" title={L("Local Planning. Licensed Delivery.")} cards={[
      { icon:"person", title:L("Yunnan-rooted route planning"), lines:[L("Route advice informed by local knowledge of seasons, travel times and the real pace between stops")] },
      { icon:"party", title:L("Planning backed by local operations"), lines:[L("Joy and our travel specialists plan your route together; our licensed Yunnan operator’s team coordinates booking and delivery")] },
      { icon:"licence", title:L("Licensed tour operator"), lines:[L("Travel contract and payment with Kunming Dianguoguo International Travel Agency Co., Ltd."),L("Permit L-YN-101848")] },
      { icon:"note", title:L("Confirmed before departure"), lines:[L("Named hotels, guide-language choice and vehicle class agreed in writing"),L("Local operations team coordinates pickups and logistics")] },
    ]} action={{href:"/licensed-operator",label:L("Check our licensed operator")}} />
    <section className="section preview-process journey-support-flow" id="process"><div className="shell journey-section-layout"><header className="preview-heading"><p className="kicker">{L("THREE SIMPLE STEPS")}</p><h2>{L("How planning works")}</h2></header><div className="journey-support-grid">
      <article><span>01</span><h3>{L("Share the basics")}</h3><p>{L("Tell us your trip length, group size and places or experiences that interest you. Dates can follow later.")}</p></article>
      <article><span>02</span><h3>{L("Receive a route and price")}</h3><p>{L("Our travel team suggests a realistic route and an initial price range based on your trip length, group size and interests.")}</p></article>
      <article><span>03</span><h3>{L("Adjust before booking")}</h3><p>{L("Review changes to hotels, pace and experiences before booking; any change to included services or price is confirmed in writing.")}</p></article>
    </div><p className="preview-centered">{L("There is no payment or booking commitment when requesting an initial proposal.")}</p></div></section>
    <Testimonials firstReview="melissa-planning" />
    <RelatedTravelerStories locale={lang} context={{ services: ["trip-planning"] }} focus="planning" limit={1} />
    <section className="section preview-plan" id="plan"><span id="ask-joy" /><div className="shell preview-plan-grid">
      <div className="preview-plan-joy"><div className="preview-joy-photo"><Image src="/brand/founder/portrait.webp" alt={L("Joy, founder of Hidden China Travel")} fill sizes="(max-width:700px) 100vw, 42vw" /></div><p className="kicker">{L("LOCAL PLANNING, LICENSED DELIVERY")}</p><h2>{cta}</h2><p>{tr("Share your dates, group size and hotel preferences. Let us know if you need a connection back to Kunming.","请提供日期、人数、住宿偏好，以及是否需要返回昆明。")}</p><p className="preview-quiet">{L("Prefer WhatsApp?")} <Link href={whatsapp} data-cta-location="preview_form_whatsapp">{L("Chat with our travel team →")}</Link></p></div>
      <PreviewEnquiryForm locale={lang} journeyTitle={f.title}/>
    </div></section>
    <section className="section preview-payment journey-support-flow" id="booking-terms"><div className="shell journey-section-layout">
      <header className="preview-heading"><p className="kicker">{L("CLEAR TERMS, NO SURPRISES")}</p><h2>{L("Clear Booking and Payment")}</h2></header>
      <div className="journey-support-grid">
        <article><span>01</span><h3>{L("Review your proposal")}</h3><p>{L("Check the written route, named hotels, inclusions, exclusions and total price before you commit.")}</p><p>{lang === "zh" ? "报价还会写明币种、可选项目及最终确认的服务范围。" : "Your quote also states the currency, optional extras and the final scope of confirmed services."}</p></article>
        <article><span>02</span><h3>{L("Sign and confirm")}</h3><p>{L("Sign the licensed travel agency’s contract and pay a 20% deposit to secure your vehicle and begin confirming hotels.")}</p></article>
      <article><span>03</span><h3>{L("Complete the balance")}</h3><p>{tr("Your written proposal sets out the remaining balance and due date.","尾款金额和付款日期以书面方案为准。")}</p></article>
      </div>
      <p className="preview-centered">{L("Your signed contract controls the payment schedule, cancellation terms and refunds.")}</p><p className="preview-centered"><Link href="/booking">{lang === "zh" ? "查看完整预订、付款和取消政策 →" : "Read the full booking, payment and cancellation information →"}</Link></p>
    </div></section>
    <section className="section journey-faq" id="questions"><div className="narrow"><h2>{L("Frequently Asked Questions")}</h2>{faqs.map(([q,a])=><details key={q}><summary>{q}<span>+</span></summary><p>{a}</p></details>)}</div></section>
    <section className="journey-final-cta"><div><h2>{L("Your Yunnan journey starts with a conversation.")}</h2><span>{L("Tell us about your party and interests. Get a suggested route and initial price range, with no commitment to book.")}</span><a className="button button-light" href="#plan-form">{L("Get a Suggested Route & Price")}</a></div></section>
    <MobileCtaBar whatsappHref={whatsapp} formHref="#plan-form" whatsappLabel="" formLabel={L("Get a Suggested Route & Price")} formOnly formCtaLocation="preview_mobile_route_price" />
    <JsonLd data={schema}/>
    <ContentFooter reviewsInPage journeyWhatsapp={whatsapp}/>
  </main>;
}