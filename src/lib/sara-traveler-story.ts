export type SaraLocale = "en" | "zh";

export type SaraStoryBlock =
  | { type: "paragraph"; text: string }
  | { type: "quote"; text: string }
  | { type: "emphasis"; text: string };

export type SaraStorySection = {
  id: string;
  title: string;
  blocks: SaraStoryBlock[];
  image?: { src: string; alt: string; caption: string; note?: string; position?: string; fit?: "cover" | "contain" };
};

export type SaraStoryCopy = {
  title: string;
  subtitle: string;
  description: string;
  route: string;
  traveler: string;
  category: string;
  theme: string;
  readingTime: string;
  overview: { label: string; value: string }[];
  sections: SaraStorySection[];
  gallery: { src: string; alt: string; caption: string; note?: string; position?: string }[];
  related: { title: string; href: string; note: string }[];
  ctaTitle: string;
  ctaText: string;
  ctaLabel: string;
};

const customer = "Customer photograph, shared with permission";
export const saraStory: Record<SaraLocale, SaraStoryCopy> = {
  en: {
    title: "A Spanish Family's Journey Through Yunnan, at Their Own Pace",
    subtitle: "From Dali Airport to Lijiang, a private road journey shaped around village life, local markets and the freedom to stop when something caught their attention.",
    description: "A real Spanish family's Yunnan travel story: choosing their own hotels, traveling with a Yunnan private driver, and keeping the days open for Xizhou, Shaxi, Baisha and the small discoveries between them.",
    route: "Dali Airport → Xizhou → Shaxi → Baisha → Lijiang",
    traveler: "A Spanish family",
    category: "Family Travel · Traveler Story",
    theme: "Independent travel with a local hand nearby",
    readingTime: "7 min read",
    overview: [
      { label: "Travelers", value: "A Spanish family of four" },
      { label: "Journey", value: "1–4 December 2026" },
      { label: "Travel style", value: "Private car with driver" },
      { label: "Stays", value: "Chosen independently by the family" },
    ],
    sections: [
      {
        id: "own-way",
        title: "They were not looking for a tour to follow",
        blocks: [
          { type: "paragraph", text: "Sara's first message was clear about the kind of holiday her family wanted. They were four travelers — two adults and their 12-year-old twin daughters — arriving in Dali and moving north by road over four days. The hotels were theirs to choose. The rhythm was theirs, too." },
          { type: "paragraph", text: "What they were looking for was not a list of attractions. They wanted traditional villages, local markets, small shops, antiques, handicrafts and food that felt connected to the places they were passing through. If a viewpoint, a coffee stop or an interesting lane appeared along the way, they wanted room to follow it." },
          { type: "emphasis", text: "A private driver would give the family the road. Local coordination would make the road easier to read." },
        ],
      },
      {
        id: "route-design",
        title: "A route built around the places they wanted to notice",
        blocks: [
          { type: "paragraph", text: "The route moved through three different kinds of place. Xizhou offered a first encounter with Bai architecture, traditional streets and the possibility of a local market. Shaxi brought the slower atmosphere of an old Tea Horse Road town. Baisha, on the way into Lijiang, gave the family another village setting for crafts, food and a walk before the final hotel." },
          { type: "paragraph", text: "Before departure, Joy suggested Zhoucheng as a possible stop for traditional Bai tie-dye and noted that market days would need to be checked against the family's dates. That distinction mattered: the planning stayed useful without turning a possibility into a promise." },
          { type: "paragraph", text: "The family kept its own accommodation choices in Xizhou, Shaxi and Lijiang. Hidden China shaped the transport between them, leaving the day open enough for the kind of unplanned stop that cannot be added neatly to a package itinerary." },
        ],
      },
      {
        id: "before-arrival",
        title: "Before the plane landed, the practical details were already moving",
        blocks: [
          { type: "paragraph", text: "The driver did not speak English. This was discussed before the booking was made, not discovered at the airport. The family knew they could use Google Translate with the driver, while Joy would remain available on WhatsApp when a conversation needed a second layer of help." },
          { type: "paragraph", text: "The evening before arrival, the local team sent the hotel's information to the driver and confirmed that he would be waiting at Dali Airport. In a journey built around independence, this is the kind of preparation that lets a family arrive without having to solve the first problem of the holiday at the arrivals gate." },
          { type: "quote", text: "Our driver will be waiting for you at the airport on time. I have already sent your hotel information to the driver." },
        ],
      },
      {
        id: "arrival",
        title: "The first welcome was a sign at the airport",
        blocks: [
          { type: "paragraph", text: "When the flight landed, Jaime sent a short message to say that the family was still on the plane. The driver replied with the simple next step: message after leaving the airport. He was already there, holding a sign." },
          { type: "paragraph", text: "There is no grand travel story in that exchange. That is precisely why it belongs here. For a family arriving in a new part of China, the first useful luxury is knowing that someone has the hotel name, knows where to stand and is not going to disappear when the flight doors open." },
          { type: "paragraph", text: "From the airport, the agreed route began with Xizhou rather than a hurried sweep through Dali. The first night was placed where the family could begin with village streets and the built details they had asked to see." },
        ],
      },
      {
        id: "road-opens",
        title: "The road was allowed to change shape",
        image: { src: "/assets/traveler-stories/sara-dali-lijiang/coordination-baisha.webp", alt: "Cropped excerpt from the family's coordination exchange about Shaxi and Baisha", caption: "A real-time change of plan, cropped for privacy", note: "Original coordination exchange, with personal identifiers removed", fit: "contain" },
        blocks: [
          { type: "paragraph", text: "The next day's conversation shows the arrangement doing what it was meant to do. The family chose a later start, around noon, and sent a new sequence: the Pioneer bookstore in Shaxi first, then lunch in Baisha, a walk through the village and finally the hotel in Lijiang." },
          { type: "paragraph", text: "The driver acknowledged the change. Later messages show him already at the parking area while the family was still in town, checking where they would meet. The record captures the coordination and the request; it does not turn every planned moment into a claim about what happened afterwards." },
          { type: "emphasis", text: "A private car is most valuable when the itinerary remains a guide, not a timetable." },
        ],
      },
      {
        id: "why-private-car",
        title: "Why this way of traveling works in Yunnan",
        blocks: [
          { type: "paragraph", text: "The distance between Dali and Lijiang is not only measured in kilometres. It is measured in the change from lakeside towns to Bai villages, from market mornings to old-town lanes, from the place you planned to visit to the place you notice through the car window." },
          { type: "paragraph", text: "For families who have already chosen their own hotels and know what they like to look for, a private car with a driver can sit in the middle ground between a fully independent trip and a conventional guided tour. You keep your own pace. The road, parking and local timing are handled by someone who knows the region. When language becomes awkward, there is a local coordinator to call." },
          { type: "paragraph", text: "That was the shape of this Spanish family's journey: not a packaged experience, and not a holiday left entirely to chance. A carefully prepared route with space around it." },
        ],
      },
      {
        id: "room-left",
        title: "A journey with room left in it",
        blocks: [
          { type: "paragraph", text: "The supplied photographs do not come with a detailed caption for every stop, and the story does not need to invent one. They show the family in Yunnan's open mountain light and beside traditional architecture — the kind of visual record that stays with a trip even when the exact order of the days has softened." },
          { type: "paragraph", text: "What the written record does show is a family asking for freedom, a travel designer responding with a route that respected that freedom, and a local team that stayed close enough to make the practical moments feel manageable." },
          { type: "paragraph", text: "For a first family road journey through Yunnan, that margin is the point. It leaves room for the market that happens to be open, the village that deserves another half-hour, the meal chosen on the day — and the quiet confidence that someone will help when the plan needs to move." },
        ],
      },
    ],
    gallery: [
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-yunnan-mountain-view.webp", alt: "A Spanish family looking across a Yunnan mountain valley", caption: "Looking across the valley", note: customer, position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-mountain-viewpoint.webp", alt: "A family sitting together at a Yunnan mountain viewpoint", caption: "A pause above the mountains", note: customer, position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-mountain-group.webp", alt: "A Spanish family of four together at a mountain viewpoint in Yunnan", caption: "Together on the road", note: customer, position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-outdoors.webp", alt: "A family of four outdoors in Yunnan", caption: "A family photograph in Yunnan", note: customer, position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-traditional-architecture.webp", alt: "A Spanish family beside traditional architecture in Yunnan", caption: "Traditional architecture along the route", note: customer, position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-courtyard.webp", alt: "A family beside a traditional courtyard in Yunnan", caption: "A moment beside the old courtyard", note: customer, position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-architecture-portrait.webp", alt: "A family member beside traditional Yunnan architecture", caption: "A closer look at the journey", note: customer, position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-yunnan-viewpoint.webp", alt: "A Spanish family at a mountain viewpoint in Yunnan", caption: "The mountain light of Yunnan", note: customer, position: "center" },
    ],
    related: [
      { title: "Yunnan private driver", href: "/journeys", note: "Keep your own route, with local support on the road." },
      { title: "Dali travel guide", href: "/dali-travel-guide", note: "Villages, lake country and a slower beginning." },
      { title: "Shaxi and Dali hidden gems", href: "/dali-hidden-gems-off-the-beaten-path", note: "The places between the headline stops." },
      { title: "Lijiang travel guide", href: "/lijiang-travel-guide", note: "How the old town fits into a wider Yunnan journey." },
    ],
    ctaTitle: "Plan the Yunnan you want to notice.",
    ctaText: "Tell us who is traveling, what you already have in mind and how much space you want to leave in the day. We will help shape the road around you.",
    ctaLabel: "Start planning a private journey",
  },
  zh: {
    title: "一个西班牙家庭的云南旅程：按自己的节奏出发",
    subtitle: "从大理机场到丽江，一段围绕村落生活、当地集市与临时停靠设计的私人公路旅程。",
    description: "一个真实的西班牙家庭云南旅行故事：自行选择住宿，以云南私人司机连接喜洲、沙溪、白沙与丽江，并在需要时获得当地协调支持。",
    route: "大理机场 → 喜洲 → 沙溪 → 白沙 → 丽江",
    traveler: "西班牙家庭",
    category: "家庭旅行 · 旅行故事",
    theme: "保留独立性，也有人在当地接应",
    readingTime: "约 7 分钟",
    overview: [
      { label: "同行者", value: "一个西班牙四口之家" },
      { label: "旅程日期", value: "2026 年 12 月 1–4 日" },
      { label: "出行方式", value: "私人司机包车" },
      { label: "住宿安排", value: "家庭自行选择" },
    ],
    sections: [
      {
        id: "own-way",
        title: "他们要的不是一份照着走的团队行程",
        blocks: [
          { type: "paragraph", text: "Sara 的第一封邮件，很快说明了这个家庭想怎样度过假期。他们一行四人——两位成人和两位 12 岁双胞胎女儿——抵达大理后，计划在四天里一路向北。酒店由他们自己选择，节奏也希望掌握在自己手里。" },
          { type: "paragraph", text: "他们寻找的不是一张景点清单，而是传统村落、当地集市、小店、古玩、手工艺和与地方有关的食物。如果路上遇到值得停下来的风景、咖啡馆或村巷，他们希望有空间顺着兴趣走过去。" },
          { type: "emphasis", text: "私人司机负责把路连接起来，当地协调则让这条路更容易被读懂。" },
        ],
      },
      {
        id: "route-design",
        title: "路线围绕他们真正想留意的地方展开",
        blocks: [
          { type: "paragraph", text: "这条路线经过三种不同的地方。喜洲让家庭先接触白族建筑、传统街巷与当地集市的可能性；沙溪带来茶马古道古镇更缓慢的气息；前往丽江途中经过白沙，则再次提供了村落、手工艺、食物和散步的空间。" },
          { type: "paragraph", text: "出发前，Joy 提到可以考虑前往周城体验白族扎染，同时说明集市日期需要根据他们的行程再核对。这种分寸很重要：计划提供方向，但不会把尚未确定的可能性写成承诺。" },
          { type: "paragraph", text: "家庭自行选择了喜洲、沙溪和丽江的住宿。Hidden China Travel 负责把它们之间的交通安排好，同时让每天仍然保留足够余地，去容纳那些无法整齐塞进标准团线路的临时停靠。" },
        ],
      },
      {
        id: "before-arrival",
        title: "飞机落地前，重要的细节已经开始运转",
        blocks: [
          { type: "paragraph", text: "司机不会说英语，这一点在预订前就已经沟通清楚，而不是到了机场才发现。家庭可以使用 Google Translate 与司机交流；需要进一步协调时，Joy 会通过 WhatsApp 提供英文支持。" },
          { type: "paragraph", text: "抵达前一晚，当地团队已把酒店信息发送给司机，并确认他会在大理机场等候。对于一段强调独立性的旅程来说，这些准备让家庭不必在抵达大厅里独自解决第一个问题。" },
          { type: "quote", text: "我们的司机会按时在机场等候。我已经把你们的酒店信息发给司机了。" },
        ],
      },
      {
        id: "arrival",
        title: "机场的第一份欢迎，是一块举起的牌子",
        blocks: [
          { type: "paragraph", text: "航班落地后，Jaime 发来简短消息，说一家人还在飞机上。司机回复了下一步：走出机场后发消息。他已经在那里等候，并会举牌。" },
          { type: "paragraph", text: "这段对话并不宏大，也正因为如此，它值得被记下。对于刚到云南的家庭来说，最实用的安心感，是有人知道酒店名称、知道应该站在哪里，也不会在舱门打开后失去联系。" },
          { type: "paragraph", text: "从机场开始，这条路线先把第一晚放在喜洲，而不是急着把大理的所有内容一次走完。家庭可以从他们真正想看的村巷与建筑细节开始。" },
        ],
      },
      {
        id: "road-opens",
        title: "上路之后，路线开始随着他们的兴趣改变形状",
        image: { src: "/assets/traveler-stories/sara-dali-lijiang/coordination-baisha.webp", alt: "家庭关于沙溪与白沙安排的脱敏协调记录截图", caption: "一次临时调整，已裁切脱敏", note: "真实接待沟通记录，已移除个人标识", fit: "contain" },
        blocks: [
          { type: "paragraph", text: "第二天的沟通，正好说明了这种安排如何运转。家庭把出发时间调整到中午左右，并发来新的顺序：先去沙溪先锋书店，再到白沙吃午餐、逛村落，最后前往丽江的酒店。" },
          { type: "paragraph", text: "司机确认了调整。之后的消息显示，司机已经到达停车区域，而家庭还在镇上，并继续确认见面位置。记录保留了这次请求与协调过程，但不会把没有明确记录的后续细节写成既成事实。" },
          { type: "emphasis", text: "私人包车最有价值的地方，是让行程成为方向，而不是时间表。" },
        ],
      },
      {
        id: "why-private-car",
        title: "为什么这种方式特别适合云南",
        blocks: [
          { type: "paragraph", text: "大理到丽江之间的变化，不只是地图上的距离。它还包括从湖畔城镇到白族村落，从集市早晨到古城街巷，从原本计划前往的地方，到车窗外偶然留意到的风景。" },
          { type: "paragraph", text: "对于已经自行选择住宿、也清楚自己喜欢看什么的家庭来说，私人司机包车处在完全自由行与传统跟团之间：节奏仍然属于自己，道路、停车与当地时间安排交给熟悉区域的人；当语言沟通变得不顺时，还有当地协调者可以联系。" },
          { type: "paragraph", text: "这正是这个西班牙家庭的旅程形状：不是被打包好的体验，也不是完全交给运气的假期，而是一条准备充分、四周仍然留有余地的路线。" },
        ],
      },
      {
        id: "room-left",
        title: "一段仍然留有余地的旅程",
        blocks: [
          { type: "paragraph", text: "客户提供的照片并没有为每一个停留点留下详细说明，这个故事也不需要替它们补出一个地点。照片记录了云南开阔的山光，也记录了传统建筑旁的家庭身影——旅行结束后，行程的先后或许会变得模糊，但这些画面仍然会留下来。" },
          { type: "paragraph", text: "书面记录清楚地呈现了另一件事：一个家庭提出了自己想要的自由，旅行设计师用一条尊重这种自由的路线回应，而当地团队在需要时保持足够近，让实际沟通不至于变成负担。" },
          { type: "paragraph", text: "对于第一次以家庭为单位走过云南的旅人来说，余地本身就是意义。它可以留给刚好开市的集市、值得多待半小时的村落、当天才决定的午餐，以及在计划需要移动时，知道有人会帮忙的从容。" },
        ],
      },
    ],
    gallery: [
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-yunnan-mountain-view.webp", alt: "一个西班牙家庭从山景处望向云南山谷", caption: "望向山谷", note: "客户授权实拍图", position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-mountain-viewpoint.webp", alt: "一家人在云南山景观景处停留", caption: "山景之上的停留", note: "客户授权实拍图", position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-mountain-group.webp", alt: "一个西班牙四口之家在云南山景处合影", caption: "一起上路", note: "客户授权实拍图", position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-outdoors.webp", alt: "一家四口在云南户外合影", caption: "云南旅途中的家庭合影", note: "客户授权实拍图", position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-traditional-architecture.webp", alt: "一个西班牙家庭在云南传统建筑旁合影", caption: "沿途的传统建筑", note: "客户授权实拍图", position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-courtyard.webp", alt: "一家人在云南传统院落旁停留", caption: "传统院落旁的停留", note: "客户授权实拍图", position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-architecture-portrait.webp", alt: "家庭成员在云南传统建筑旁留影", caption: "旅程中的一个近景", note: "客户授权实拍图", position: "center" },
      { src: "/assets/traveler-stories/sara-dali-lijiang/spanish-family-yunnan-viewpoint.webp", alt: "一个西班牙家庭在云南山景观景处合影", caption: "云南的山光", note: "客户授权实拍图", position: "center" },
    ],
    related: [
      { title: "云南私人司机", href: "/journeys", note: "保留自己的路线，也保留当地支持。" },
      { title: "大理旅行指南", href: "/dali-travel-guide", note: "村落、洱海与更慢的开始。" },
      { title: "大理周边与沙溪小众去处", href: "/dali-hidden-gems-off-the-beaten-path", note: "那些位于主要景点之间的地方。" },
      { title: "丽江旅行指南", href: "/lijiang-travel-guide", note: "让丽江自然地进入更长的云南路线。" },
    ],
    ctaTitle: "规划一段你真正想留意的云南旅程。",
    ctaText: "告诉我们同行者、已经有的想法，以及你希望每天留下多少空间。我们会围绕你们来设计这条路。",
    ctaLabel: "开始规划私人旅程",
  },
};
