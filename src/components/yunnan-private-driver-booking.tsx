"use client";

import { CatalogProductCard } from "@/components/catalog-product-card";
import { driverDirectPrices, DRIVER_FULL_ORDER_TEST_ID, DRIVER_FULL_ORDER_TEST_ROUTE } from "@/lib/driver-direct-prices";
import { driverUsd, driverMultiDayTotalUsd } from "@/lib/driver-usd-prices";
import { EnquirySelect } from "@/components/enquiry-select";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { getAttribution } from "@/lib/attribution";
import { generateLeadId } from "@/lib/whatsapp";
import { AdsMeasurement } from "@/components/ads-measurement";
import { createFormTracking } from "@/lib/lead-ref-client";
import { driverGaClientId, trackEvent, trackEcommerceEvent, trackAcceptedEnquiry } from "@/lib/analytics";
import { LocaleLink as Link } from "@/components/locale-link";
import { airportTransferCatalog, chinaServiceDate, isOutsideTransferArea, transferGuidePrice, transferStartingPrice } from "@/lib/driver-airport-transfers";
import { filterDriverProducts } from "@/lib/driver-product-filter";
import type { DriverStripeTestMode } from "@/lib/stripe-test";

type Locale = "en" | "zh";
type Category = "arrival" | "intercity" | "day" | "multi";
type CatalogTab = "popular" | Category;
type ProductId =
  | "kunming-arrival" | "dali-arrival" | "lijiang-arrival" | "shangri-la-arrival"
  | "dali-lijiang-direct" | "dali-lijiang-shaxi" | "lijiang-shangri-la" | "lijiang-tlg-shangri-la"
  | "kunming-day" | "dali-day" | "lijiang-day" | "shangri-la-day"
  | "multi-short" | "multi-long" | "driver-full-order-usd1-test";
const serviceCities = [
  { value: "kunming", en: "Kunming", zh: "昆明" },
  { value: "dali", en: "Dali", zh: "大理" },
  { value: "lijiang", en: "Lijiang", zh: "丽江" },
  { value: "shangri-la", en: "Shangri-La", zh: "香格里拉" },
] as const;
type ServiceCity = typeof serviceCities[number]["value"];

const serviceFilters = [
  { key: "popular", id: "popular-driver-routes", en: "Popular Routes", zh: "热门包车路线", shortEn: "Popular", shortZh: "热门路线" },
  { key: "multi", id: "multi-day-private-driver", en: "Multi-Day Yunnan Driver", zh: "云南自由行多日包车", shortEn: "Multi-day", shortZh: "多日包车" },
  { key: "day", id: "private-car-by-day", en: "Full-Day Private Car Hire", zh: "一日观光包车", shortEn: "Day hire", shortZh: "一日观光" },
  { key: "intercity", id: "intercity-transfers", en: "Intercity Transfers", zh: "跨城接送", shortEn: "Intercity", shortZh: "跨城接送" },
  { key: "arrival", id: "airport-station-transfers", en: "Airport & Station", zh: "机场／高铁站接送", shortEn: "Airport", shortZh: "机场接送" },
] as const;

// Shown first in this exact order on the default tab so travellers see a short,
// curated list instead of the full catalogue.
const popularProductIds: readonly ProductId[] = [
  "dali-lijiang-shaxi",
  "dali-lijiang-direct",
  "lijiang-shangri-la",
  "lijiang-tlg-shangri-la",
  "multi-short",
];

type FormKind = "standard" | "custom";
type NamedOption = { value: string; en: string; zh: string };
type Product = {
  id: ProductId; category: Category; cities: ServiceCity[]; departureCities?: ServiceCity[]; en: string; zh: string;
  detailEn: string; detailZh: string; photo: string;
  routes?: NamedOption[];
};

