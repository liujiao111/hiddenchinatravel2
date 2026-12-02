import type { TravelJournal, JournalSection } from "@/lib/travel-journals";

const media = "/assets/traveler-stories/melissa";
const p = (text: string) => ({ type: "paragraph" as const, text });
const q = (text: string) => ({ type: "quote" as const, text });
const list = (items: string[]) => ({ type: "list" as const, items });
const evidence = (name: string, alt: string, caption: string) => ({ type: "evidence" as const, src: media + "/" + name + ".webp", alt, caption });
const review = (title: string, paragraphs: string[], screenshot: string, caption: string) => ({ type: "review" as const, title, paragraphs, screenshot: media + "/" + screenshot + ".webp", caption });
const photo = (src: string, alt: string, caption: string, width: number, height: number) => ({ type: "photo" as const, src, alt, caption, width, height });
const section = (id: string, title: string, blocks: JournalSection["blocks"]): JournalSection => ({ id, title, blocks });

const driverEn = [
  "Traveling across Yunnan with family of 3 over multiple days—from Kunming and Dali through Lijiang, Tiger Leaping Gorge, and up into the high plateaus of Shangri-La—takes a driver you can truly trust, and Mr. Zi (子师傅) exceeded every expectation we had.",
  "From day one, his punctuality and professionalism stood out. Every morning, he always arrived early with the car ready to go, giving us complete peace of mind on long stretches of highway and winding mountain passes. Behind the wheel, he is remarkably steady, cautious, and experienced even on steep high-altitude roads, our rides felt smooth and effortless so we could simply relax and take in the scenery.",
  "What touched us most, however, was his genuine patience, warmth, and sense of responsibility. Travel always brings unexpected moments—whether a sudden change in our morning schedule, needing extra time to pack up, or pacing our stops at high elevation—and Mr. Zi never once rushed us or showed impatience. Instead, he accommodated every adjustment calmly, offered thoughtful local tips along the way, and always looked out for our family's comfort and safety like a trusted friend.",
  "Having Mr. Zi with us didn't just make the logistics easy; his calm presence truly enriched our journey. If you are planning a private family trip in Yunnan and want a reliable, kind-hearted, and deeply responsible driver, I cannot recommend Mr. Zi (子师傅) highly enough!",
];
const planningEn = [
  "Here is our great appreciation for Mr Joy Liu for your excellent planning & coordination: Thank you very much for an excellent planning of a multi-day private trip across Yunnan for a family of three. Great appreciation to Hidden China together with our trip coordinator, Mr. Joy Liu, delivered an effortlessly seamless experience from start to finish.",
  "Before we even departed, Mr. Joy Liu listened carefully to our family's preferences and crafted a well-paced, thoughtful itinerary that balanced iconic sights with comfortable travel times and altitude acclimatization. Every attraction & train tickets, and private transfer was arranged smoothly, allowing us to simply enjoy the journey without worrying about logistics.",
  "What truly set Mr. Joy Liu and Hidden China apart was their attentive, responsive support throughout the trip. Whenever small timing adjustments came up along the way, Joy was always quick to respond, reassuring, and proactive in coordinating behind the scenes with our driver so everything stayed stress-free. Knowing we had a dedicated, reliable coordinator looking out for our family gave us complete peace of mind every single day.",
  "If you are planning a customized trip in China and want a trustworthy agency that combines smooth planning with genuine care, I wholeheartedly recommend Hidden China and Mr. Joy Liu!",
];
const driverZh = [
  "我们一家三口在云南进行了多日包车旅行——从昆明和大理出发，途经丽江、虎跳峡，一路登上香格里拉的高原——这样的旅程需要一位真正值得信赖的司机，而子师傅超越了我们的所有期待。",
  "从第一天起，他的守时和专业就给我们留下了深刻的印象。每天早晨，他总是提前到场做好出发准备，让我们在漫长的高速公路和蜿蜒的盘山路程中倍感安心。握起方向盘时，他格外沉稳、谨慎且经验丰富——即便是在陡峭的高海拔路段，车子依然开得平稳顺畅，让我们一家人只需轻松放松、尽情欣赏沿途风景。",
  "然而，最令我们感动的是他真诚的耐心、温暖以及高度的责任感。旅途中难免会遇到突如其来的小插曲——无论是早晨行程临时变动、需要多一点时间收拾行李，还是在高海拔地区放慢停留节奏——子师傅从未催促过我们，也从不显露丝毫不耐烦。相反，他总是从容地配合每一次调整，沿途贴心地提供当地建议，像一位值得信赖的老朋友一样，时刻照顾着我们全家的舒适与安全。",
  "有子师傅一路同行，不仅让出行安排变得轻松省心，他沉稳平和的陪伴更为我们的旅程增添了丰富的色彩。如果您正计划带家人来云南私人包车游，想找一位靠谱、热心又极富责任感的司机，我由衷地向您强烈推荐子师傅！👍🏻😊🌈",
];
const planningZh = [
  "非常感谢为我们一家三口精心策划了这次精彩的云南多日私人定制之旅。衷心感谢 Hidden China 以及我们的行程协调人 Joy Liu 先生，从始至终为我们带来了轻松顺畅、无缝衔接的旅行体验。",
  "在我们出发之前，Joy Liu 先生就认真倾听了我们全家的偏好，精心设计了一份节奏舒缓、考虑周全的行程，完美平衡了经典景点游览、舒适的车程时间以及高原海拔适应。每一个景区门票、高铁票以及私人专车接送都安排得井井有条，让我们无需为任何后勤琐事操心，只需尽情享受旅途的美好。",
  "真正让 Joy Liu 先生和 Hidden China 脱颖而出的，是他们在整个旅程中细心周到、及时响应的服务支持。每当途中出现一些微小的行程时间调整时，Joy 总是第一时间回复，令人倍感安心，并在幕后积极与我们的司机沟通协调，确保一切都轻松无忧。知道有一位专心敬业、值得信赖的协调人在默默守护着我们全家的行程，让我们每一天都感到无比踏实和放心。",
  "如果您正计划在中国进行定制旅行，并希望找到一家兼具流畅规划与真诚关怀的值得信赖的旅行机构，我由衷地向您推荐 Hidden China 和 Joy Liu 先生！",
];

