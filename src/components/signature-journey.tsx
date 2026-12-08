"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { VehicleProof } from "@/components/vehicle-proof";
import { EditorialSeasonGuide } from "@/components/editorial-season-guide";
import { JourneyFactCards } from "@/components/journey-landing";

const photos = {
  "terraces": "https://www.visityunnanchina.com/files/210126/Yunnan_Climate_terraced_fields_yuanyang_Yunnan.jpg",
  "town": "https://dimg04.c-ctrip.com/images/0101812000jnc9953FDFE.jpg",
  "gate": "https://dimg04.c-ctrip.com/images/0101512000jnc9jwuDEA1.jpg",
  "bridge": "https://imgcdn.scol.com.cn/media/2024/11/14/115042037261.jpg",
  "train": "https://www.ourchinastory.com/images/cover/travel-leisure/2021/05/square/%E5%BB%BA%E6%B0%B4%E5%B0%8F%E7%81%AB%E8%BB%8A_x1.jpg",
  "village": "https://stm.sysu.edu.cn/sites/default/files/inline-images/640_2.jpg",
  "market": "https://data.travelchinaguide.com/tour/image/474202.jpg",
  "flower": "https://ak-d.tripcdn.com/images/1mi0112000rs2rstw5DBF.jpg?proc=source%2Ftrip",
  "field": "https://www.yunnanexploration.com/wp-content/uploads/2018/07/Luositian-Field-in-Luoping-County-Qujing-05.jpg",
  "spiral": "https://ak-d.tripcdn.com/images/1mi5o12000s6qbekt5491_W_640_0_R5_Q80.jpg?proc=source%2Ftrip",
  "pottery": "https://yunnanexploration.com/wp-content/uploads/2019/07/purple-pottery-in-Jianshui-Honghe.jpg",
  "green": "https://data.travelchinaguide.com/tour/image/4974/yuanyang-rice-terraces.jpg",
  "harvest": "https://x0.ifengimg.com/res/2026/22A4BB9FEEACE9ADE3507465FB179FB1A89F8171_size4362_w5616_h3744.jpg",
  "hero": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/1_yuanyang_rice_terrace_duoyishu_sunrise_2012.jpg/2560px-1_yuanyang_rice_terrace_duoyishu_sunrise_2012.jpg",
  "bridgeDetail": "https://photo.tuchong.com/3480704/f/704726583.jpg",
  "garden": "https://www.visitourchina.com/FileUpload/china-photos/cities/jianshui/zhu-family-garden/Zhu-Family-Garden_3.jpg",
  "courtyard": "https://x0.ifengimg.com/res/2020/2E5ABE306EDBB88338EDB7388634B0A515241C65_size57_w640_h427.jpeg",
  "villageDetail": "https://campus-cdhk.oss-cn-hongkong.aliyuncs.com/attachments/image/2023/07/22/b1c194bf-4f65-4324-929b-28e7d0a27281.jpg",
  "alley": "https://d.ifengimg.com/q100/img1.ugc.ifeng.com/newugc/20210107/15/wemedia/41ca4751b4536cb23b1fc1649a8414ac23152b83_size747_w1080_h720.jpg",
  "flowerDawn": "https://k.sinaimg.cn/n/sinacn/20171026/0d00-fymzzpw2499026.jpg/w700d1q75cms.jpg",
  "terraceDawn": "https://img.pconline.com.cn/images/upload/upc/tx/itbbs/1402/27/c8/31610703_1393471399344.jpg",
  "tofu": "https://static.bjd.com.cn/dams-res/mps/image/202511/21/691fece2d5de7d1434c78f50.jpg",
  "tofuDetail": "https://www.gscn.com.cn/pic/003/002/515/00300251514_b6953c68.jpg",
  "goldenRice": "https://media-cdn.tripadvisor.com/media/attractions-splice-spp-674x446/17/14/55/88.jpg"
};
type PhotoKey = keyof typeof photos;
type Photo = { key: PhotoKey; en: string; zh: string };
const gallery: Photo[] = [
  {
    "key": "terraceDawn",
    "en": "Morning light at Duoyishu",
    "zh": "多依树晨光"
  },
  {
    "key": "garden",
    "en": "Moon gate at Zhu Family Garden",
    "zh": "朱家花园月门"
  },
  {
    "key": "village",
    "en": "Azheke village surrounded by rice terraces",
    "zh": "阿者科村寨与梯田"
  },
  {
    "key": "market",
    "en": "Traditional ethnic market in Yuanyang",
    "zh": "元阳民族集市"
  },
  {
    "key": "flower",
    "en": "Morning mist over Luoping's canola fields",
    "zh": "罗平油菜花田晨雾"
  },
  {
    "key": "train",
    "en": "Jianshui heritage railway",
    "zh": "建水米轨铁路"
  },
  {
    "key": "bridge",
    "en": "Sunset at Shuanglong Bridge",
    "zh": "建水双龙桥晚霞"
  },
  {
    "key": "pottery",
    "en": "Traditional Jianshui pottery",
    "zh": "建水传统紫陶"
  },
  {
    "key": "spiral",
    "en": "Niujie spiral fields",
    "zh": "牛街螺丝田"
  },
  {
    "key": "green",
    "en": "Green rice terraces",
    "zh": "绿色梯田"
  },
  {
    "key": "goldenRice",
    "en": "Golden rice terraces",
    "zh": "金色稻田"
  },
  {
    "key": "field",
    "en": "Luoping countryside",
    "zh": "罗平乡村田野"
  },
  {
    "key": "town",
    "en": "Jianshui old town",
    "zh": "建水古城"
  },
  {
    "key": "gate",
    "en": "Historic Jianshui architecture",
    "zh": "建水历史建筑"
  },
  {
    "key": "courtyard",
    "en": "Historic courtyard in Jianshui",
    "zh": "建水传统宅院"
  },
  {
    "key": "bridgeDetail",
    "en": "Shuanglong Bridge at dusk",
    "zh": "双龙桥暮色倒影"
  },
  {
    "key": "villageDetail",
    "en": "Traditional Hani homes and green fields",
    "zh": "哈尼民居与绿色田野"
  },
  {
    "key": "alley",
    "en": "Village lane in Azheke",
    "zh": "阿者科村寨街巷"
  },
  {
    "key": "flowerDawn",
    "en": "Sunrise over Luoping's karst hills",
    "zh": "罗平峰林日出"
  },
  {
    "key": "terraces",
    "en": "Water-filled rice terraces",
    "zh": "元阳镜面梯田"
  },
  {
    "key": "tofu",
    "en": "Grilled tofu in Honghe",
    "zh": "红河烧豆腐"
  },
  {
    "key": "tofuDetail",
    "en": "Jianshui grilled tofu and dipping sauces",
    "zh": "建水烧豆腐与蘸料"
  },
  {
    "key": "harvest",
    "en": "Rice harvest in Aichun village, Yuanyang",
    "zh": "元阳爱春村梯田收割"
  }
];
// Keep external preview photos resilient without substituting unrelated destinations.
const commonsTerraces = "https://upload.wikimedia.org/wikipedia/commons/f/fc/Yuanyang_Rice_Terraces_%2848639450842%29.jpg";
const commonsLuoping = "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Canola_field_in_Luoping.JPG/1024px-Canola_field_in_Luoping.JPG";
const fallbackPhotos: Record<string, {src:string; en:string; zh:string}[]> = {
 [photos.hero]: [{src:"https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/1_yuanyang_rice_terrace_duoyishu_sunrise_2012.jpg/1280px-1_yuanyang_rice_terrace_duoyishu_sunrise_2012.jpg",en:"Duoyishu rice terraces at sunrise",zh:"多依树梯田日出"},{src:photos.terraces,en:"Yuanyang rice terraces",zh:"元阳哈尼梯田"},{src:photos.terraceDawn,en:"Morning light at Duoyishu",zh:"多依树晨光"},{src:commonsTerraces,en:"Duoyishu rice terraces",zh:"多依树梯田"}],
 [photos.bridge]: [{src:photos.bridgeDetail,en:"Shuanglong Bridge",zh:"建水双龙桥"},{src:photos.courtyard,en:"Historic Jianshui courtyard",zh:"建水传统宅院"}],
 [photos.bridgeDetail]: [{src:photos.bridge,en:"Shuanglong Bridge",zh:"建水双龙桥"}],
 [photos.terraces]: [{src:commonsTerraces,en:"Duoyishu rice terraces",zh:"多依树梯田"},{src:photos.hero,en:"Duoyishu rice terraces at sunrise",zh:"多依树梯田日出"}],
 [photos.terraceDawn]: [{src:photos.hero,en:"Duoyishu rice terraces at sunrise",zh:"多依树梯田日出"},{src:commonsTerraces,en:"Duoyishu rice terraces",zh:"多依树梯田"}],
 [photos.green]: [{src:commonsTerraces,en:"Yuanyang rice terraces",zh:"元阳梯田"}],
 [photos.flowerDawn]: [{src:photos.flower,en:"Luoping canola fields",zh:"罗平油菜花田"},{src:commonsLuoping,en:"Luoping canola fields",zh:"罗平油菜花田"}],
 [photos.flower]: [{src:commonsLuoping,en:"Luoping canola fields",zh:"罗平油菜花田"}],
 [photos.spiral]: [{src:photos.field,en:"Luoping countryside",zh:"罗平乡村田野"},{src:commonsLuoping,en:"Luoping canola fields",zh:"罗平油菜花田"}],
 [photos.field]: [{src:commonsLuoping,en:"Luoping canola fields",zh:"罗平油菜花田"}],
 [photos.town]: [{src:photos.courtyard,en:"Historic Jianshui courtyard",zh:"建水传统宅院"},{src:photos.garden,en:"Zhu Family Garden",zh:"朱家花园"}],
 [photos.gate]: [{src:photos.courtyard,en:"Historic Jianshui courtyard",zh:"建水传统宅院"}],
 [photos.garden]: [{src:photos.courtyard,en:"Historic Jianshui courtyard",zh:"建水传统宅院"}],
 [photos.courtyard]: [{src:photos.garden,en:"Zhu Family Garden",zh:"朱家花园"}],
 [photos.village]: [{src:photos.villageDetail,en:"Traditional Hani homes",zh:"哈尼传统民居"},{src:photos.alley,en:"Azheke village",zh:"阿者科村寨"}],
 [photos.villageDetail]: [{src:photos.alley,en:"Azheke village",zh:"阿者科村寨"},{src:photos.village,en:"Hani village",zh:"哈尼村寨"}],
 [photos.alley]: [{src:photos.villageDetail,en:"Traditional Hani homes",zh:"哈尼传统民居"}],
 [photos.tofu]: [{src:photos.tofuDetail,en:"Jianshui grilled tofu",zh:"建水烧豆腐"}],
 [photos.tofuDetail]: [{src:photos.tofu,en:"Honghe grilled tofu",zh:"红河烧豆腐"}],
 [photos.harvest]: [{src:photos.goldenRice,en:"Golden rice terraces",zh:"金色稻田"}],
 [photos.goldenRice]: [{src:photos.harvest,en:"Rice harvest in Yuanyang",zh:"元阳梯田收割"}],
};
type SignaturePhotoProps = {src:string;alt:string;zh:boolean;sizes?:string;contain?:boolean;hero?:boolean};
function SignaturePhotoAttempt({src,alt,zh,sizes="(max-width:700px) 100vw, 50vw",contain=false,hero=false}:SignaturePhotoProps) {
 const [attempt,setAttempt]=useState(0);
 const candidates=[{src,en:alt,zh:alt},...(fallbackPhotos[src]??[])];
 const current=candidates[attempt];
 if(!current && hero) return <span aria-hidden="true" className="absolute inset-0 bg-[var(--color-accent)]"/>;
 if(!current) return <span className="absolute inset-0 flex items-center justify-center bg-[var(--color-surface-soft)] px-3 text-center text-xs text-[var(--color-muted)]" role="img" aria-label={alt}>{zh?"照片暂不可用":"Photo temporarily unavailable"}</span>;
 return <Image key={current.src} src={current.src} alt={zh?current.zh:current.en} fill unoptimized sizes={sizes} loading={hero?"eager":undefined} fetchPriority={hero?"high":undefined} referrerPolicy="no-referrer" className={contain?"object-contain":"object-cover"} onError={()=>setAttempt(i=>i+1)}/>;
}
export function SignaturePhoto(props:SignaturePhotoProps) {
 return <SignaturePhotoAttempt key={props.src} {...props}/>;
}
function PhotoImage({photo,zh,sizes="(max-width:700px) 100vw, 50vw",contain=false}:{photo:Photo;zh:boolean;sizes?:string;contain?:boolean}) {
 return <SignaturePhoto src={photos[photo.key]} alt={zh?photo.zh:photo.en} zh={zh} sizes={sizes} contain={contain}/>;
}
const getPhoto=(key:PhotoKey)=>gallery.find(p=>p.key===key)!;
export function SignatureGallery({zh}:{zh:boolean}) {
 const [active,setActive]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null);
 const open=(index:number)=>{setActive(index);dialog.current?.showModal();};
 const step=(direction:number)=>setActive(i=>(i+direction+gallery.length)%gallery.length);
 return <section id="photos" className="section"><div className="shell">
  <div className="editorial-season-heading"><h2>{zh?"滇南印象":"In pictures"}</h2><p>{zh?"古城、梯田与季节花海。":"Ancient towns, rice terraces and seasonal flower fields."}</p></div>
  <div className="signature-gallery">{gallery.slice(0,5).map((p,i)=><button key={p.key} type="button" className="signature-gallery-cell" onClick={()=>open(i)} aria-label={(zh?"查看照片：":"View photo: ")+(zh?p.zh:p.en)}><PhotoImage photo={p} zh={zh}/><span>{zh?p.zh:p.en}</span></button>)}</div>
  <div className="mt-4 flex flex-wrap items-center justify-between gap-4"><small className="text-[var(--color-muted)]">{zh?"目的地参考摄影，非本团实拍。":"Destination reference photography; not guest-trip photos."} <a className="underline" href="https://commons.wikimedia.org/wiki/File:1_yuanyang_rice_terrace_duoyishu_sunrise_2012.jpg" target="_blank" rel="noreferrer">Hero: Chensiyuan</a> · <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> · <a className="underline" href="https://commons.wikimedia.org/wiki/File:Yuanyang_Rice_Terraces_(48639450842).jpg" target="_blank" rel="noreferrer">David Stanley</a> (<a className="underline" href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>) · <a className="underline" href="https://commons.wikimedia.org/wiki/File:Canola_field_in_Luoping.JPG" target="_blank" rel="noreferrer">Fanghong</a> (<a className="underline" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>)</small><button type="button" className="button button-light" onClick={()=>open(0)}>{zh?`查看全部${gallery.length}张照片`:`View all ${gallery.length} photos`}</button></div>
  <dialog ref={dialog} className="signature-photo-dialog" onKeyDown={e=>{if(e.key==="ArrowLeft")step(-1);if(e.key==="ArrowRight")step(1);}}><div className="signature-dialog-controls"><button type="button" onClick={()=>step(-1)} aria-label={zh?"上一张":"Previous photo"}>←</button><span>{active+1} / {gallery.length}</span><button type="button" onClick={()=>step(1)} aria-label={zh?"下一张":"Next photo"}>→</button><button type="button" onClick={()=>dialog.current?.close()} aria-label={zh?"关闭":"Close"}>×</button></div><div className="signature-dialog-image"><PhotoImage photo={gallery[active]} zh={zh} sizes="90vw" contain/></div><p>{zh?gallery[active].zh:gallery[active].en}</p></dialog>
 </div></section>;
}
export function SignatureStories({zh}:{zh:boolean}) {
 const stories=[
  {key:"bridge" as const, en:["01 / THREE NIGHTS","Jianshui — a living ancient town","Walk historic streets, explore traditional courtyards and meet makers of tofu and purple pottery. The heritage railway and Shuanglong Bridge tell another chapter of this town's history."],zh:["01 / 三晚","建水 · 一座活着的古城","在古井、传统宅院、豆腐作坊与紫陶手艺中了解古城日常。米轨铁路和双龙桥见证另一段历史。"]},
  {key:"villageDetail" as const,en:["02 / FOUR NIGHTS","Yuanyang — landscapes shaped by generations","Stay near the UNESCO-listed Hani rice terraces. Four nights allow time for village walks, rural markets and changing light, without compulsory early starts."],zh:["02 / 四晚","元阳 · 世代耕作塑造的景观","入住世界遗产哈尼梯田附近，四晚留足时间感受村寨、乡村集市与变化的光线，日出活动并非强制。"]},
  {key:"flowerDawn" as const,en:["03 / THREE NIGHTS","Luoping — a sea of seasonal gold","Explore the karst hills, distinctive farmland and rural traditions. The canola fields are a seasonal highlight, not a guaranteed sight."],zh:["03 / 三晚","罗平 · 季节性的金色田园","探索喀斯特峰林、特色田野和乡村文化。油菜花为季节亮点，不保证盛花。"]},
 ];
 return <section className="section section-sand" id="destinations"><div className="shell"><div className="editorial-season-heading" id="route"><h2>{zh?"建水、元阳与罗平":"Jianshui, Yuanyang & Luoping"}</h2></div><div className="grid gap-10">{stories.map((s,i)=>{const copy=zh?s.zh:s.en;return <article key={s.key} className="signature-story"><div className={"signature-story-photo "+(i%2?"signature-story-reverse":"")}><PhotoImage photo={getPhoto(s.key)} zh={zh}/></div><div className="journey-proof-copy"><span>{copy[0]}</span><h3>{copy[1]}</h3><p>{copy[2]}</p></div></article>;})}</div></div></section>;
}
export function SignatureSeasons({ zh }: { zh: boolean }) {
  const data = [
    { key: "terraces" as const, en: ["Winter", "November–February", "Reflective terraces", "Water-filled terraces reflect the changing light. Conditions vary with weather and farming schedules."], zh: ["冬季", "11月至次年2月", "镜面梯田", "灌水梯田映出变化的天光，实际景观随天气与农作安排变化。"] },
    { key: "flower" as const, en: ["Spring", "Mid-February–early March", "Terraces & golden fields", "Our preferred combined window for the terraces and Luoping’s canola fields. Flowering dates vary each year."], zh: ["早春", "2月中旬至3月上旬", "梯田与金色花田", "兼顾梯田与罗平油菜花的推荐窗口，实际花期每年有所不同。"] },
    { key: "green" as const, en: ["Summer", "June–August", "Green terraces", "Explore green hillsides and village life. The Luoping visits focus on countryside rather than canola flowers."], zh: ["夏季", "6月至8月", "绿色梯田", "欣赏绿色梯田与村寨生活。罗平以田园风光为主，不以油菜花为看点。"] },
    { key: "harvest" as const, en: ["Autumn", "Harvest timing varies", "Golden rice", "Rice ripens before harvest. We adjust viewpoints and village visits to the local farming calendar."], zh: ["秋季", "收割时间每年不同", "金色稻田", "稻谷成熟后陆续收割，机位与村寨活动按当地农作安排调整。"] },
  ];
  return <section className="section" id="seasons"><div className="shell">
    <div className="editorial-season-heading"><h2>{zh ? "何时出发" : "When to go"}</h2><p>{zh ? "梯田与花田的综合推荐窗口为2月中旬至3月上旬。" : "Mid-February to early March is the preferred window for both terraces and flower fields."}</p></div>
    <EditorialSeasonGuide label={zh ? "选择季节" : "Choose a season"} linkLabel={zh ? "查看云南季节指南" : "Read the seasonal guide"}
      seasons={data.map(item => { const copy = zh ? item.zh : item.en; const photo = getPhoto(item.key); return { name: copy[0], dates: copy[1], headline: copy[2], description: copy[3], image: photos[item.key], alt: zh ? photo.zh : photo.en, caption: zh ? photo.zh : photo.en }; })}
      images={data.map(item => <PhotoImage key={item.key} photo={getPhoto(item.key)} zh={zh} sizes="(max-width:760px) 100vw, 60vw" />)} />
  </div></section>;
}