const products: Product[] = [
  {
    id: "dali-lijiang-direct", category: "intercity", cities: ["dali", "lijiang"], departureCities: ["dali", "lijiang"],
    en: "Dali ↔ Lijiang Direct", zh: "大理 ↔ 丽江 · 直达",
    detailEn: "Direct hotel-to-hotel service without sightseeing stops.",
    detailZh: "酒店到酒店直达，不含观光停靠。",
    photo: "/assets/partners/vehicles/7_seats_mpv_private_car_front.webp",
    routes: [
      { value: "Dali → Lijiang direct", en: "Dali → Lijiang", zh: "大理 → 丽江" },
      { value: "Lijiang → Dali direct", en: "Lijiang → Dali", zh: "丽江 → 大理" },
    ]
  },
  {
    id: "dali-lijiang-shaxi", category: "intercity", cities: ["dali", "lijiang"], departureCities: ["dali", "lijiang"],
    en: "Dali ↔ Lijiang via Shaxi", zh: "大理 ↔ 丽江 · 途经沙溪",
    detailEn: "A scenic transfer with an agreed stop in Shaxi Ancient Town.",
    detailZh: "在沙溪古镇停留，观光时间需提前约定。",
    photo: "/assets/destinations/yunnan/shaxi.webp",
    routes: [
      { value: "Dali → Shaxi → Lijiang", en: "Dali → Shaxi → Lijiang", zh: "大理 → 沙溪 → 丽江" },
      { value: "Lijiang → Shaxi → Dali", en: "Lijiang → Shaxi → Dali", zh: "丽江 → 沙溪 → 大理" },
    ]
  },
  {
    id: "lijiang-shangri-la", category: "intercity", cities: ["lijiang", "shangri-la"], departureCities: ["lijiang", "shangri-la"],
    en: "Lijiang ↔ Shangri-La", zh: "丽江 ↔ 香格里拉",
    detailEn: "Private transfer between Lijiang and Shangri-La.",
    detailZh: "丽江与香格里拉之间的私人接送。",
    photo: "/assets/destinations/yunnan/shangri-la.webp",
    routes: [
      { value: "Lijiang → Shangri-La", en: "Lijiang → Shangri-La", zh: "丽江 → 香格里拉" },
      { value: "Shangri-La → Lijiang", en: "Shangri-La → Lijiang", zh: "香格里拉 → 丽江" },
    ]
  },
  {
    id: "lijiang-tlg-shangri-la", category: "intercity", cities: ["lijiang", "shangri-la"], departureCities: ["lijiang"],
    en: "Lijiang → Tiger Leaping Gorge → Shangri-La",
    zh: "丽江 → 虎跳峡 → 香格里拉",
    detailEn: "One-way journey with a planned Tiger Leaping Gorge visit.",
    detailZh: "单向路线，包含提前约定的虎跳峡停留。",
    photo: "/assets/destinations/yunnan/tiger-leaping.webp",
    routes: [{ value: "Lijiang → Tiger Leaping Gorge → Shangri-La", en: "Lijiang → Tiger Leaping Gorge → Shangri-La", zh: "丽江 → 虎跳峡 → 香格里拉" }]
  },
  {
    id: "kunming-day", category: "day", cities: ["kunming"],
    en: "Kunming Private Day Trip", zh: "昆明周边一日游包车",
    detailEn: "Explore Stone Forest, Dianchi Lake, Haigeng Dam, Western Hills, Green Lake or Kunming Old Street on an agreed day route. All transport costs included.",
    detailZh: "可选石林、滇池、海埂大坝、西山、翠湖、昆明老街等周边一日游参考景点；约定行程内车费、油费、高速费和停车费全包。",
    photo: "/assets/blog/kunming-travel-guide/cover-stone-forest.webp",
  },
  {
    id: "dali-day", category: "day", cities: ["dali"],
    en: "Dali Private Day Trip", zh: "大理周边一日游包车",
    detailEn: "Explore Erhai Lake loop, Xizhou, Shuanglang, Dali Old Town, Three Pagodas, Zhoucheng or Shaping Market on your planned day route.",
    detailZh: "可选环洱海、喜洲、双廊、大理古城、崇圣寺三塔、周城及沙坪集市等周边景点，按约定一日行程全包交通费用。",
    photo: "/assets/destinations/yunnan/dali-erhai-cover.webp",
  },
  {
    id: "lijiang-day", category: "day", cities: ["lijiang"],
    en: "Lijiang Private Day Trip", zh: "丽江周边一日游包车",
    detailEn: "Discover Jade Dragon Snow Mountain, Blue Moon Valley, Baisha, Shuhe, Yuhu Village or Lashihai on an agreed day route.",
    detailZh: "可选玉龙雪山、蓝月谷、白沙古镇、束河古镇、玉湖村、拉市海等周边一日游景点，按约定行程全包交通费用。",
    photo: "/assets/destinations/yunnan/blue-moon.webp",
  },
  {
    id: "shangri-la-day", category: "day", cities: ["shangri-la"],
    en: "Shangri-La Private Day Trip", zh: "香格里拉周边一日游包车",
    detailEn: "Explore Pudacuo National Park, Songzanlin Monastery, Dukezong Ancient Town, Napa Lake or local viewpoints on an agreed day route.",
    detailZh: "可选普达措国家公园、松赞林寺、独克宗古城、纳帕海及周边观景地，按约定一日行程全包交通费用。",
    photo: "/assets/blog/best-time-to-visit-yunnan/cover-pudacuo-autumn.webp",
  },  {
    id: "multi-short", category: "multi", cities: ["kunming", "dali", "lijiang", "shangri-la"],
    en: "Yunnan Free-Travel Private Driver · 1–6 Days", zh: "云南自由行多日包车 · 1–6天",
    detailEn: "US$180/day for five-seat, or US$210/day for seven-seat. Pay a 20% deposit after selecting dates, days and an agreed route. Fuel, tolls and parking included.",
    detailZh: "5座车 US$180/天，7座车 US$210/天。选择日期、天数及路线，按总价支付20%定金，油费、高速和停车全包。",
    photo: "/assets/destinations/yunnan/dali-erhai-cover.webp",
  },
  {
    id: "multi-long", category: "multi", cities: ["kunming", "dali", "lijiang", "shangri-la"],
    en: "Yunnan Free-Travel Private Driver · 7+ Days", zh: "云南自由行多日包车 · 7天及以上",
    detailEn: "US$150/day for five-seat, or US$180/day for seven-seat. Pay a 20% deposit for the agreed trip. Fuel, tolls and parking included.",
    detailZh: "5座车 US$150/天，7座车 US$180/天。按约定总价支付20%定金，油费、高速和停车全包。",
    photo: "/assets/destinations/yunnan/shangri-la.webp",
  },

  {
    id: "kunming-arrival", category: "arrival", cities: ["kunming"],
    en: "Kunming Airport & Railway Station Transfer", zh: "昆明机场与火车站接送",
    detailEn: "Private transfers between Kunming Changshui Airport, Kunming Railway Station or Kunming South Railway Station and major hotel areas.",
    detailZh: "提供昆明长水国际机场、昆明站及昆明南站与昆明主要酒店区域之间的私人接送服务。",
    photo: "/assets/blog/kunming-travel-guide/kunming-city.webp",
  },
  {
    id: "dali-arrival", category: "arrival", cities: ["dali"],
    en: "Dali Airport & Railway Station Transfer", zh: "大理机场与火车站接送",
    detailEn: "Private transfers between Dali Fengyi Airport, Dali Railway Station, Xiaguan, Dali Old Town, Xizhou and Shuanglang.",
    detailZh: "提供大理凤仪机场、大理站与下关、大理古城、喜洲及双廊之间的私人接送服务。",
    photo: "/assets/destinations/yunnan/dali-erhai-cover.webp",
  },
  {
    id: "lijiang-arrival", category: "arrival", cities: ["lijiang"],
    en: "Lijiang Airport & Railway Station Transfer", zh: "丽江机场与火车站接送",
    detailEn: "Private transfers between Lijiang Sanyi International Airport, Lijiang Railway Station, Lijiang Old Town, Shuhe and Baisha.",
    detailZh: "提供丽江三义国际机场、丽江站与丽江古城、束河古镇及白沙古镇之间的私人接送服务。",
    photo: "/assets/destinations/yunnan/lijiang.webp",
  },
  {
    id: "shangri-la-arrival", category: "arrival", cities: ["shangri-la"],
    en: "Shangri-La Airport & Railway Station Transfer", zh: "香格里拉机场与火车站接送",
    detailEn: "Private transfers between Diqing Shangri-La Airport, Shangri-La Railway Station, Dukezong Ancient Town, central Shangri-La and the Songzanlin area.",
    detailZh: "提供迪庆香格里拉机场、香格里拉站与独克宗古城、香格里拉市区及松赞林寺片区之间的私人接送服务。",
    photo: "/assets/destinations/yunnan/shangri-la.webp",
  },
  { id: "driver-full-order-usd1-test", category: "intercity", cities: ["kunming"],
    en: "US$1 Full Booking Payment Test — No Transport", zh: "US$1 完整订单付款测试（不含用车服务）",
    detailEn: "Internal payment verification only. A real US$1 charge; NO transport or booking service.",
    detailZh: "仅用于内部验收，将真实扣款 US$1，不提供包车、接送或旅游服务。",
    photo: "/assets/partners/vehicles/five-seat-car-exterior-01.webp",
    routes: [{ value: DRIVER_FULL_ORDER_TEST_ROUTE, en: "Payment test only — no transport", zh: "仅支付测试 — 不提供接送" }],
  },


];

