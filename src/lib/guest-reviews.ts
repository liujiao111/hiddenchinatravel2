type GuestReview = {
  id: string;
  topic: [string, string];
  quote: string;
  translation: string;
  source: "Trustpilot" | "WhatsApp" | "Email" | "WeChat";
  href: string;
  hrefZh?: string;
  storySlug?: string;
  storyFocus?: "driver" | "planning";
  storyAnchor?: string;
  receivedBeforeDeparture?: boolean;
};

export const guestReviews: GuestReview[] = [
  {
    id: "melissa-planning",
    storyFocus: "planning",
    topic: ["Melissa, Singapore · Trip planning", "Melissa，新加坡 · 行程规划"],
    quote: "What truly set Mr. Joy Liu and Hidden China apart was their attentive, responsive support throughout the trip.",
    translation: "真正让 Joy Liu 先生和 Hidden China 脱颖而出的，是他们在整个旅程中细心周到、及时响应的服务支持。",
    source: "WeChat",
    href: "/assets/traveler-stories/melissa/planning-review-en.webp",
    hrefZh: "/assets/traveler-stories/melissa/planning-review-zh.webp",
    storySlug: "singapore-family-yunnan-private-tour",
    receivedBeforeDeparture: true,
  },
  {
    id: "melissa-driver",
    storyFocus: "driver",
    storyAnchor: "mr-zi",
    topic: ["Melissa, Singapore · Private driver", "Melissa，新加坡 · 私人司机"],
    quote: "What touched us most, however, was his genuine patience, warmth, and sense of responsibility.",
    translation: "最令我们感动的是他真诚的耐心、温暖以及高度的责任感。",
    source: "WeChat",
    href: "/assets/traveler-stories/melissa/driver-review-en.webp",
    hrefZh: "/assets/traveler-stories/melissa/driver-review-zh.webp",
    storySlug: "singapore-family-yunnan-private-tour",
    receivedBeforeDeparture: true,
  },
  {
    id: "six-day-yunnan",
    topic: ["Six days in Yunnan", "云南六日游"],
    quote: "The itinerary was well paced, covering Kunming, Dali and Lijiang without feeling rushed.",
    translation: "行程节奏安排得很好，走了昆明、大理和丽江，也没有觉得赶。",
    source: "Trustpilot",
    href: "https://www.trustpilot.com/reviews/6af401bf984a3b19f3520289",
  },
  {
    id: "lijiang-family",
    topic: ["A family trip to Lijiang", "丽江家庭游"],
    quote: "Our driver-guide was genuinely one of the best guides I’ve ever travelled with.",
    translation: "我们的司机兼导游，真的是我旅行中遇到过的最好的导游之一。",
    source: "Trustpilot",
    href: "https://www.trustpilot.com/reviews/6af7e54f65e6efb74bf60a38",
  },
  {
    id: "recommendation",
    topic: ["Recommending the trip", "推荐给朋友"],
    quote: "I’ll gladly recommend your tour to my friends. Your service is very awesome.",
    translation: "我很乐意把你们的行程推荐给朋友。你们的服务太棒了。",
    source: "WhatsApp",
    href: "/assets/guest-reviews/recommendation.webp",
  },
  {
    id: "stone-forest",
    topic: ["Visiting the Stone Forest", "石林游览"],
    quote: "Stone forest is so beautiful. Everything went so smoothly and well",
    translation: "石林太美了，一切都很顺利。",
    source: "WhatsApp",
    href: "/assets/traveler-stories/melissa/stone-forest-messages.webp",
    storySlug: "singapore-family-yunnan-private-tour",
    receivedBeforeDeparture: true,
  },
  {
    id: "trip-planning",
    topic: ["Planning the trip", "行前沟通"],
    quote: "Just want to tell you that I really appreciate your service!",
    translation: "就是想告诉你，我真的很感谢你们的服务！",
    source: "Email",
    href: "/assets/guest-reviews/trip-planning.webp",
  },
];
