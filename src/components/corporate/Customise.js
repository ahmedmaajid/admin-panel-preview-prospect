"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import { customise, customiseIntro } from "@/data/corporate";

const Q = "(prefers-reduced-motion: reduce)";
const subscribe = (cb) => {
  const m = matchMedia(Q);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useReduced = () => useSyncExternalStore(subscribe, () => matchMedia(Q).matches, () => true);

export default function Customise() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const reduced = useReduced();

  // Pin the section and move the row left as the page scrolls, eased with a lerp.
  useEffect(() => {
    if (reduced) return undefined;
    const sec = sectionRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!sec || !track || !thumb) return undefined;
    let dist = 0;
    let cur = 0;
    let raf = 0;
    const measure = () => {
      dist = Math.max(0, track.scrollWidth - window.innerWidth);
      sec.style.height = `${dist + window.innerHeight}px`;
    };
    const tick = () => {
      const p = dist ? Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / dist)) : 0;
      cur += (p - cur) * 0.12;
      if (Math.abs(p - cur) < 0.0005) cur = p;
      track.style.transform = `translate3d(${-cur * dist}px, 0, 0)`;
      thumb.style.transform = `translate3d(${cur * 200}px, 0, 0)`;
      raf = requestAnimationFrame(tick);
    };
    measure();
    window.addEventListener("resize", measure);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      sec.style.height = "";
      track.style.transform = "";
    };
  }, [reduced]);

  return (
    <section ref={sectionRef} className="relative" aria-labelledby="cust-title">
      <div className={reduced ? "py-16 lg:py-[120px]" : "sticky top-0 flex h-screen flex-col justify-center overflow-hidden"}>
        <h2 id="cust-title" className="max-w-[1015px] px-pad font-montreal text-[28px] leading-[30px] font-normal tracking-tight text-ink lg:text-[38px] lg:leading-[40px]">
          {customiseIntro.title}
        </h2>
        <div className={reduced ? "overflow-x-auto [scrollbar-width:none]" : ""}>
          <ul ref={trackRef} className="flex w-max items-start gap-5 px-pad lg:gap-6 pt-10 pb-10 will-change-transform lg:pt-14 lg:pb-14">
            {customise.map((item) => {
              return (
                <li key={item.title} className="group w-[60vw] shrink-0 sm:w-[32vw] lg:w-[18vw]">
                  <div className="relative overflow-hidden bg-[#efebe5]" style={{ aspectRatio: item.ratio }}>
                    {item.image && <Image src={item.image} alt="" fill sizes="(min-width:1024px) 18vw, 60vw" className="object-cover" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-4">
                    <h3 className="font-montreal text-sm font-medium text-ink">{item.title}</h3>
                  </div>
                  <p className="mt-2 max-w-[300px] text-[14px] leading-[18px] text-ink opacity-60">{item.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
        {!reduced && (
          <div className="mx-auto h-[3px] w-[300px] max-w-[70vw] overflow-hidden" aria-hidden="true">
            <div className="relative top-px h-px bg-[#d7d4cf]" />
            <div ref={thumbRef} className="relative -top-[2px] h-[3px] w-[100px] bg-[#5c5951]" />
          </div>
        )}
      </div>
    </section>
  );
}