const fiveSeat = "Five-seat car";
const sevenSeat = "Seven-seat car";
export function DriverPicker({ name, type, label, min }: { name: string; type: "date" | "time"; label: string; min?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return <div className="driver-picker">
    <input ref={input} type={type} name={name} required min={min} aria-label={label} />
    <button type="button" aria-label={label} onClick={() => {
      const field = input.current;
      if (!field) return;
      field.focus();
      try { field.showPicker?.(); } catch { /* The focused input remains editable. */ }
    }}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {type === "date" ? <path d="M4 6h16v14H4zM4 10h16M8 4v4m8-4v4" /> : <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>}
      </svg>
    </button>
  </div>;
}

function DriverEnquiryForm({ locale, kind, serviceId }: { locale: Locale; kind: FormKind; serviceId?: ProductId }) {
  const zh = locale === "zh";
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [vehicle, setVehicle] = useState(fiveSeat);
  const [hubId, setHubId] = useState("");
  const [arrivalDirection, setArrivalDirection] = useState("");
  const [hotelArea, setHotelArea] = useState("");
  const [stationTransfer, setStationTransfer] = useState(false);
  const idRef = useRef<string | null>(null);
  const leadRef = useRef<string | null>(null);
  const submissionKey = useRef<string | null>(null);
  const [orderPath, setOrderPath] = useState("");
  const startedRef = useRef(false);
  const service = products.find(p => p.id === serviceId);
  const transfer = airportTransferCatalog[serviceId ?? ""];
  const isArrival = service?.category === "arrival";
  const isDaliArrival = serviceId === "dali-arrival";
  const isLijiangArrival = serviceId === "lijiang-arrival";
  const isShangriLaArrival = serviceId === "shangri-la-arrival";
  const hub = transfer?.hubs.find(option => option.value === hubId);
  const isStationTransfer = serviceId === "kunming-arrival" && hubId === "kmg" && stationTransfer;
  const secondHub = isStationTransfer ? transfer?.hubs.find(option => option.value === "south") : undefined;
  const selectedArea = transfer?.areas.find(option => option.value === hotelArea);
  const priceArea = secondHub?.value || hotelArea;
  const vehiclePrice = vehicle === fiveSeat ? "five" : vehicle === sevenSeat ? "seven" : undefined;
  const isMulti = service?.category === "multi";
  const guidePrice = isArrival
    ? transferGuidePrice(serviceId ?? "", hubId, priceArea, arrivalDirection, vehiclePrice)
    : isMulti ? undefined : vehiclePrice ? driverDirectPrices[serviceId ?? ""]?.[vehiclePrice] : undefined;
  // Route and timing are agreed at checkout; day-trip fee covers listed nearby attractions, subject to normal access conditions.
  const onlinePayable = kind === "standard" && (isMulti ? vehiclePrice !== undefined : guidePrice !== undefined);
  const outsideArea = !isStationTransfer && isOutsideTransferArea(hotelArea);
  const isPickup = arrivalDirection === "pickup";
  const transportHub = secondHub && !isPickup ? secondHub : hub;
  const isAirport = transportHub?.kind === "airport";
  const transportLabel = !transportHub ? (zh ? "航班号／车次" : "Flight / train number")
    : isAirport ? (zh ? "航班号" : "Flight number") : (zh ? "车次" : "Train number");
  const requiresArrivalDetails = Boolean(isPickup || secondHub);
  const timeLabel = requiresArrivalDetails ? (zh ? "预计抵达时间" : "Scheduled arrival time") : (zh ? "期望接客时间" : "Preferred pickup time");
  const hubType = !hub ? (zh ? "机场／火车站" : "Airport / railway station")
    : hub.kind === "airport" ? (zh ? "机场" : "Airport") : (zh ? "火车站" : "Railway station");
  const pickupLabel = secondHub ? (zh ? "机场 → 昆明南站（接机）" : "Airport → Kunming South Railway Station (airport pickup)")
    : zh ? `${hubType} → 酒店（${hub ? hub.kind === "airport" ? "接机" : "接站" : "接机／接站"}）` : `${hubType} → hotel (pickup)`;
  const dropoffLabel = secondHub ? (zh ? "昆明南站 → 机场（接站）" : "Kunming South Railway Station → airport (railway pickup)")
    : zh ? `酒店 → ${hubType}（${hub ? hub.kind === "airport" ? "送机" : "送站" : "送机／送站"}）` : `Hotel → ${hubType} (drop-off)`;
  const isDay = service?.category === "day";
  const [multiDays, setMultiDays] = useState(serviceId === "multi-long" ? 7 : 1);
  const multiTotal = isMulti && vehiclePrice ? driverMultiDayTotalUsd(multiDays, vehicle === sevenSeat) : 0;
  const multiDeposit = Math.round(multiTotal * 0.2 * 100) / 100;
  const isIntercity = service?.category === "intercity";
  const isFullOrderTest = serviceId === DRIVER_FULL_ORDER_TEST_ID;
  const title = kind === "custom" ? (zh ? "提交定制／多日包车需求" : "Request a Custom or Multi-Day Driver") : (zh ? "选择服务选项与日期" : "Select Your Transfer Details");
  const formName = kind === "custom" ? "yunnan_driver_custom" : "yunnan_driver_product";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || status === "success") return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") || "").trim();
    const whatsapp = String(values.get("whatsapp") || "").trim();
    if (!email && !whatsapp) {
      setError(zh ? "邮箱或 WhatsApp 至少填写一项。" : "Please enter either an email address or WhatsApp number.");
      setStatus("error"); return;
    }
    if (whatsapp && (!/^\+[0-9\s().-]{7,24}$/.test(whatsapp) || whatsapp.replace(/\D/g, "").length < 8)) {
      setError(zh ? "请填写带国家区号的 WhatsApp 号码。" : "Please include your WhatsApp country code, e.g. +65 1234 5678.");
      setStatus("error"); return;
    }
    const adults = Number(values.get("travelers") || 0);
    const children = Number(values.get("children") || 0);
    const luggage = Number(values.get("luggage") || 0);
    if (isArrival && (!Number.isInteger(adults) || adults < 1 || !Number.isInteger(children) || children < 0 || !Number.isInteger(luggage) || luggage < 0 || !vehicle)) {
      setError(zh ? "请填写有效人数、大行李箱数量和车型，成人至少1人。" : "Select a vehicle and enter valid passenger and luggage counts, including at least one adult.");
      setStatus("error"); return;
    }
    if (kind === "standard" && vehicle === fiveSeat && (adults + children > 3 || luggage > 3)) {
      setError(isArrival
        ? (adults + children > 3
          ? (zh ? "标准5座车建议最多3位乘客，请选择7座商务车或提交人工确认。" : "For more than 3 passengers, select a seven-seat vehicle or request a manual quote.")
          : (isDaliArrival || isLijiangArrival || isShangriLaArrival)
            ? (zh ? "超过3个大行李箱，请选择7座商务车或更大车型以便人工确认。" : "For more than 3 large suitcases, choose a seven-seat MPV or select a larger vehicle for a manual quote.")
            : (zh ? "标准5座车最多可放3个大行李箱，建议选择7座商务车。" : "A five-seat car fits up to 3 large suitcases. Please select a seven-seat vehicle."))
        : zh ? "标准5座车型建议最多3位乘客、3个大箱；请改选7座或更大车型。" : "For over 3 passengers or 3 large cases, select a seven-seat or larger vehicle.");
      setStatus("error"); return;
    }
    if (vehicle === sevenSeat && adults + children > 6) {
      setError(zh ? "7座车最多可乘坐6位旅客，请改选更大车型。" : "Select a larger vehicle for more than six travellers.");
      setStatus("error"); return;
    }
    if (kind === "standard" && vehicle === sevenSeat && luggage > 5) {
      setError(zh ? "7座车的行李空间可能不足，请选择更大车型并人工确认。" : "For more than five large suitcases, request a larger vehicle and a manual quote.");
      setStatus("error"); return;
    }
    const travelDate = String(values.get("date") || "");
    const localToday = new Date(); localToday.setHours(0, 0, 0, 0);
    if (!travelDate || (isArrival ? travelDate < chinaServiceDate() : new Date(travelDate + "T00:00:00") < localToday)) {
      setError(zh ? "请选择今天或之后的服务日期。" : "Please select today or a future date.");
      setStatus("error"); return;
    }
    const endDate = String(values.get("endDate") || "");
    if ((kind === "custom" || isMulti) && endDate && endDate < travelDate) {
      setError(zh ? "结束日期不能早于出发日期。" : "The end date cannot be before the start date.");
      setStatus("error"); return;
    }
    const hotel = String(values.get("hotel") || "").trim();
    const transportNumber = String(values.get("transportNumber") || "").trim();
    const serviceTime = String(values.get("serviceTime") || "");
    const pickupTime = String(values.get("pickupTime") || "");
    if (kind === "standard" && !isArrival && !/^([01]\d|2[0-3]):[0-5]\d$/.test(pickupTime)) {
      setError(zh ? "请选择首日接客时间。" : "Please choose your pickup time."); setStatus("error"); return;
    }
    const direction = isArrival ? (isPickup ? pickupLabel : dropoffLabel) : String(values.get("direction") || "");
    if (isArrival && (!hub || !["pickup", "dropoff"].includes(arrivalDirection)
      || (!secondHub && (!selectedArea || !hotel)) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(serviceTime)
      )) {
      setError(zh ? "请确认交通枢纽、接送方向、地址和服务时间。" : "Please confirm the hub, direction, address and service time.");
      setStatus("error"); return;
    }
    if (isIntercity && !service?.routes?.some(r => r.value === direction)) {
      setError(zh ? "请选择路线方向。" : "Select a valid route direction.");
      setStatus("error"); return;
    }
    const hubName = hub ? hub[locale] : "";
    const secondLocation = secondHub ? secondHub[locale] : hotel;
    const pickup = isArrival ? (isPickup ? hubName : secondLocation) : String(values.get("pickup") || "");
    const dropoff = isArrival ? (isPickup ? secondLocation : hubName) : (String(values.get("dropoff") || "") || (isDay ? pickup : ""));
    const route = String(values.get("route") || "");
    const notes = String(values.get("notes") || "");
    const days = isMulti ? String(values.get("days") || "") : kind === "custom" ? String(values.get("days") || "") : isDay ? "1 day" : "1 transfer";
    const multiCount = Number(days);
    if (isMulti && (!Number.isInteger(multiCount) || multiCount < (serviceId === "multi-long" ? 7 : 1) || multiCount > (serviceId === "multi-long" ? 45 : 6))) {
      setError(zh ? "请填写符合该套餐的包车天数。" : "Enter a valid number of days for this product."); setStatus("error"); return;
    }
    if (isMulti && endDate) {
      const expectedEnd = new Date(travelDate + "T00:00:00Z");
      if (!Number.isFinite(expectedEnd.getTime())) {
        setError(zh ? "日期无效，请重新选择。" : "Invalid travel date."); setStatus("error"); return;
      }
      expectedEnd.setUTCDate(expectedEnd.getUTCDate() + multiCount - 1);
      if (endDate !== expectedEnd.toISOString().slice(0, 10)) {
        setError(zh ? "结束日期和包车天数不一致，请核对。" : "The end date must match the selected number of days.");
        setStatus("error"); return;
      }
    }
    const serviceName = service?.en || "Custom & Multi-Day Driver";
    idRef.current ??= crypto.randomUUID();
    leadRef.current ??= generateLeadId();
    submissionKey.current ??= crypto.randomUUID();
    const detail = [
      "PRODUCT ID: " + (service?.id || "custom-multi-day"),
      "CATEGORY: " + (service?.category || "custom"),
      "Service: " + serviceName,
      "Travel date: " + travelDate,
      "Pickup time: " + (pickupTime || (isArrival ? serviceTime : "Not provided")) + " (China time)",
      ...(kind === "custom" ? ["Travel end date: " + (String(values.get("endDate") || "") || "Not supplied")] : []),
      "Direction / selected route: " + (direction || "Custom"),
      "Airport / railway station: " + (hub?.en || "Not applicable"),
      "Hotel service area: " + (!secondHub && selectedArea ? selectedArea.en : "Not applicable"),
      ...(isArrival ? [
        "Hotel address: " + (hotel || "Not applicable"),
        (transportHub?.kind === "railway" ? "Train number: " : "Flight number: ") + (transportNumber || "Not supplied"),
        (requiresArrivalDetails ? "Scheduled arrival time: " : "Preferred pickup time: ") + serviceTime + " (China time)",
      ] : ["Arrival / departure flight or train: Not supplied"]),
      "Pickup: " + pickup,
      "Drop-off: " + dropoff,
      "Vehicle requested: " + vehicle,
      isMulti ? `Online total: USD ${multiTotal}; 20% deposit: USD ${multiDeposit}` : guidePrice === undefined ? "Price: manual quote" : "Online guide price: USD " + driverUsd(guidePrice) + " per vehicle",
      "Passengers: " + adults + " adults, " + children + " children",
      "Large suitcases: " + luggage,
      "Duration: " + days,
      "Stops / day plan: " + route,
      "Requirements: " + notes,
      onlinePayable ? "Status: Checkout created; payment NOT yet completed; allocation pending" : "Status: enquiry only; no price, vehicle or payment confirmed",
      "Source page: " + window.location.href,
    ].join("\n").slice(0, 2900);
    const payload = {
      name: String(values.get("name") || ""),
      email, whatsapp, travelTiming: travelDate,
      tripLength: days.slice(0, 80), adults, children,
      destinations: (direction || route || serviceName).slice(0, 700),
      budget: "Please advise", comfort: "Please advise", interests: [] as string[],
      notes: detail, website: String(values.get("website") || ""),
      consent: values.get("consent") === "yes",
      attribution: getAttribution(), conversionPage: window.location.pathname,
      tracking: createFormTracking(leadRef.current, formName, service?.id || "custom-multi-day", values.get("adsMeasurement")),
      requestId: idRef.current,
      driverOrder: {
        checkout: onlinePayable, productId: serviceId, checkoutTest: isFullOrderTest, analyticsClientId: driverGaClientId(), vehicleCode: vehicle, directionCode: String(values.get("direction") || ""), luggage,
         pickupTime,
         ...(isMulti ? { days: multiCount, deposit: true, endDate } : {}),
        submissionKey: submissionKey.current, locale, service: service ? (zh ? service.zh : service.en) : title,
        route: direction || route, pickup, dropoff, vehicle: zh
          ? (vehicle === fiveSeat ? "5座车" : vehicle === sevenSeat ? "7座商务车" : "更大车型") : vehicle,
        notes, guideFen: isMulti ? multiTotal * 100 : guidePrice === undefined ? null : driverUsd(guidePrice) * 100,
        ...(isArrival ? { airportTransfer: {
          productId: serviceId, hubId, direction: arrivalDirection, hotelArea: secondHub ? "" : hotelArea,
          stationTransfer: Boolean(secondHub), hotel, transportNumber, serviceTime, vehicle, luggage, notes,
        } } : {}),
      },
    };
    setStatus("sending"); setError("");
    try {
      const response = await fetch("/api/custom-journey", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok || data.success !== true) throw new Error(data.error || "Could not send your request.");
      if (onlinePayable) {
        if (typeof data.checkoutUrl !== "string") throw new Error(zh ? "未能创建付款链接，请重试。" : "Could not create checkout. Please try again.");
        const url = new URL(data.checkoutUrl, window.location.origin);
        if (url.protocol !== "https:" || (url.hostname !== "checkout.stripe.com" && url.origin !== window.location.origin)) throw new Error("Invalid checkout URL.");
        trackEvent("generate_lead", {
          form_name: formName, lead_type: "private_driver_checkout_started",
          product_id: service?.id || "custom-multi-day", service_category: service?.category || "custom",
          vehicle_requested: vehicle, event_id: idRef.current, lead_id: leadRef.current || undefined,
          page_path: window.location.pathname,
        });
        trackEvent("driver_checkout_started", {
          product_id: service?.id || "custom-multi-day", service_category: service?.category || "custom",
          page_path: window.location.pathname,
        });
        if (data.currency === "USD" && (data.paymentType === "full" || data.paymentType === "deposit") && Number.isSafeInteger(data.amountDueFen)) {
          trackEcommerceEvent("begin_checkout", {
            amountDueFen: data.amountDueFen,
            productId: service?.id || "custom-multi-day",
            paymentType: data.paymentType,
            serviceCategory: service?.category || "custom",
          });
        }
        window.location.assign(url.href);
        return;
      }
      trackAcceptedEnquiry(data, {
        form_name: formName, lead_type: kind === "custom" ? "private_driver_custom" : "private_driver_product",
        product_id: service?.id || "custom-multi-day", service_category: service?.category || "custom",
        service_direction: isArrival ? arrivalDirection : direction || undefined, hotel_area: isArrival && !secondHub ? hotelArea || undefined : undefined, vehicle_requested: vehicle,
        event_id: idRef.current, lead_id: leadRef.current || undefined, page_path: window.location.pathname,
      });
      if (typeof data.orderPath === "string") setOrderPath(data.orderPath);
      setStatus("success");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : (zh ? "发送失败，请重试。" : "Please try again."));
      setStatus("error");
    }
  }

  if (status === "success") return <div className="driver-form-success site-notice" role="status">
    <h3>{zh ? "已收到包车需求" : "We received your driver request"}</h3>
    <p>{zh ? "我们会确认路线、车型、车源和价格，再联系你。尚未收取任何款项，预订也尚未确认。" : "We will verify the route, car and total price and contact you. No payment was taken and this is not yet a confirmed booking."}</p>
    {orderPath ? <p><a href={orderPath}>{zh ? "查看我的包车申请" : "View my driver request"}</a></p> : null}
    <Link href="/licensed-operator">{zh ? "查看持证旅行社信息" : "View the licensed operator"}</Link>
  </div>;

  return <form className="contact-form driver-form" onSubmit={submit} onFocus={() => {
    if (!startedRef.current) {
      startedRef.current = true;
      trackEvent("driver_enquiry_form_start", { form_name: formName, product_id: service?.id || "custom-multi-day", page_path: window.location.pathname });
    }
  }}>
    <h3>{title}</h3>
    {service ? <p className="driver-form-selection">{zh ? "当前产品：" : "Your product: "}<strong>{zh ? service.zh : service.en}</strong></p> : null}
    {isFullOrderTest ? <p className="driver-form-note site-notice" role="note"><strong>{zh ? "真实扣款 US$1 · 仅用于完整订单验收，不提供任何包车或接送服务；请使用自己的邮箱查看付款确认和订单状态。" : "REAL US$1 CHARGE · Full-order checkout verification only. NO transportation or reservation will be provided. Use your email to verify the receipt and order status."}</strong></p> : null}
    <p className="driver-form-note site-notice">{isFullOrderTest ? (zh ? "提交后使用真实银行卡支付 US$1，然后检查订单、Webhook 与通知邮件。不是沙盒。" : "Continue to Stripe to pay US$1 with a real card, then check order status and payment emails. This is not sandbox mode.") : isMulti ? (zh ? "填写路线并支付20%定金，最终车源及行程仍需确认；无法提供服务则退款。" : "Enter your route and pay a 20% deposit. Vehicle and itinerary are confirmed afterwards; unavailable service is refunded.") : onlinePayable ? (zh ? "提交后前往 Stripe 支付所选服务全款。付款后确认司机和派车安排；如无法提供服务，已付款项全额退还。" : "Continue to Stripe to pay in full for your selected service. We confirm driver allocation after payment. If we cannot provide the service, your payment is refunded in full.") : (zh ? "此路线需人工核价，提交需求后我们会联系你，提交本身不收款。" : "This route needs a custom quote. Submit your request and we will contact you; no payment is collected.")}</p>
    {transfer ? <>
      <div className="contact-field-row">
        <EnquirySelect name="hub" label={zh ? "选择机场／火车站 *" : "Airport / railway station *"} placeholder={zh ? "请选择" : "Choose a hub"} required value={hubId} onValueChange={value => { setHubId(value); setStationTransfer(false); }} options={transfer.hubs.map(h => ({ value: h.value, label: h[locale] }))} />
        <EnquirySelect name="direction" label={zh ? "接送方向 *" : "Transfer direction *"} placeholder={zh ? "请选择方向" : "Choose direction"} required value={arrivalDirection} onValueChange={setArrivalDirection} options={[{ value: "pickup", label: pickupLabel }, { value: "dropoff", label: dropoffLabel }]} />
      </div>
      {serviceId === "kunming-arrival" && hubId === "kmg" ? <label className="driver-form-consent">
        <input type="checkbox" checked={stationTransfer} onChange={event => setStationTransfer(event.target.checked)} />
        <span>{zh ? "长水机场与昆明南站直达" : "Direct transfer between Changshui Airport and Kunming South Railway Station"}</span>
      </label> : null}
      {!secondHub ? <div className="contact-field-row">
        <EnquirySelect name="hotelArea" label={zh ? "酒店所在区域 *" : "Hotel area *"} placeholder={zh ? "选择酒店区域" : "Select hotel area"} required value={hotelArea} onValueChange={setHotelArea} options={transfer.areas.map(area => ({ value: area.value, label: area[locale] }))} />
        <label><span>{zh ? "酒店名称或详细地址 *" : "Hotel name / full address *"}</span><input type="text" name="hotel" required maxLength={150} placeholder={zh ? "填写酒店名称或完整地址" : "Hotel name or full address"} /></label>
      </div> : null}
      {isLijiangArrival && hotelArea === "oldtown" ? <p className="driver-area-hint">{zh
        ? "丽江古城部分住宿位于步行区域，车辆可能无法直接到达酒店门口。请填写完整酒店名称和地址，并提前向酒店确认最近的可通车接送点。"
        : "Some accommodation inside Lijiang Old Town is located in pedestrian-only lanes. The vehicle may stop at the nearest accessible Old Town entrance rather than directly outside the hotel. Please provide the full hotel name and address."}</p> : null}
      {isShangriLaArrival && hotelArea === "dukezong" ? <p className="driver-area-hint">{zh
        ? "独克宗古城内部分住宿位于步行区域，车辆可能只能到达最近的可通车入口。请填写完整酒店名称和地址，并提前向酒店确认最近的接送点。"
        : "Some accommodation inside Dukezong Ancient Town is located in pedestrian-only lanes. The vehicle may stop at the nearest accessible entrance rather than directly outside the hotel. Please provide the full hotel name and address."}</p> : null}
      {outsideArea ? <p className="driver-area-hint">{isShangriLaArrival
        ? (zh ? "该地址位于香格里拉标准接送区域之外，请填写完整酒店名称和地址，我们将在确认路线、路况与车源后提供报价。"
          : "This location is outside our standard Shangri-La transfer zones. Please provide the full hotel name and address for a custom quotation.")
        : isLijiangArrival
        ? (zh ? "该地址位于丽江标准接送区域之外，请填写完整酒店名称和地址，我们将在确认路线与车源后提供报价。"
          : "This location is outside our standard Lijiang transfer zones. Please provide the full hotel name and address for a custom quotation.")
        : isDaliArrival
        ? (zh ? "该地址位于大理标准接送区域之外，请填写完整酒店名称和地址，我们将在确认路线与车源后提供报价。"
          : "This address is outside Dali’s standard transfer area. Enter the full hotel name and address so we can confirm the route and vehicle availability before quoting.")
        : (zh ? "该地址位于标准接送区域之外，我们将在确认具体地址和车源后提供报价。" : "This address is outside the standard transfer area. We will quote after confirming the exact address and vehicle availability.")}</p> : null}
      {isLijiangArrival && outsideArea ? <p className="driver-area-hint">{zh
        ? "玉龙雪山、玉湖村、拉市海、虎跳峡、泸沽湖、石鼓和长江第一湾均按其他区域询价。"
        : "Request a custom quote for Jade Dragon Snow Mountain, Yuhu Village, Lashihai, Tiger Leaping Gorge, Lugu Lake, Shigu and the First Bend of the Yangtze."}</p> : null}
      {isShangriLaArrival && outsideArea ? <p className="driver-area-hint">{zh
        ? "纳帕海及环湖区域、普达措、巴拉格宗、虎跳峡、白水台、梅里雪山／飞来寺、雨崩和哈巴雪山片区均按其他区域询价。"
        : "Request a custom quote for Napa Lake, Pudacuo, Balagezong, Tiger Leaping Gorge, Baishuitai, Meili Snow Mountain / Feilai Temple, Yubeng and the Haba Snow Mountain area."}</p> : null}
      <label><span>{transportLabel}{zh ? "（选填，可稍后补充）" : " (optional; share later)"}</span>
        <input type="text" name="transportNumber" maxLength={40} placeholder={(isAirport || !transportHub) ? (isShangriLaArrival ? "MU5931" : "MU1234") : isDaliArrival ? "D3937" : isLijiangArrival ? "D8791" : isShangriLaArrival ? "C119" : "G2845"} key={transportHub?.kind ?? "unknown"} />
        <small>{zh ? "还没订机票或火车票？可先询价，确认后再提供航班号或车次。" : "Not booked yet? Request a quote now and share your flight or train number later."}</small>
      </label>
    </> : null}
    {isIntercity ? <>
      <EnquirySelect name="direction" label={zh ? "选择路线及方向 *" : "Route and direction *"} placeholder={zh ? "请选择方向" : "Choose direction"} required defaultValue={service.routes?.length === 1 ? service.routes[0].value : ""} options={(service.routes ?? []).map(route => ({ value: route.value, label: route[locale] }))} />
      {service.id === "dali-lijiang-shaxi" || service.id === "lijiang-tlg-shangri-la" ? <label><span>{zh ? "途中停留／计划参观内容" : "Sightseeing stops / time on site"}</span><input name="route" maxLength={300} placeholder={zh ? "希望停留多久、计划游览什么？" : "Preferred stops and time at each"} /></label> : null}
    </> : null}
    {!isArrival ? <div className="contact-field-row">
      <label><span>{zh ? "出发酒店／地点 *" : "Pickup city / location *"}</span><input required name="pickup" maxLength={150} placeholder={zh ? "完整地点或酒店名" : "City, station or hotel"} /></label>
      <label><span>{isDay ? (zh ? "结束地点（选填）" : "Drop-off location (optional)") : (zh ? "送达酒店／地点 *" : "Drop-off city / location *")}</span><input required={!isDay} name="dropoff" maxLength={150} placeholder={isDay ? (zh ? "留空则与出发地相同" : "Same as pickup if blank") : (zh ? "完整地点或酒店名" : "City, station or hotel")} /></label>
    </div> : null}
    {isDay ? <label><span>{zh ? "当天计划路线及停靠点 *" : "Planned day route and stops *"}</span><input required name="route" maxLength={300} placeholder={zh ? "例如：酒店－周边景区－酒店" : "Hotel – sights – hotel"} /></label> : null}
    {(kind === "custom" || isMulti) ? <div className="contact-field-row">
      <label><span>{zh ? "包车天数 *" : "Number of days *"}</span>{isMulti ? <input required type="number" name="days" min={serviceId === "multi-long" ? 7 : 1} max={serviceId === "multi-long" ? 45 : 6} value={multiDays} onChange={e => setMultiDays(Number(e.target.value))} /> : <input required name="days" maxLength={60} placeholder={zh ? "例如：7天6晚" : "e.g. 7 days / 6 nights"} />}</label>
      <label><span>{zh ? "计划路线及停靠点 *" : "Route and planned stops *"}</span><input required name="route" maxLength={300} placeholder={zh ? "例如：昆明－大理－沙溪－丽江" : "Kunming – Dali – Shaxi – Lijiang"} /></label>
    </div> : null}
    <div className="contact-field-row">
      <div className="driver-picker-field"><span>{zh ? "服务日期 *" : "Travel date *"}</span>
        <DriverPicker name="date" type="date" label={zh ? "选择服务日期" : "Choose travel date"} min={isArrival ? chinaServiceDate() : undefined} />
      </div>
      {(kind === "standard" && !isArrival) ? <div className="driver-picker-field"><span>{zh ? "首日接客时间 *（中国时间）" : "Pickup time * (China time)"}</span><DriverPicker name="pickupTime" type="time" label={zh ? "选择接客时间" : "Choose pickup time"} /></div> : null}
      {(kind === "custom" || isMulti) ? <label><span>{zh ? "结束日期（选填）" : "End date (optional)"}</span><input type="date" name="endDate" min={chinaServiceDate()} /></label> : null}
      {isArrival ? <div className="driver-picker-field"><span>{timeLabel} *</span>
        <DriverPicker name="serviceTime" type="time" label={timeLabel} />
        <small>{requiresArrivalDetails ? (zh ? ((isDaliArrival || isLijiangArrival || isShangriLaArrival) ? "请填写航班或列车的计划抵达时间。" : "请填写航班或列车计划抵达时间。") : "Enter the scheduled arrival time of your flight or train.")
          : (isLijiangArrival || isShangriLaArrival)
            ? (zh ? "请填写希望司机到酒店或约定古城入口接您的时间。" : "Enter the time you would like the driver to meet you at the hotel or agreed Old Town entrance.")
            : (zh ? "请填写希望司机到酒店接您的时间。" : "Enter the time you would like the driver to pick you up at the hotel.")}</small>
      </div> : null}
      <EnquirySelect name="vehicle" label={isFullOrderTest ? (zh ? "测试车型（固定5座）" : "Test vehicle (five-seat only)") : (zh ? "车型需求 *" : "Vehicle preference *")} placeholder={zh ? "请选择车型" : "Choose a vehicle"} required value={vehicle} onValueChange={setVehicle} options={isFullOrderTest ? [{ value: fiveSeat, label: zh ? "测试订单（5座标识，不提供车辆）" : "Test order (five-seat label; no vehicle)" }] : [
        { value: fiveSeat, label: zh ? "标准5座车（建议1–3人）" : "Five-seat car (1–3 recommended)" },
        { value: sevenSeat, label: zh ? "7座商务车" : "Seven-seat MPV" },
        { value: "Larger vehicle - quote required", label: zh ? "更大车型（需另行报价）" : "Larger vehicle (custom quote)" },
      ]} />
    </div>
    {isArrival ? <p className="driver-area-hint">{zh
      ? "标准5座车建议1至3位乘客，最多3个大行李箱。实际车辆品牌、型号和颜色可能根据当天车源调整，最终车型类别将在订单确认时说明。"
      : "A standard five-seat car is recommended for 1–3 passengers and up to 3 large suitcases. The make, model and colour may vary with availability. We will confirm the vehicle category when confirming your booking."}</p> : null}
    <p className="driver-area-hint" aria-live="polite">{isMulti && !vehiclePrice ? (zh ? "更大车型需要人工核价，提交表单不会扣款。" : "Larger vehicles need a custom quote; no payment is collected.") : isMulti ? (zh ? `总价 USD ${multiTotal}；20%定金 USD ${multiDeposit}；剩余80%按订单约定支付。` : `Total USD ${multiTotal}; 20% deposit USD ${multiDeposit}; the 80% balance follows your booking terms.`) : isArrival && (!hub || !arrivalDirection || !priceArea)
      ? (zh ? "请选择交通枢纽、接送方向和酒店区域以查看参考价。" : "Select a hub, direction and hotel area to see the guide price.")
      : guidePrice === undefined
      ? (zh ? ((isDaliArrival || isLijiangArrival || isShangriLaArrival) ? "价格需人工确认" : isArrival ? "需人工确认价格" : "此选项需人工报价。") : "Request a custom quote for this option.")
      : !onlinePayable ? (zh ? `所选服务 USD ${driverUsd(guidePrice)}，包含司机、燃油、高速及停车费。` : `Selected service USD ${driverUsd(guidePrice)} including driver, fuel, tolls and parking.`)
      : (zh ? `所选服务 USD ${driverUsd(guidePrice)}／车，在线支付全款后确认派车。` : `Selected service: USD ${driverUsd(guidePrice)} per vehicle. Pay in full online; driver allocation follows payment.`)}</p>
    <div className="contact-field-row">
      <label><span>{zh ? "成人数 *" : "Adults *"}</span><input required type="number" name="travelers" min="1" max="20" defaultValue="2" /></label>
      <label><span>{zh ? "儿童人数" : "Children"}</span><input type="number" name="children" min="0" max="20" defaultValue="0" /></label>
    </div>
    <label><span>{zh ? "大行李箱数量" : "Large suitcases"}</span><input type="number" name="luggage" min="0" max="20" defaultValue="1" /></label>
    <label><span>{zh ? "额外要求（儿童座椅、接送时间等）" : "Other needs (child seat, pickup time, etc.)"}</span><textarea rows={3} name="notes" maxLength={1100} /></label>
    <div className="contact-field-row">
      <label><span>{zh ? "姓名 *" : "Your name *"}</span><input required name="name" type="text" autoComplete="name" maxLength={100} /></label>
      <label><span>{zh ? "邮箱" : "Email"}</span><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" /></label>
    </div>
    <label><span>{zh ? "WhatsApp（与邮箱二选一）" : "WhatsApp (email or WhatsApp required)"}</span><input name="whatsapp" type="tel" autoComplete="tel" maxLength={40} placeholder="+65 1234 5678" /></label>
    <label className="contact-honeypot" aria-hidden="true"><span>Website</span><input name="website" tabIndex={-1} autoComplete="off" /></label>
    <label className="driver-form-consent"><input type="checkbox" name="consent" value="yes" required /><span>{zh ? "我同意仅就本次包车咨询接收回复。" : "I agree to be contacted only about this driver enquiry."} <Link href="/privacy-policy">{zh ? "隐私政策" : "Privacy policy"}</Link></span></label>
    {status === "error" ? <p role="alert" className="contact-form-error site-notice site-notice-error">{error}</p> : null}
    <AdsMeasurement />
    <button className="button button-blue" type="submit" disabled={status === "sending"}>{status === "sending" ? (onlinePayable ? (zh ? "正在前往 Stripe…" : "Opening Stripe…") : (zh ? "发送中…" : "Sending…")) : onlinePayable ? (zh ? isMulti ? `支付20%定金 USD ${multiDeposit}` : `前往 Stripe 支付 USD ${driverUsd(guidePrice!)}` : isMulti ? `Pay 20% deposit USD ${multiDeposit}` : `Pay USD ${driverUsd(guidePrice!)} with Stripe`) : (zh ? "提交定制需求" : "Request a Custom Quote")}</button>
  </form>;
}

