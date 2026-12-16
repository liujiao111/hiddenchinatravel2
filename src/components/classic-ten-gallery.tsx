"use client";

import Image from "next/image";
import { useState } from "react";
import s from "./classic-ten.module.css";

export function ClassicGallery({photos,zh}:{photos:{src:string;caption:string}[];zh:boolean}) {
  const [current,select]=useState(0);
  const shift=(n:number)=>select(i=>(i+n+photos.length)%photos.length);
  return <figure className={s.gallery} aria-label={zh?"沿途风景":"Journey photographs"}
    onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();shift(e.key==="ArrowLeft"?-1:1)}}}>
    <Image src={photos[current].src} alt={photos[current].caption} fill unoptimized priority={current===0} sizes="(max-width:800px) 100vw, 56vw"/>
    <figcaption>
      <span aria-live="polite" aria-atomic="true"><b>{String(current+1).padStart(2,"0")} / {String(photos.length).padStart(2,"0")}</b>{photos[current].caption}</span>
      <div>{[-1,1].map(n=><button type="button" key={n} aria-label={n<0?(zh?"上一张":"Previous photo"):(zh?"下一张":"Next photo")} onClick={()=>shift(n)}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" style={{transform:n<0?"rotate(180deg)":undefined}}><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
      </button>)}</div>
    </figcaption>
  </figure>;
}