export function SignatureComfort({ zh }: { zh: boolean }) {
  const stays = zh
    ? [["建水 · 3晚", "古城附近精品住宿，方便步行。"], ["元阳 · 4晚", "梯田区域酒店，景观与供暖按确认房型安排。"], ["罗平 · 3晚", "舒适酒店，电梯与独立淋浴按需求确认。"]]
    : [["Jianshui · 3 nights", "Boutique-style accommodation near the old town."], ["Yuanyang · 4 nights", "Terrace-area hotel; views and heating confirmed with your room."], ["Luoping · 3 nights", "Comfortable hotel; lift access and private shower confirmed on request."]];
  return <>
    <JourneyFactCards id="private-journey" title={zh ? "住宿与交通" : "Stays & private transport"}
      cards={stays.map(([title, detail]) => ({ title, icon: "calendar", lines: [detail] }))}>
      <p>{zh ? "四星级酒店含早餐；具体酒店与房型在书面报价中确认。" : "4-star hotels with breakfast. Your written proposal names the hotels and room types."}</p>
    </JourneyFactCards>
    <section className="section"><div className="shell"><VehicleProof title={zh ? "按人数与行李安排车辆" : "A vehicle matched to your party"} copy={zh ? "私人专车配中文司机，可使用翻译器简单沟通。以下为七座商务车示例；具体车型及升级费用在报价中确认。" : "Private transport with a Chinese-speaking driver who can use translation tools for simple communication. The seven-seat MPV below is an example; your vehicle and any upgrade cost are confirmed in your quote."} /></div></section>
  </>;
}
