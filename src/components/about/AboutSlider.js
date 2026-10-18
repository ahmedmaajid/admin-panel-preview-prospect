"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { slides } from "@/data/about";

const Q = "(prefers-reduced-motion: reduce)";
const subscribe = (cb) => {
  const m = matchMedia(Q);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useReduced = () => useSyncExternalStore(subscribe, () => matchMedia(Q).matches, () => true);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function Slide({ s, i }) {
  const left = s.textSide === "left";
  const two = s.images.length > 1;
  return (
    <li data-slide={i} className={`box-content h-[calc(100vh-196px)] w-[calc(100vw-56px)] shrink-0 ${i === 0 ? "pl-8" : ""} ${i === slides.length - 1 ? "pr-8" : ""}`}>
      <div className="grid h-full grid-rows-[1fr_auto] overflow-hidden bg-[#f3f0ea] min-[900px]:grid-cols-[1fr_.977fr] min-[900px]:grid-rows-1">
        <div className={`relative min-h-0 ${left ? "min-[900px]:order-2" : ""} ${two ? "flex items-center justify-center gap-4 p-6" : ""}`}>
          {two
            ? s.images.map((im) => (
                <div key={im.src} className="relative aspect-[3/4] h-full max-h-[52vh] min-h-0">
                  <Image src={im.src} alt={im.alt} fill sizes="25vw" className="object-contain" />
                </div>
              ))
            : <Image src={s.images[0].src} alt={s.images[0].alt} fill sizes="50vw" className="object-contain" />}
        </div>
        <div className={`flex flex-col justify-center p-6 min-[900px]:pr-10 ${left ? "min-[900px]:order-1 min-[900px]:pl-[192px]" : "min-[900px]:pl-[120px]"}`}>
          <h3 className="font-serif text-[30px] leading-none font-normal tracking-[-0.015em] italic md:text-[40px]">{s.title}</h3>
          <p className="mt-3 max-w-[337px] font-glacial text-[14px] leading-[18px] opacity-70 md:mt-5 md:text-[16px] md:leading-[21px]">{s.text}</p>
        </div>
      </div>
    </li>
  );
}

export default function AboutSlider() {
  const reduced = useReduced();
  const wrapRef = useRef(null);
  const trackRef = useRef(null);
  const geo = useRef({ dist: 0, len: 0, hold: 0 });
  const [active, setActive] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    let frame = 0;
    const update = () => {
      const bounds = wrap.getBoundingClientRect();
      wrap.toggleAttribute("data-about-pinned", bounds.top <= 0 && bounds.bottom >= (reduced ? 76 : window.innerHeight));
      frame = 0;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      wrap.removeAttribute("data-about-pinned");
    };
  }, [reduced]);

  useEffect(() => {
    if (reduced) return undefined;
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (!wrap || !track) return undefined;
    let cur = 0;
    let raf = 0;
    let last = -1;
    const measure = () => {
      const dist = Math.max(0, track.scrollWidth - window.innerWidth);
      const len = dist * 1.1;
      const hold = len * 0.05;
      geo.current = { dist, len, hold };
      wrap.style.height = `${window.innerHeight + len + hold * 2}px`;
    };
    const tick = () => {
      const { dist, len, hold } = geo.current;
      const p = len ? clamp((-wrap.getBoundingClientRect().top - hold) / len, 0, 1) : 0;
      cur += (p * dist - cur) * 0.1;
      if (Math.abs(p * dist - cur) < 0.3) cur = p * dist;
      track.style.transform = `translate3d(${-cur}px, 0, 0)`;
      let a = 0;
      track.querySelectorAll("[data-slide]").forEach((el, i) => {
        if (el.offsetLeft - cur <= window.innerWidth * 0.4) a = i;
      });
      if (a !== last) { last = a; setActive(a); }
      raf = requestAnimationFrame(tick);
    };
    measure();
    window.addEventListener("resize", measure);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      wrap.style.height = "";
      track.style.transform = "";
    };
  }, [reduced]);

  const go = (i) => {
    const track = trackRef.current;
    const el = track?.querySelector(`[data-slide="${i}"]`);
    if (!el) return;
    if (reduced) {
      track.parentElement.scrollTo({ left: i ? el.offsetLeft : 0 });
      setActive(i);
      return;
    }
    const { dist, len, hold } = geo.current;
    const p = dist ? clamp((i ? el.offsetLeft : 0) / dist, 0, 1) : 0;
    const top = wrapRef.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + hold + p * len, behavior: "smooth" });
  };

  return (
    <section ref={wrapRef} className="relative" aria-labelledby="about-slides-title">
      <h2 id="about-slides-title" className="sr-only font-serif italic">What we care about</h2>
      <div className={reduced ? "" : "sticky top-0 flex h-screen flex-col overflow-hidden lg:pt-12"}>
        <nav aria-label="Themes" className="sticky top-0 z-10 h-[76px] shrink-0 overflow-x-auto bg-bg [scrollbar-width:none] lg:top-12 [&::-webkit-scrollbar]:hidden">
          <ul className="flex h-full w-max items-center gap-8 px-8 py-4">
            {slides.map((s, i) => {
              const on = i === active;
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => go(i)} aria-current={on ? "true" : undefined}
                    className={`relative font-glacial text-[14px] font-medium whitespace-nowrap text-ink transition-[opacity,padding] duration-500 ease-smooth ${on ? "pl-[27px] opacity-100" : "opacity-50 hover:opacity-100"}`}>
                    <span aria-hidden="true" className={`absolute top-1/2 left-0 h-px w-[19px] bg-ink transition-[translate,opacity] duration-500 ease-smooth ${on ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"}`} />
                    {s.title}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className={reduced ? "overflow-x-auto pb-6 [scrollbar-width:none]" : "flex flex-1 items-center"}>
          <ul ref={trackRef} className="flex w-max gap-2 will-change-transform">
            {slides.map((s, i) => <Slide key={s.id} s={s} i={i} />)}
          </ul>
        </div>
      </div>
    </section>
  );
}