const common = {
  slug: "singapore-family-yunnan-private-tour",
  featured: true,
  traveler: "Melissa",
  matching: { country: "singapore", services: ["trip-planning", "private-driver", "ticket-booking", "on-trip-support"], styles: ["family", "independent"], destinations: ["yunnan", "kunming", "stone-forest", "dali", "shaxi", "lijiang", "tiger-leaping-gorge", "shangri-la"] },
  heroImage: media + "/family-and-driver.webp",
  author: "Joy Liu",
  datePublished: "2026-12-01",
  documentaryHero: true,
};

export const melissaJournalEn: TravelJournal = {
  ...common,
  category: "Traveler Story",
  evidenceSummary: "For this Singapore family’s November 2026 journey, Hidden China Travel helped refine their self-planned itinerary, arrange six days of private transportation, book business-class rail tickets and selected attraction tickets, coordinate transfers and assist with local ticketing issues. The family booked their own hotels and explored independently without a full-time tour guide.",
  serviceLinks: [{ href: "/yunnan-private-driver", label: "Yunnan private driver service" }, { href: "/private-yunnan-tours", label: "Private Yunnan tours" }],
  reviewByline: "Melissa, Singapore · November 2026, before the final airport transfer",
  country: "Singapore",
  travelStyle: "Independent & Private Travel",
  theme: "Family Travel",
  readingTime: "9 min",
  title: "From Singapore to Shangri-La: A Family’s Yunnan Journey, at Their Own Pace",
  seoTitle: "Singapore Family’s 12-Day Yunnan Private Trip",
  subtitle: "12 days across Yunnan, combining independent travel with a private driver, thoughtful planning and a little help from local people along the way.",
  description: "Discover how a Singapore family explored Yunnan over 12 days with a private driver, flexible itinerary planning, rail bookings and real local travel support.",
  route: "Kunming → Dali → Shaxi → Lijiang → Tiger Leaping Gorge → Shangri-La → Kunming",
  heroBackdrop: { src: "/assets/blog/yunnan-travel-from-uk/dali-erhai.webp", alt: "Evening light over Erhai Lake in Dali", caption: "Erhai Lake, Dali · Destination reference photo from the Hidden China Travel website, not from this family's trip." },
  heroAlt: "Melissa’s family and their private driver during their November 2026 Yunnan trip, shared with permission",
  sections: [
    section("stone-forest", "A Message from the Stone Forest", [
      q("Cannot use passport. Luckily you sent us the website link which helped us enter the Stone forest."),
      p("It was 2:11 in the afternoon on November 18 when Melissa sent us this message."),
      p("Her family had arrived in Yunnan the previous evening and were exploring the Stone Forest near Kunming on their own. Although their tickets had been arranged in advance, the entrance staff required a QR code rather than simply accepting their passports, as we had originally expected. Fortunately, we had shared the booking link the day before."),
      photo("/assets/blog/kunming-travel-guide/cover-stone-forest.webp", "Limestone pinnacles reflected in a lake at the Stone Forest", "Stone Forest, Kunming · Destination reference photo from the Hidden China Travel website, not from this family's trip.", 1800, 1013),
      p("Two minutes later, another message appeared in our WhatsApp group."),
      q("Stone forest is so beautiful. Everything went so smoothly and well 😄👍🏻👍🏻👍🏻🎉💕"),
      evidence("stone-forest-messages", "WhatsApp conversation about the Stone Forest ticket QR code", "November 18, 2026 · Original WhatsApp exchange, cropped for privacy."),
      p("For Melissa and her family, it was one small moment in a much longer holiday. For us, it was a reminder that helping people travel through China often comes down to getting the little things right."),
    ]),
    section("their-own-way", "A Family Who Wanted to Travel Their Own Way", [
      p("Our conversation with Melissa began on October 1, several weeks before their departure from Singapore. She and her husband were planning a 12-day Yunnan holiday with their son, taking in Kunming, Dali, Lijiang and Shangri-La."),
      p("They had already done a considerable amount of research, had their own ideas about where to stay and knew many of the places they wanted to visit. They spoke Mandarin and didn't feel they needed a separate tour guide throughout the journey."),
      photo("/assets/destinations/yunnan/erhai.webp", "A small boat on Erhai Lake beneath the Cangshan mountains", "Erhai Lake, Dali · Destination reference photo from the Hidden China Travel website, not from this family's trip.", 800, 534),
      p("What they wanted was something more flexible: the independence to explore at their own pace, combined with reliable transportation, assistance with reservations and someone they could contact when things became complicated. So rather than replacing their plans with a standard tour package, we worked around the holiday they were already creating."),
    ]),
    section("trip-snapshot", "Their Journey at a Glance", [
      list(["Travelers: A family of three from Singapore", "Travel dates: November 17–28, 2026 (12 days, 11 nights)", "Route: Kunming, Dali, Shaxi, Lijiang, Tiger Leaping Gorge and Shangri-La", "Travel style: Independent sightseeing combined with private travel services", "Private transportation: Six days with a seven-seater petrol MPV", "Accommodation: Independently booked by the family", "Additional support: Business-class rail reservations, attraction tickets, selected transfers and ongoing trip coordination"]),
    ]),
    section("comfort", "Planning Around Comfort, Not Just Sightseeing", [
      p("One of the first things we discussed was the vehicle. The family had two large suitcases and a smaller cabin bag. They wanted to know whether a five-seater would be comfortable enough, whether a seven-seater would offer more space and whether they could choose a petrol vehicle for the mountain roads."),
      p("We shared vehicle options and checked the luggage capacity with our local partners. Eventually, they chose a seven-seater petrol MPV."),
      p("The itinerary went through several revisions, too. At one stage, the family considered traveling further north to Meili Snow Mountain. However, they were concerned about the additional hours of mountain driving. The final itinerary left out Meili and gave them more time around Shangri-La."),
      p("They also decided to travel by private car between Dali and Lijiang rather than taking the train, making room for sightseeing along the way. When reviewing their updated itinerary, we noticed that Dukezong Ancient Town appeared twice, including on the day they needed to catch their return train. We suggested removing the duplicate visit to avoid rushing."),
      q("Please feel free to adjust the schedule based on your professional experience and local expertise. Thanks again for your helpful suggestions! 😊"),
      photo("/assets/blog/yunnan-travel-from-uk/lijiang-old-town.webp", "Stone-paved lane lined with traditional wooden buildings and red lanterns in Lijiang Old Town", "Lijiang Old Town · Destination reference photo from the Hidden China Travel website, not from this family's trip.", 1600, 1067),
      p("It was a collaborative process. They knew what they enjoyed; we brought our understanding of the distances, transport arrangements and practical realities of traveling through Yunnan."),
    ]),
    section("building-trust", "Building Trust Before the First Day", [
      p("Like many travelers booking with a local travel company overseas, Melissa and her husband wanted to understand exactly what they were paying for. They asked about our local travel agency partner's credentials, official documentation, ticket prices, vehicle expenses, payment methods and the arrangements for signing a travel contract."),
      p("We exchanged detailed quotations, reviewed the service inclusions and helped them work through the booking documents. At one point, they even made a small RMB 1 test payment through Alipay to check that everything was working correctly before proceeding with their deposit."),
      p("On October 25, the contract was signed. By then, we had been discussing their trip for more than three weeks. Those conversations were an important part of the service. Booking a holiday with someone you have never met requires trust, and travelers deserve the time and information they need to make that decision."),
    ]),
    section("before-departure", "The Little Things Before Departure", [
      p("Two weeks before the family arrived, we sent them a selection of local food recommendations for Kunming and Dali, including crossing-the-bridge rice noodles and Yunnan steam-pot chicken."),
      q("Thank you so much, Joy!"),
      evidence("food-recommendations", "WhatsApp conversation with local food recommendations for Kunming and Dali", "Original WhatsApp exchange, November 4, 2026."),
      p("We also discussed practical preparations: mobile connectivity, local apps, warm clothing for November and the family's concerns about traveling to higher-altitude destinations."),
      p("A WeChat group was established to bring the family, our local partners and the driver into the same conversation, while WhatsApp remained another way to reach us. I would not be accompanying the family in the vehicle, but they knew they could contact me during their journey."),
    ]),
    section("ticket-app", "When a Ticket App Doesn't Quite Work", [
      p("On November 21, their private driving journey began from Dali. At 11:48 that morning, Melissa sent us a photograph from the entrance of Dali's Santorini-style Ideal Town."),
      q("We are unable to buy from our app at Santorini."),
      p("Three minutes later, I replied and asked our local partner to assist through WeChat. The family had encountered a problem with purchasing an additional attraction ticket that was not part of their original package. With local assistance, the issue was resolved."),
      evidence("ideal-town-support", "WhatsApp message at 11:48 and our response at 11:51 about Dali Ideal Town tickets", "November 21, 2026 · Original exchange, cropped for privacy."),
      p("It was a small incident, but it illustrates one of the practical challenges of independent travel in China. Even when travelers speak Mandarin and have prepared their mobile apps, a particular booking system may still cause difficulties. Sometimes the most useful thing we can provide is simply someone who knows who to contact."),
    ]),
    section("mr-zi", "Six Days on the Road with Mr. Zi", [
      p("From Dali through Lijiang, Tiger Leaping Gorge and onward to Shangri-La, the family traveled with their local driver, Mr. Zi (子师傅). In her written feedback, Melissa described how he arrived early each morning, with the vehicle ready for the day. She particularly appreciated his steady driving on winding mountain roads and his patience when their plans changed or they needed more time."),
      photo("/assets/destinations/yunnan/tiger-leaping.webp", "Rushing Jinsha River below the rocky cliffs of Tiger Leaping Gorge", "Tiger Leaping Gorge · Destination reference photo from the Hidden China Travel website, not from this family's trip.", 800, 533),
      q("What touched us most, however, was his genuine patience, warmth, and sense of responsibility."),
      p("That patience matters on a route like this. A family may need extra time to get ready in the morning. They may want to linger somewhere, change their lunch plans or slow down as they reach higher elevations. A thoughtful driver understands that the itinerary is there to serve the travelers, not the other way around."),
      photo("/assets/destinations/yunnan/shangri-la.webp", "Blue highland lake reflecting forested hills and clouds near Shangri-La", "Shangri-La highlands · Destination reference photo from the Hidden China Travel website, not from this family's trip.", 800, 530),
      p("The family photograph from their journey captures the family dressed in traditional-style clothing, standing together with their driver under a clear blue sky. Of all the photographs from a trip, sometimes it is the simplest ones that tell us the most about the people who made the journey special."),
    ]),
    section("their-own-words", "In Their Own Words", [
      p("Before their final airport transfer, Melissa shared two thoughtful messages with our team through WeChat — one about their driver and another about the planning and coordination behind their journey. With the family's permission, we are sharing both messages in full, in their original words."),
      review("On Traveling with Mr. Zi, Their Private Driver", driverEn, "driver-review-en", "Melissa, Singapore · Original WeChat feedback, before the final airport transfer. Screenshot excerpt; the full review is transcribed above."),
      review("On Planning and Traveling with Hidden China Travel", planningEn, "planning-review-en", "Melissa, Singapore · Original WeChat feedback, before the final airport transfer. Screenshot excerpt; the full review is transcribed above."),
    ]),
    section("getting-better", "The Little Things That Make Us Better", [
      p("Every journey teaches us something. On the family's final morning in Kunming, their airport pickup was delayed, and the vehicle we arranged was not spacious enough for their luggage. Their departure ended up being more rushed than we had intended."),
      p("We apologized for our coordination mistake, and the family kindly accepted our apology. Their feedback encouraged us to take a closer look at how we welcome travelers to Yunnan and how we say goodbye."),
      p("Since then, we have introduced several improvements to our airport transfer service:"),
      list(["Airport transfer vehicles are arranged at least one day in advance, taking passenger numbers and luggage into account.", "Vehicle and license plate photographs are shared with guests before pickup.", "Arrival drivers wait at the airport exit with a bouquet of fresh flowers to welcome guests.", "A small farewell gift is prepared for guests at the end of their journey."]),
      p("The flowers and farewell gifts are small gestures. Behind them is a more important commitment to careful preparation, better coordination and personal attention. We are grateful to Melissa and her family, not only for their kind words but also for helping us become better at what we do."),
    ]),
    section("independence", "Traveling Independently, With Someone to Turn To", [
      p("What I particularly remember about this family is how actively involved they were in shaping their own holiday. They chose their hotels, researched their destinations and asked thoughtful questions about everything from train seating to mountain roads."),
      p("They didn't need someone to take over their entire trip. They needed a local team who could help with the parts that were more difficult to arrange from overseas, and who would remain available once the journey began."),
      p("That is one of the ways we believe travel through Yunnan can work particularly well. You can retain the freedom of independent travel while having local support where it matters most."),
    ]),
    section("plan", "Planning Your Own Yunnan Journey?", [
      p("Whether you are traveling from Singapore or elsewhere, you don't have to choose between a fully independent holiday and a conventional guided tour. We can help you combine the two, arranging private transportation, reviewing your itinerary, reserving tickets and coordinating the practical details around your own travel preferences."),
      p("Every family's journey is different. Tell us what you have in mind, and we'll work with you to create something that feels right for you."),
    ]),
  ],
  related: [
    { title: "Yunnan from Singapore", href: "/yunnan-travel-from-singapore", image: "/assets/destinations/yunnan/dali.webp", alt: "Dali Ancient Town below the Cangshan mountains", note: "Plan your journey from Singapore" },
    { title: "Private Yunnan Tours", href: "/private-yunnan-tours", image: "/assets/destinations/yunnan/shangri-la.webp", alt: "Highland landscape near Shangri-La", note: "Travel at your own pace" },
    { title: "Yunnan Private Driver", href: "/yunnan-private-driver", image: "/assets/destinations/yunnan/tiger-leaping.webp", alt: "Tiger Leaping Gorge", note: "Flexible transportation and local support" },
    { title: "About Hidden China Travel", href: "/about-us", image: "/assets/blog/kunming-travel-guide/kunming-city.webp", alt: "A lake in Kunming", note: "Meet the people behind your journey" },
  ],
};

