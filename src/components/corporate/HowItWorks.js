"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { howIntro, services, steps } from "@/data/corporate";
import { h2, wrap } from "./styles";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function Intro({ progress, showProgress }) {
  return (
    <div>
      <h2 id="how-title" className={h2}>{howIntro.label}</h2>
      {showProgress && (
        <div className="mt-8 flex gap-1.5" aria-hidden="true">
          {steps.map((s, i) => (
            <i key={s.num} className={`h-px w-7 transition-colors duration-300 ${i <= progress ? "bg-ink" : "bg-[#E5E5E5]"}`} />
          ))}
        </div>
      )}
    </div>
  );
}

function Card({ step, i, className = "", style, stacked }) {
  const image = services[i]?.image;
  return (
    <article className={`${stacked ? "absolute inset-0 flex flex-col overflow-hidden bg-bg" : ""} ${className}`} style={style}>
      <div className={`relative overflow-hidden ${stacked ? "min-h-0 flex-1" : "aspect-[4/5]"}`}>
        {image ? <Image src={image} alt="" fill sizes="320px" className="object-cover" /> : <span className="absolute bottom-2 left-2.5 text-[11px] text-ink opacity-60">{step.placeholder}</span>}
      </div>
      <div data-text className="shrink-0 bg-bg pb-1 transition-opacity duration-300 ease-smooth"><p className="mt-3 text-[11px] text-ink opacity-50">{step.num}</p>
      <h3 className="mt-0.5 text-[18px] leading-[22px] font-medium text-ink">{step.title}</h3>
      <p className="text-[18px] leading-[22px] text-ink opacity-60">{step.text}</p></div>
    </article>
  );
}

// Mobile / reduced motion: cards stack and fade up as they enter the view.
function StaticCards({ reduced }) {
  const listRef = useRef(null);
  useEffect(() => {
    if (reduced) return;
    const items = listRef.current?.querySelectorAll("[data-card]") || [];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("opacity-100", "translate-y-0"); e.target.classList.remove("opacity-0", "translate-y-4"); io.unobserve(e.target); }
      }),
      { threshold: 0.15 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reduced]);

  return (
    <div ref={listRef} className="grid max-w-[880px] gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <div key={s.num} data-card className={reduced ? "" : "translate-y-4 opacity-0 transition-[opacity,translate] duration-700 ease-smooth"}>
          <Card step={s} i={i} className="lg:grid-cols-1" />
        </div>
      ))}
    </div>
  );
}

export default function HowItWorks() {
  const sectionRef = useRef(null);
  const cardRefs = useRef([]);
  const [mode, setMode] = useState("static"); // "pinned" on lg+ with motion allowed
  const [reduced, setReduced] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const rm = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReduced(rm.matches); setMode(rm.matches ? "static" : "pinned"); };
    update();
    rm.addEventListener("change", update);
    return () => rm.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (mode !== "pinned") return;
    let ticking = false;
    let last = -1;
    const n = steps.length - 1; // 3 transitions for 4 cards

    const render = () => {
      ticking = false;
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = clamp(-r.top / total, 0, 1) * n; // 0..3

      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const enter = clamp(p - (i - 1), 0, 1); // 0 = below, 1 = in place
        const eased = 1 - Math.pow(1 - enter, 3);
        const covered = clamp(p - i, 0, n); // cards now on top of this one
        const y = i === 0 ? 0 : (1 - eased) * 240; // % slide up from below
        const scale = 1 - covered * 0.05;
        const lift = -covered * 18;
        card.style.transform = `translate3d(0, calc(${y}% + ${lift}px), 0) scale(${scale})`;
        card.style.zIndex = String(10 + i); const txt = card.querySelector("[data-text]"); if (txt) txt.style.opacity = covered > 0.35 ? "0" : "1";
      });
      const step = Math.round(p);
      if (step !== last) { last = step; setProgress(step); }
    };

    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    render();
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [mode]);

  if (mode === "pinned") {
    return (
      <section ref={sectionRef} className="relative h-[200vh]" aria-labelledby="how-title">
        <div className="sticky top-0 flex h-screen items-center overflow-hidden">
          <div className={`${wrap} grid items-center gap-8 lg:grid-cols-[4fr_7fr] lg:gap-20`}>
            <Intro progress={progress} showProgress />
            <div className="relative mt-6 h-[54vh] w-full max-w-[340px] lg:mt-0 lg:h-[420px] lg:max-w-[280px]">
              {steps.map((s, i) => (
                <div key={s.num} ref={(el) => { cardRefs.current[i] = el; }} className="absolute inset-0 origin-top bg-bg will-change-transform" style={{ transform: i ? "translate3d(0,240%,0)" : undefined }}>
                  <Card step={s} i={i} stacked />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 lg:py-32" aria-labelledby="how-title">
      <div className={`${wrap} grid gap-12`}>
        <Intro progress={0} />
        <StaticCards reduced={reduced} />
      </div>
    </section>
  );
}