function DriverStripeTestCheckout({ locale, productId, mode }: { locale: Locale; productId: ProductId; mode: DriverStripeTestMode }) {
  const zh = locale === "zh";
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const paymentTestToken = useSyncExternalStore(
    (notify) => {
      window.addEventListener("popstate", notify);
      return () => window.removeEventListener("popstate", notify);
    },
    () => new URLSearchParams(window.location.search).get("payment_test") || "",
    () => "",
  );
  const liveToken = mode === "live" ? paymentTestToken : "";

  async function startCheckout() {
    if (status === "loading") return;
    setStatus("loading");
    setError("");
    try {
      const response = await fetch("/api/stripe/driver-test-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(mode === "live" && liveToken ? { "X-Driver-Test-Token": liveToken } : {}) },
        body: JSON.stringify({ productId, locale }),
      });
      const data = await response.json() as { url?: string; error?: string };
      if (!response.ok || !data.url) throw new Error(data.error || "Stripe checkout could not be created.");
      trackEvent(mode === "live" ? "driver_stripe_live_verification_start" : "driver_stripe_test_checkout_start", { product_id: productId, page_path: window.location.pathname });
      window.location.assign(data.url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : (zh ? "无法打开测试付款。" : "Could not open test checkout."));
      setStatus("error");
    }
  }

  if (mode === "live" && !liveToken) return null;

  return <aside className="driver-stripe-test" aria-label={zh ? "Stripe 支付验收" : "Stripe payment verification"}>
    <div>
      <p className="kicker">{mode === "live" ? "STRIPE LIVE VERIFICATION" : "STRIPE TEST MODE"}</p>
      <h3>{mode === "live" ? (zh ? "验证 USD 1 正式支付" : "Verify a USD 1 live payment") : (zh ? "测试 USD 1 定金流程" : "Test the USD 1 deposit flow")}</h3>
      <p>{mode === "live" ? (zh ? "这会真实扣款 USD 1，用于验证生产 Checkout、返回页面和 webhook；验收后退款，不构成预订。" : "This makes a real USD 1 charge to verify production Checkout, the return page and webhook. It will be refunded and does not create a booking.") : (zh ? "仅用于验证 Stripe Checkout、返回页面和 webhook，不构成有效预订。" : "For verifying Stripe Checkout, the return page and webhook only. This does not create a valid booking.")}</p>
    </div>
    <button className="button button-outline" type="button" onClick={startCheckout} disabled={status === "loading"}>
      {status === "loading" ? (zh ? "正在打开 Stripe…" : "Opening Stripe…") : mode === "live" ? (zh ? "支付 USD 1 正式验收款" : "Pay USD 1 live verification") : (zh ? "支付 USD 1 测试款" : "Pay USD 1 in test mode")}
    </button>
    {error && <p className="contact-form-error site-notice site-notice-error" role="alert">{error}</p>}
  </aside>;
}

