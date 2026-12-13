"use client";

import Image from "next/image";
import { useState } from "react";

const photos = {
  five: [
    ["five-seat-car-exterior-01", "Five-seat car exterior, view 1", "5座车外观图1"],
    ["five-seat-car-exterior-02", "Five-seat car exterior, view 2", "5座车外观图2"],
    ["five-seat-car-exterior-03", "Five-seat car exterior, view 3", "5座车外观图3"],
  ],
  seven: [
    ["seven-seat-mpv-exterior-three-quarter", "Seven-seat MPV exterior", "7座商务车外观"],
    ["seven-seat-mpv-front-seats", "Seven-seat MPV front seats", "7座商务车前排"],
    ["seven-seat-mpv-captain-seats", "Seven-seat MPV second row", "7座商务车第二排"],
    ["7_seats_mpv_private_car_front", "Additional seven-seat MPV exterior", "另一款7座商务车外观"],
    ["7_seats_mpv_private_car_inside1webp", "Additional seven-seat MPV interior, view 1", "另一款7座商务车内饰图1"],
    ["7_seats_mpv_private_car_inside2", "Additional seven-seat MPV interior, view 2", "另一款7座商务车内饰图2"],
    ["7_seats_mpv_private_car_inside3", "Additional seven-seat MPV interior, view 3", "另一款7座商务车内饰图3"],
  ],
} as const;

export function DriverVehicleGallery({ zh }: { zh: boolean }) {
  const [vehicle, setVehicle] = useState<keyof typeof photos>("five");
  const [index, setIndex] = useState(0);
  const slides = photos[vehicle];
  const [file, enAlt, zhAlt] = slides[index];
  const T = (en: string, cn: string) => zh ? cn : en;
  const label = (key: keyof typeof photos) => key === "five"
    ? T("5-seat private car", "5座私人汽车")
    : T("7-seat MPV", "7座商务车");

  return <div className="driver-vehicle-grid">
    <div className="driver-underlined-options driver-vehicle-switch" role="group" aria-label={T("Vehicle category", "车型")}>
      {(["five", "seven"] as const).map(key => (
        <button key={key} type="button" aria-pressed={vehicle === key} onClick={() => {
          if (key === vehicle) return;
          setVehicle(key);
          setIndex(0);
        }}>{label(key)}</button>
      ))}
    </div>
    <div className="driver-vehicle-gallery" role="group" aria-label={T("Vehicle photos", "车型照片")}>
      <div className="driver-vehicle-photo">
        <Image src={`/assets/partners/vehicles/${file}.webp`} alt={T(enAlt, zhAlt)} fill sizes="(max-width:800px) 100vw, (max-width:1220px) 60vw, 700px" />
        <span className="driver-vehicle-photo-count" aria-live="polite">
          {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          <span className="sr-only"> · {T(enAlt, zhAlt)}</span>
        </span>
        <div className="driver-vehicle-controls">
          <button type="button" aria-label={T("Previous photo", "上一张照片")} onClick={() => setIndex(i => (i + slides.length - 1) % slides.length)}>‹</button>
          <button type="button" aria-label={T("Next photo", "下一张照片")} onClick={() => setIndex(i => (i + 1) % slides.length)}>›</button>
        </div>
      </div>
      <div className="driver-vehicle-thumbnails" role="group" aria-label={T("Choose a photo", "选择照片")}>
        {slides.map(([src, en, cn], slideIndex) => <button key={src} type="button" aria-pressed={slideIndex === index} aria-label={T(en, cn)} onClick={() => setIndex(slideIndex)}>
          <Image src={`/assets/partners/vehicles/${src}.webp`} alt="" fill sizes="80px" />
        </button>)}
      </div>
    </div>
    <div className="driver-vehicle-copy">
      <h3>{label(vehicle)}</h3>
      <dl>
        <div><dt>{T("Travellers", "乘客人数")}</dt><dd>{vehicle === "five" ? T("Recommended for 1–3", "建议1–3人") : T("Up to 6 travellers", "最多6位旅客")}</dd></div>
        <div><dt>{T("Luggage guide", "行李参考")}</dt><dd>{vehicle === "five" ? T("Up to 3 large cases · dimensions checked", "最多3个大箱 · 需核实尺寸") : T("Space confirmed based on your luggage", "根据实际行李确认空间")}</dd></div>
      </dl>
      <p>{T("Photos show examples from local partners. The assigned vehicle may vary. We check luggage space before confirming.", "图片为当地合作方的实车示例，实际派车可能不同。确认前我们会核实行李空间。")}</p>
      <a href="#driver-quote-form" data-custom-driver-quote className="driver-text-link">{T("Need a larger vehicle? Request a quote", "需要更大车型？提交需求")}</a>
    </div>
  </div>;
}