export const melissaJournalZh: TravelJournal = {
  ...common,
  evidenceSummary: "2026年11月，Hidden China Travel 为这家新加坡游客优化自主规划的云南行程，协助安排6天私人用车、高铁商务座、部分景区门票及接送，并在途中协调解决购票问题。住宿由客人自行预订，游览以自由行为主，未安排全程随行导游。",
  serviceLinks: [{ href: "/yunnan-private-driver", label: "云南私人包车服务" }, { href: "/private-yunnan-tours", label: "云南私人定制游" }],
  reviewByline: "Melissa，新加坡 · 2026年11月，返程送机前",
  category: "真实游客故事",
  country: "新加坡",
  travelStyle: "自由行与私人定制服务",
  theme: "家庭旅行",
  readingTime: "9 分钟",
  title: "从新加坡到香格里拉：一家三口，按照自己的节奏旅行云南",
  seoTitle: "新加坡一家三口的12天云南私人定制旅行",
  subtitle: "12天的云南之旅，将自由行的自主权与私人用车、细致的行程规划和当地旅行支持结合起来。",
  description: "新加坡 Melissa 一家三口的真实云南旅行故事：12天自由行与私人包车、高铁预订、行程协调、司机服务及旅行途中的当地支持。",
  route: "昆明 → 大理 → 沙溪 → 丽江 → 虎跳峡 → 香格里拉 → 昆明",
  heroBackdrop: { src: "/assets/blog/yunnan-travel-from-uk/dali-erhai.webp", alt: "大理洱海的傍晚湖光", caption: "大理洱海 · Hidden China Travel 网站目的地参考照片，非本次家庭旅行实拍。" },
  heroAlt: "Melissa 一家与私人司机在2026年11月云南旅行中的合照，经授权公开",
  sections: [
    section("stone-forest", "来自石林的一条消息", [
      q("不能使用护照入场。幸好你提前发给我们网站链接，让我们顺利进入了石林。"),
      p("11月18日下午2点11分，Melissa 在 WhatsApp 群里发来这条消息。他们一家前一天刚抵达云南，正在自行游览昆明石林。虽然门票已经提前预订，但现场工作人员要求出示二维码，并不能像我们原先预期的那样直接使用护照入场。幸好我们前一天已经将门票链接发给了他们。"),
      photo("/assets/blog/kunming-travel-guide/cover-stone-forest.webp", "昆明石林的石峰倒映在水面上", "昆明石林 · Hidden China Travel 网站目的地参考照片，非本次家庭旅行实拍。", 1800, 1013),
      p("两分钟后，Melissa 又发来一条消息："),
      q("石林太美了。一切都进行得非常顺利！😄👍🏻👍🏻👍🏻🎉💕"),
      evidence("stone-forest-messages", "石林入场二维码的 WhatsApp 沟通记录", "2026年11月18日 · 原始聊天截图，已裁切脱敏。"),
      p("对于他们一家而言，这只是漫长假期中的一个小插曲。但对我们而言，这提醒着我们，帮助外国游客在中国旅行，往往就是要做好这些细小却重要的事情。"),
    ]),
    section("their-own-way", "一个希望按照自己方式旅行的家庭", [
      p("我们与 Melissa 的第一次沟通始于10月1日。她和丈夫计划带着儿子从新加坡前往云南，展开为期12天的家庭旅行，目的地包括昆明、大理、丽江和香格里拉。"),
      p("他们已经做了大量功课，对酒店和景点都有自己的想法，也会说中文，因此不需要全程配备独立导游。他们真正需要的是可靠的交通、门票预订支持，以及遇到问题时可以联系的当地协调人。"),
      photo("/assets/destinations/yunnan/erhai.webp", "苍山脚下的洱海与湖面上的小船", "大理洱海 · Hidden China Travel 网站目的地参考照片，非本次家庭旅行实拍。", 800, 534),
      p("所以，我们没有用一个标准旅游产品替代他们原有的计划，而是围绕他们已经在规划的旅行提供服务。"),
    ]),
    section("trip-snapshot", "旅行档案", [
      list(["客源地：新加坡，一家三口", "旅行日期：2026年11月17日至28日，12天11晚", "主要路线：昆明、大理、沙溪、丽江、虎跳峡、香格里拉", "旅行方式：自由行与私人定制服务结合", "私人用车：6天，七座燃油 MPV", "住宿：客户自行预订", "其他服务：高铁商务座预订、景区门票、部分接送及行程协调"]),
    ]),
    section("comfort", "舒适度比多去几个景点更重要", [
      p("最初讨论的重点之一是车辆。他们有两个大行李箱和一个小登机箱，希望确认五座车的空间是否足够、七座车是否更舒适，以及能否安排燃油车。经过车型比较和行李空间确认，他们最终选择了七座燃油 MPV。"),
      p("行程也经历了多轮调整。他们曾考虑前往梅里雪山，但对额外的长时间山路驾驶有所顾虑。最终方案取消了梅里雪山，给香格里拉留下了更多时间。大理至丽江也从最初考虑的高铁方案改为私人用车，方便沿途游览。"),
      p("在审核最新行程时，我们还发现独克宗古城被安排了两次，其中一次在返程高铁当天。为了避免赶时间，我们建议取消重复安排。"),
      q("请根据您的专业经验和当地知识调整行程安排。再次感谢您提供的有用建议！😊"),
      photo("/assets/blog/yunnan-travel-from-uk/lijiang-old-town.webp", "丽江古城石板街、传统木建筑与红灯笼", "丽江古城 · Hidden China Travel 网站目的地参考照片，非本次家庭旅行实拍。", 1600, 1067),
      p("这不是单方面设计行程的过程。他们了解自己的旅行偏好，而我们提供对当地交通、距离和实际旅行条件的理解。"),
    ]),
    section("building-trust", "在出发之前，建立彼此的信任", [
      p("和许多预订海外当地旅行服务的游客一样，Melissa 夫妇希望弄清楚自己支付的每一笔费用。他们认真核对旅行社资质、正式文件、门票价格、车辆费用、付款方式和合同签署流程。"),
      p("我们提供了详细的报价与相关文件，并协助他们逐项确认。在正式支付定金之前，他们甚至通过支付宝进行了一笔人民币1元的测试付款。"),
      p("10月25日，合同正式签署。此时距离我们第一次沟通已经过去了三个多星期。对于我们而言，这些沟通同样是旅行服务的重要组成部分。游客需要足够的时间和信息，才能放心地将海外旅行交给一位素未谋面的人。"),
    ]),
    section("before-departure", "出发前的那些小事", [
      p("在客人抵达前约两周，我们为他们发送了昆明和大理的当地美食推荐，包括过桥米线和汽锅鸡等特色美食。"),
      q("非常感谢你，Joy！"),
      evidence("food-recommendations", "昆明与大理当地美食推荐的 WhatsApp 沟通记录", "2026年11月4日 · 原始聊天截图。"),
      p("除此之外，我们还沟通了中国旅行常用软件、手机网络、11月的衣物准备以及高海拔旅行的注意事项。出发前，我们建立了微信服务群，让客户、当地合作伙伴和司机保持联系，同时保留 WhatsApp 沟通渠道。虽然我不会随车陪同他们旅行，但他们知道，在旅途中遇到问题时，可以联系到我。"),
    ]),
    section("ticket-app", "当景区购票软件无法正常使用时", [
      p("11月21日，他们从大理开启了私人包车行程。上午11点48分，Melissa 发来理想邦景区入口的照片，告诉我们无法通过自己的软件购票。"),
      p("三分钟后，我回复并联系了当地合作伙伴，通过微信提供协助。这是一项原报价之外的额外景区门票。在当地伙伴的帮助下，购票问题得到了解决。"),
      evidence("ideal-town-support", "大理理想邦购票求助及三分钟后的回复", "2026年11月21日 · 原始聊天截图，已裁切脱敏。"),
      p("即使游客会说中文，也提前准备好了相关软件，在实际旅行过程中仍然可能遇到各种小问题。有时候，最有价值的服务，就是知道该找谁来解决问题。"),
    ]),
    section("mr-zi", "与子师傅同行的六天", [
      p("从大理经过丽江、虎跳峡，一路前往香格里拉，陪伴他们的是当地司机子师傅。Melissa 在评价中提到，子师傅每天都会提前到达，做好出发准备。在蜿蜒的山路上，他谨慎、平稳地驾驶，并且能够耐心配合他们临时调整行程。"),
      photo("/assets/destinations/yunnan/tiger-leaping.webp", "虎跳峡陡峭岩壁下奔涌的金沙江", "虎跳峡 · Hidden China Travel 网站目的地参考照片，非本次家庭旅行实拍。", 800, 533),
      q("最令我们感动的是他真诚的耐心、温暖以及高度的责任感。"),
      p("家庭旅行中，客人有时需要更多时间准备，有时想在某个地方多停留一会儿，或者在高海拔地区放慢节奏。好的司机明白，行程是为游客服务的，而不是让游客服从行程。"),
      photo("/assets/destinations/yunnan/shangri-la.webp", "香格里拉高原湖泊倒映着森林和蓝天白云", "香格里拉高原风光 · Hidden China Travel 网站目的地参考照片，非本次家庭旅行实拍。", 800, 530),
      p("文首的真实旅行合照记录了一家三口身穿传统风格服饰，在蓝天下与司机并肩站立的时刻。旅途中有许多照片，有时候，恰恰是最朴素的那一张，最能让人记住那些让旅程变得特别的人。"),
    ]),
    section("their-own-words", "来自客人的真实评价", [
      p("在最后一次送机之前，Melissa 通过微信向我们的团队发来了两段感谢文字，一段写给他们的司机子师傅，另一段写给负责行程规划与协调的 Hidden China Travel 团队。经客人授权，我们在这里完整分享他们的原话。"),
      review("关于私人司机子师傅", driverZh, "driver-review-zh", "Melissa，新加坡 · 最后一次送机前收到的微信评价。截图为原始评价节选，完整原文见上。"),
      review("关于 Hidden China Travel 的行程规划与服务", planningZh, "planning-review-zh", "Melissa，新加坡 · 最后一次送机前收到的微信评价。截图为原始评价节选，完整原文见上。"),
    ]),
    section("getting-better", "那些让我们不断进步的小事", [
      p("每一次旅行，也都是我们学习和成长的机会。在他们离开昆明的最后一个早晨，送机车辆到达得稍晚，车辆的行李空间也不够充裕，让原本希望轻松完成的返程安排变得有些匆忙。"),
      p("我们为调度上的失误向客人表达了歉意，也感谢他们接受了我们的道歉。这次经历让我们重新审视了迎接每一位游客，以及在旅程结束时与他们道别的方式。"),
      p("从那以后，我们进一步完善了接送机服务流程："),
      list(["至少提前一天安排接送机车辆，充分考虑乘客人数和行李数量。", "提前向客人发送车辆及车牌照片。", "接机司机在机场出口等待，并准备一束当天新鲜的欢迎鲜花。", "在旅程结束时，为客人准备一份小小的告别伴手礼。"]),
      p("鲜花与伴手礼是一份小小的心意，而它们背后更重要的是细致的准备、完善的协调和对每一位客人的用心。我们感谢 Melissa 一家，不仅因为他们给予我们的肯定，也因为他们帮助我们成为更好的旅行服务团队。"),
    ]),
    section("independence", "自由旅行，同时有人可以依靠", [
      p("这个家庭给我留下深刻印象的，是他们始终积极参与自己的旅行规划。他们选择酒店、研究目的地，并认真了解从高铁座位到山路交通的每一个细节。"),
      p("他们不需要别人接管整趟旅行。他们需要的是一个能够协助处理那些在海外难以安排的事情，并在旅途中保持联系的当地团队。我们相信，这也是探索云南的一种很好的方式。"),
      p("你可以保留自由行的自主权，同时在真正需要帮助的地方获得当地支持。"),
    ]),
    section("plan", "规划你自己的云南旅行", [
      p("无论你来自新加坡还是其他地方，都不必在完全自由行与传统跟团游之间二选一。我们可以根据你的旅行偏好，协助安排私人车辆、优化行程、预订门票，并协调旅途中的实际细节。"),
      p("每个家庭的旅行都是不同的。告诉我们你的想法，我们一起规划一段真正适合你的云南之旅。"),
    ]),
  ],
  related: [
    { title: "新加坡出发云南旅游攻略", href: "/yunnan-travel-from-singapore", image: "/assets/destinations/yunnan/dali.webp", alt: "苍山下的大理古城", note: "规划从新加坡出发的旅程" },
    { title: "云南私人定制游", href: "/private-yunnan-tours", image: "/assets/destinations/yunnan/shangri-la.webp", alt: "香格里拉高原景观", note: "按自己的节奏旅行" },
    { title: "云南私人包车", href: "/yunnan-private-driver", image: "/assets/destinations/yunnan/tiger-leaping.webp", alt: "虎跳峡", note: "灵活用车及当地支持" },
    { title: "关于 Hidden China Travel", href: "/about-us", image: "/assets/blog/kunming-travel-guide/kunming-city.webp", alt: "昆明湖景", note: "认识旅程背后的团队" },
  ],
};
