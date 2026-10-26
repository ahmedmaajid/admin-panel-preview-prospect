"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import { makeIntro, services } from "@/data/corporate";
import s from "@/app/corporate/CorporatePage.module.css";

const assets = {
  gifts: "corporate-gifts.png",
  events: "evens-and-weddings.png",
  teams: "teams-and-offices.png",
  logo: "logo-printing.png",
  bulk: "bulk-orders.png",
};
const query = "(prefers-reduced-motion: reduce)";
const subscribe = (callback) => {
  const media = matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const useReducedMotion = () => useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => true);
const clamp = (value) => Math.max(0, Math.min(1, value));

export default function WhatWeMake() {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const section = sectionRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!section || !viewport || !track) return undefined;

    let distance = 0;
    let frame = 0;
    const measure = () => {
      distance = Math.max(0, track.scrollWidth - viewport.clientWidth);
      section.style.height = `${window.innerHeight + distance}px`;
      update();
    };
    const update = () => {
      const progress = distance ? clamp(-section.getBoundingClientRect().top / distance) : 0;
      track.style.transform = `translate3d(${-progress * distance}px, 0, 0)`;
      frame = 0;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(viewport);
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      section.style.height = "";
      track.style.transform = "";
    };
  }, [reducedMotion]);

  return <section ref={sectionRef} className={s.makeScroll} aria-labelledby="make-title">
    <div className={reducedMotion ? s.makeReduced : s.makeStage}>
      <div className={s.makeHeading}>
        <div><p className={s.makeLabel}>Made for every occasion</p><h2 id="make-title">{makeIntro.title}</h2></div>
        <p>Thoughtful stationery for clients, teams, events and everything in between.</p>
      </div>
      <div ref={viewportRef} className={s.makeViewport}>
        <div ref={trackRef} className={s.makeTrack}>
          {services.map((item, index) => <article className={s.makePanel} key={item.id}>
            <div className={s.makePhoto}><Image src={`/images/corporate/what-we-make/${assets[item.id]}`} alt="" fill sizes="(min-width: 900px) 25vw, 72vw" /></div>
            <div className={s.makeCaption}><span>{String(index + 1).padStart(2, "0")}</span><h3>{item.name}</h3></div>
            <p>{item.text}</p>
          </article>)}
        </div>
      </div>
      <div className={s.makeFoot}><span>Scroll to explore <span aria-hidden="true">→</span></span><a href="#quote" className={s.textLink}>{makeIntro.cta} <span aria-hidden="true">↗</span></a></div>
    </div>
  </section>;
}
