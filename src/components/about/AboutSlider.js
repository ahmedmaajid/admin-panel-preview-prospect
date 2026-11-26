"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { slides } from "@/data/about";
import styles from "@/app/about/AboutPage.module.css";

const Q = "(prefers-reduced-motion: reduce)";
const subscribe = (cb) => {
  const m = matchMedia(Q);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useReduced = () => useSyncExternalStore(subscribe, () => matchMedia(Q).matches, () => true);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function Slide({ s, i, active }) {
  const two = s.images.length > 1;
  return (
    <li data-slide={i} data-current={active} className={styles.slide}>
      <div className={styles.slideInner}>
        <div className={`${styles.slidePhoto} ${two ? styles.slideTwo : ""}`}>
          {two
            ? s.images.map((im) => (
                <div key={im.src}>
                  <Image src={im.src} alt={im.alt} fill unoptimized sizes="25vw" />
                </div>
              ))
            : <Image src={s.images[0].src} alt={s.images[0].alt} fill unoptimized sizes="50vw" />}
        </div>
        <div className={styles.slideCopy}>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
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
      let nearest = Infinity;
      track.querySelectorAll("[data-slide]").forEach((el, i) => {
        const center = el.offsetLeft + el.offsetWidth / 2 - cur;
        const distance = Math.abs(center - window.innerWidth / 2);
        if (distance < nearest) { nearest = distance; a = i; }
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
    const centered = el.offsetLeft + el.offsetWidth / 2 - window.innerWidth / 2;
    if (reduced) {
      track.parentElement.scrollTo({ left: centered, behavior: "smooth" });
      setActive(i);
      return;
    }
    const { dist, len, hold } = geo.current;
    const p = dist ? clamp(centered / dist, 0, 1) : 0;
    const top = wrapRef.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + hold + p * len, behavior: "smooth" });
  };

  return (
    <section ref={wrapRef} className={styles.slider} aria-labelledby="about-slides-title">
      <div className={`${styles.sliderStage} ${reduced ? "" : "sticky top-0 flex h-screen flex-col overflow-hidden"}`}>
        <div className={styles.sliderHeader}>
          <h2 id="about-slides-title">What we care about</h2>
          <div className={styles.sliderControls}>
            <span aria-live="polite">{String(active + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
            <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous theme">←</button>
            <button type="button" onClick={() => go(active + 1)} disabled={active === slides.length - 1} aria-label="Next theme">→</button>
          </div>
        </div>
        <div className={reduced ? "overflow-x-auto pb-6 [scrollbar-width:none]" : "flex flex-1 items-center"}>
          <ul ref={trackRef} className={styles.sliderTrack}>
            {slides.map((s, i) => <Slide key={s.id} s={s} i={i} active={i === active} />)}
          </ul>
        </div>
      </div>
    </section>
  );
}