export function StandardTransferSection({ locale, stripeTestMode = null }: { locale: Locale; stripeTestMode?: DriverStripeTestMode | null }) {
  const zh = locale === "zh";
  const catalog = useRef<HTMLDivElement>(null);
  const resetCatalogScroll = () => {
    const region = catalog.current;
    if (region && window.matchMedia("(max-width: 800px)").matches && region.getBoundingClientRect().top < 0) {
      requestAnimationFrame(() => region.scrollIntoView({ block: "start" }));
    }
  };
  const [category, setCategory] = useState<CatalogTab>("popular");
  const [city, setCity] = useState("");
  const order: Record<Category,number> = {multi:0,day:1,intercity:2,arrival:3};
  const visibleProducts = category === "popular"
    ? filterDriverProducts(products, category, "", popularProductIds)
    : filterDriverProducts(products, category, city).sort((a,b)=>order[a.category]-order[b.category]);
  const resultsLabel = category === "popular"
    ? (zh ? `为你精选 ${visibleProducts.length} 条热门路线` : `${visibleProducts.length} popular routes picked for you`)
    : (zh ? `当前显示 ${visibleProducts.length} 项服务` : `${visibleProducts.length} services shown`);
  const [selected, setSelected] = useState<ProductId | "custom" | null>(null);
  const scrollToForm = () => requestAnimationFrame(() => document.getElementById("driver-quote-form")?.scrollIntoView({ behavior: "smooth", block: "start" }));

  useEffect(() => {
    const openFromHash = () => {
      const hash = window.location.hash.slice(1);
      if (new URLSearchParams(window.location.search).get("checkout_test") === "1") {
        setSelected(DRIVER_FULL_ORDER_TEST_ID);
        return;
      }
      if (hash === "driver-quote-form") setSelected(current => current ?? "custom");
      if (hash === "all-driver-services") {
        setCategory("popular");
        setCity("");
        return;
      }
      const filter = serviceFilters.find(item => item.id === hash);
      if (filter) {
        setCategory(filter.key);
        setCity("");
      }
    };
    const handleQuoteLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest('a[href="#driver-quote-form"]');
      if (!link) return;
      event.preventDefault();
      setSelected(current => link.hasAttribute("data-custom-driver-quote") ? "custom" : current ?? "custom");
      scrollToForm();
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    document.addEventListener("click", handleQuoteLink);
    return () => {
      window.removeEventListener("hashchange", openFromHash);
      document.removeEventListener("click", handleQuoteLink);
    };
  }, []);
  const priceLabel = (product: Product, vehicle: "five" | "seven") => {
    const price = product.category === "arrival" ? transferStartingPrice(product.id, vehicle) : product.category === "multi" ? (product.id === "multi-long" ? 1000 : 1200) + (vehicle === "seven" ? 200 : 0) : driverDirectPrices[product.id]?.[vehicle];
    if (price === undefined) return zh ? "需询价" : "Request quote";
    if (product.category === "arrival") return `from USD ${driverUsd(price)}`;
    return product.category === "day" || product.category === "multi" ? `USD ${driverUsd(price)}/day` : `USD ${driverUsd(price)}`;
  };
  const pick = (id: ProductId) => {
    setSelected(id);
    trackEvent("driver_product_select", { product_id: id, page_path: window.location.pathname });
    scrollToForm();
  };

  return <section className="driver-section" id="standard-transfers">
    <div className="shell">
      <div className="driver-section-head">
        <p className="kicker">{zh ? "私人交通服务目录" : "YUNNAN DRIVER SERVICES"}</p>
        <h2>{zh ? "选择合适的接送与包车服务" : "Find Your Private Car Service"}</h2>
        <p>{zh ? "先看最受欢迎的热门路线，也可按类别查看多日包车、一日观光、跨城接送及机场／高铁接送。标准路线价格为每车美元价，含车辆、司机、油费、高速费与停车费，无隐藏收费。" : "Start with our most-booked routes, or browse by category for multi-day drivers, day trips, intercity transfers and airport pickups. Standard prices are per vehicle in USD and include the car, driver, fuel, tolls and parking, with no hidden fees."}</p>
      </div>
      <div ref={catalog}>
        <div className="driver-catalog-filters">
          <div className="driver-underlined-options" role="group" aria-label={zh ? "服务类别" : "Service categories"}>
            {serviceFilters.map(filter => <button id={filter.id} type="button" key={filter.key} aria-pressed={category === filter.key} onClick={() => { setCategory(filter.key); if (filter.key !== "intercity" && filter.key !== "arrival") setCity(""); window.history.replaceState(null, "", `#${filter.id}`); resetCatalogScroll(); }}>
              {zh ? filter.shortZh : filter.shortEn}
            </button>)}
          </div>
          {category === "intercity" || category === "arrival" ? <div className="driver-city-filter">
            <label htmlFor="driver-departure-city">{zh ? "出发城市" : "Departure city"}</label>
            <select id="driver-departure-city" name="departure-city" value={city} onChange={event => { setCity(event.currentTarget.value); resetCatalogScroll(); }}>
              <option value="">{zh ? "全部城市" : "All cities"}</option>
              {serviceCities.map(item => <option key={item.value} value={item.value}>{item[locale]}</option>)}
            </select>
          </div> : null}
        </div>
        <div className="driver-catalog-meta">
          <p className="driver-filter-status" aria-live="polite">{resultsLabel}</p>
          <p className="driver-catalog-basis">{category === "multi" || category === "day"
            ? (zh ? "每天价格 · 美元 · 含司机、油费、高速费与停车费" : "Per day · USD · driver, fuel, tolls and parking included")
            : category === "arrival"
              ? (zh ? "每车起价 · 美元 · 机场／高铁站接送" : "From price per vehicle · USD · airport & station pickups")
              : (zh ? "每车价格 · 美元 · 含司机、油费、高速费与停车费" : "Per vehicle · USD · driver, fuel, tolls and parking included")}</p>
        </div>
        {category === "multi" ? <p className="driver-catalog-note">{zh ? "多日包车可在线支付总价 20% 定金，余款按确认条款支付。" : "Multi-day driver hire: pay a 20% deposit online; the balance follows the confirmed booking terms."}</p> : null}
        <p className="sr-only" role="status">{resultsLabel}</p>
        {visibleProducts.length ? <div className="driver-product-grid">
          {visibleProducts.map(product => {
            const filter = serviceFilters.find(item => item.key === product.category);
            const cities = product.cities.map(value => {
              const item = serviceCities.find(entry => entry.value === value);
              return item ? (zh ? item.zh : item.en) : "";
            }).join(" / ");
            return <CatalogProductCard key={product.id}
              image={product.photo}
              imageAlt={zh ? product.zh : product.en}
              meta={cities + " · " + (zh ? filter?.zh : filter?.en)}
              title={zh ? product.zh : product.en}
              description={zh ? product.detailZh : product.detailEn}
              price={<div className="catalog-product-price">
                  <dl>
                    <div><dt>{zh ? "5座" : "5-seat"}</dt><dd>{priceLabel(product, "five")}</dd></div>
                    <div><dt>{zh ? "7座" : "7-seat"}</dt><dd>{priceLabel(product, "seven")}</dd></div>
                  </dl>
                </div>}
              action={<button type="button" className="button catalog-product-action" onClick={() => pick(product.id)}>
                  {zh ? "选择" : "Select"} <span aria-hidden="true">→</span>
                </button>}
            />;
          })}
        </div> : <div className="driver-catalog-empty">
          <p>{category === "popular"
            ? (zh ? "暂时没有可显示的热门路线，请切换其他服务类别。" : "No popular routes are available right now. Try another service category.")
            : (zh ? "这个出发城市暂无此类标准服务。" : "There are no standard services in this category for the selected departure city.")}</p>
          <button type="button" className="driver-text-link" onClick={() => setCity("")}>{zh ? "查看全部城市" : "View all cities"}</button>
        </div>}
        <p className="driver-product-footnote">{zh ? "标准跨城及周边一日游均以美元标价；直达路线7座加价约¥150，沙溪／虎跳峡线路及一日／多日包车7座加价约¥200（每天），均已折算为美元。跨城与市区标准路线报价已包含车辆、司机、燃油、高速费与停车费，无隐藏收费；机场／车站接送单独核价。变更路线、超时或额外服务须先确认报价。车辆照片仅为示例。" : "All standard routes and day trips are priced in USD. Seven-seat uplifts are CNY 150-equivalent on direct transfers and CNY 200-equivalent on scenic routes and per day on day/multi-day hire. Standard intercity and city hire prices include the vehicle, driver, fuel, tolls and parking, with no hidden charges. Airport/station transfers have separate terms. Any changes, overtime or extra services are quoted before agreement. Vehicle photos are examples."}</p>
      </div>
      <div id="driver-quote-form">
        {selected ? <div className="driver-booking-panel" key={selected}>
          <DriverEnquiryForm locale={locale} kind={selected === "custom" ? "custom" : "standard"} serviceId={selected === "custom" ? undefined : selected} />
          {selected !== "custom" && stripeTestMode && !airportTransferCatalog[selected] ? <DriverStripeTestCheckout locale={locale} productId={selected} mode={stripeTestMode} /> : null}
        </div> : null}
      </div>
    </div>
  </section>;
}
