"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

// "Our Story" home section, modelled on lujoliving.com.
// Desktop (lg+): sticky tab menu on the left, text slides scroll normally in the
// middle column, sticky photo on the right cross-fades to the slide whose top
// passes 20% of the viewport. A soft gradient fades the next slide in from below.
// Mobile: the whole block pins to the viewport inside a tall wrapper
// (slides x pinned height). Scroll progress picks the active slide; text and
// photo cross-fade in place.
// PLACEHOLDER COPY: the story text below is sample copy, to be replaced by the client.
const slides = [
  {
    id: "our-story",
    tab: "Our Story",
    title: "Our story,",
    accent: "mostly for you.",
    text: "Colour Press began with a slightly stubborn idea: the things you write on every day should feel as good as the thoughts you put in them. So we make planners, notebooks and gift sets with proper paper, honest binding and covers you will happily leave out on the desk. Mostly for you, occasionally for show.",
    cta: { href: "/about", label: "Read our story" },
    image: "/images/corporate/bulk-pricing.webp",
    video: "https://res.cloudinary.com/drfbnlxpf/video/upload/v1791880510/SnapReels.Net_AQNEJM1iJcuIFoUsc1OrIrBIhBlTXdvkZ9NQDyuOCkRALFfAczT9AwbZ9mdwbSvP1B-BauLbp4ZMlSgAVOaqPxS5jDua9VlGVEg1CWo_jaeluk.mp4",
    alt: "Stack of linen bound notebooks in warm colours",
  },
  {
    id: "meet-the-founder",
    tab: "Meet the founder",
    title: "Meet the",
    accent: "founder.",
    // PLACEHOLDER COPY: sample founder text, to be replaced by the client.
    text: "Behind every notebook is one person who has strong opinions about paper weight and has never once owned too many pens. What started at a kitchen table with a borrowed printer is now a small studio, but the rule has not changed: if it is not good enough for the founder's own desk, it does not leave the building.",
    image: "/images/corporate/logo-printing.webp",
    video: "https://res.cloudinary.com/drfbnlxpf/video/upload/v1791880507/SnapReels.Net_AQNVSu335jmV6dMxXwUoZWgbND3gG6BpZHesLOV7rYEX_DAgdAmEMWSn3vNKQ9JwFJU4iDPJTzFs_Ygw9CNDRd-HUejUnePlhC6WNZw_ha6bpj.mp4",
    alt: "The Colour Press founder at work in the studio",
  },
  {
    id: "our-paper",
    tab: "Our Paper",
    title: "Our paper,",
    accent: "ready for the year.",
    text: "We are fussy about paper so you do not have to be. Smooth, heavyweight stocks that welcome a fountain pen, lay flat bindings that behave themselves and covers built to survive a full year in a work bag. Ready for your 2027 plans, and the ones you have not made yet.",
    cta: { href: "/shop", label: "Shop the range" },
    image: "/images/corporate/teams-offices.webp",
    alt: "Open notebook on a desk in soft window light",
  },
];

const LG = "(min-width: 62.5rem)";
const fade = "transition-opacity duration-500 ease-smooth motion-reduce:transition-none";
// Cloudinary: insert transformations right after /video/upload/
const CLD = "/video/upload/";
const cld = (url, tr) => url.replace(CLD, `${CLD}${tr}/`);
const posterOf = (url) => cld(url, "so_0,f_auto,q_auto,w_900").replace(/\.mp4$/, ".jpg");

// Image, or a lazy video that only plays while it is the active slide AND on screen
function Media({ s, sizes, active, reduced, sound, setSound }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (ref.current) ref.current.muted = !sound;
  }, [sound]);
  const play = active && inView && !reduced;
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (play) {
      v.preload = "auto";
      v.play().catch(() => {});
    } else v.pause();
  }, [play]);

  if (!s.video) return <Image src={s.image} alt={s.alt} fill sizes={sizes} className="object-cover" />;
  return (
    <>
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        poster={posterOf(s.video)}
        controls={reduced}
        aria-label={s.alt}
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source media="(max-width: 999px)" src={cld(s.video, "f_auto,q_auto,vc_auto,w_600,c_limit")} />
        <source src={cld(s.video, "f_auto,q_auto,vc_auto,w_900,c_limit")} />
      </video>
      {!reduced && (
        <button
          type="button"
          onClick={() => setSound((x) => !x)}
          aria-pressed={sound}
          className="absolute top-4 right-4 z-[5] rounded-full border border-white bg-black/25 px-3 py-1.5 font-glacial text-[14px] leading-none font-normal text-white backdrop-blur-sm"
        >
          {sound ? "Sound off" : "Sound on"}
        </button>
      )}
    </>
  );
}

function Tab({ slide, active, onClick, mobile }) {
  return (
    <a
      href={`#${slide.id}`}
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={`relative flex items-center font-glacial text-[13px] leading-none font-normal whitespace-nowrap text-head transition-[opacity,padding] duration-500 ease-smooth motion-reduce:transition-none ${
        active ? "opacity-100" : "opacity-75"
      } ${mobile ? (active ? "pl-[27px]" : "pl-0") : "gap-16"}`}
    >
      <span
        aria-hidden="true"
        className={`h-px w-[19px] flex-none origin-left bg-brand-teal transition-[opacity,transform] duration-500 ease-smooth motion-reduce:transition-none ${
          mobile ? "absolute top-[5px] left-0" : ""
        } ${active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"}`}
      />
      {slide.tab}
    </a>
  );
}

function Cta({ cta }) {
  if (!cta) return null;
  return (
    <Link
      href={cta.href}
      className="mt-8 inline-flex h-[34px] items-center justify-center rounded-full border border-ink px-6 pt-[1px] font-glacial text-[14px] leading-none font-normal text-ink transition-colors duration-300 hover:bg-ink/5"
    >
      {cta.label}
    </Link>
  );
}

function Copy({ slide, mobile }) {
  return (
    <>
      <h2
        className={`mb-5 font-serif font-normal tracking-[-0.025em] text-head ${
          mobile ? "text-[clamp(38px,10vw,50px)] leading-[0.98]" : "text-[clamp(42px,4vw,58px)] leading-[0.98]"
        }`}
      >
        <span className="block font-normal">{slide.title}</span>
        <span className="block italic text-subtle">{slide.accent}</span>
      </h2>
      <p
        className={`font-glacial text-[14px] leading-[21px] font-normal tracking-[-0.255px] text-ink ${mobile ? "max-w-[380px]" : "max-w-[30rem]"}`}
      >
        {slide.text}
      </p>
      <Cta cta={slide.cta} />
    </>
  );
}

export default function OurStory() {
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [sound, setSound] = useState(false);
  const textRefs = useRef([]);
  const mediaRef = useRef(null);
  const contentRef = useRef(null);
  const wrapRef = useRef(null); // mobile tall wrapper
  const sectionRef = useRef(null);

  // Hide the site navbar while this section fills the top of the screen (like Lujo)
  useEffect(() => {
    const root = document.documentElement;
    const check = () => {
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      root.classList.toggle("story-nav-hidden", r.top <= 1 && r.bottom > 80);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      root.classList.remove("story-nav-hidden");
    };
  }, []);
  const pinRef = useRef(null); // mobile pinned block

  useEffect(() => {
    const lg = window.matchMedia(LG);
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const layout = () => {
      setReduced(rm.matches);
      if (lg.matches) {
        // Lujo: content padding-bottom = half the photo height + 160px
        if (contentRef.current && mediaRef.current)
          contentRef.current.style.paddingBottom = `${mediaRef.current.offsetHeight / 2 + 160}px`;
        if (wrapRef.current) wrapRef.current.style.height = "";
      } else if (wrapRef.current && pinRef.current && !rm.matches) {
        wrapRef.current.style.height = `${slides.length * 100}dvh`;
        pinRef.current.style.top = "";
      }
    };

    const update = () => {
      frame = 0;
      let next = 0;
      if (lg.matches) {
        const line = window.innerHeight * 0.2;
        textRefs.current.forEach((el, i) => {
          if (el && el.getBoundingClientRect().top <= line) next = i;
        });
      } else if (wrapRef.current && !rm.matches) {
        const { top, height } = wrapRef.current.getBoundingClientRect();
        const step = height / slides.length;
        if (top > 0) next = 0;
        else if (-top > height) next = slides.length - 1;
        else next = Math.min(slides.length - 1, Math.max(0, Math.floor((-top + step * 0.4) / step)));
      }
      setActive((prev) => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      layout();
      onScroll();
    };

    onResize();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    lg.addEventListener("change", onResize);
    rm.addEventListener("change", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      lg.removeEventListener("change", onResize);
      rm.removeEventListener("change", onResize);
    };
  }, []);

  const behavior = () => (reduced ? "auto" : "smooth");

  const goDesktop = (i) => (e) => {
    e.preventDefault();
    const el = textRefs.current[i];
    if (!el) return;
    // content slides have 128px top padding; land the slide top just above the 20% line
    const y = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2 + 2;
    window.scrollTo({ top: i === 0 ? y - 2 : y, behavior: behavior() });
  };

  const goMobile = (i) => (e) => {
    e.preventDefault();
    const wrap = wrapRef.current;
    if (!wrap) return;
    const step = wrap.offsetHeight / slides.length;
    const y = wrap.getBoundingClientRect().top + window.scrollY + step * i + 1;
    window.scrollTo({ top: y, behavior: behavior() });
  };

  return (
    <section ref={sectionRef} id="about" aria-label="Our story" className="relative z-[2] bg-stage">
      <link rel="preconnect" href="https://res.cloudinary.com" />
      {/* ===== Desktop (lg+) ===== */}
      <div className="hidden lg:grid lg:grid-cols-2">
        <div className="grid grid-cols-[1fr_0.91489fr] max-[74.999rem]:grid-cols-[auto_1fr]">
          <nav aria-label="Our story sections" className="sticky top-0 flex h-max flex-col items-start gap-8 px-8 pt-[136px] pb-32">
            {slides.map((s, i) => (
              <Tab key={s.id} slide={s} active={active === i} onClick={goDesktop(i)} />
            ))}
          </nav>
          <div ref={contentRef} className="relative flex flex-col items-start gap-[112px] border-l border-[#d7d4cf] px-8">
            {slides.map((s, i) => (
              <div key={s.id} id={s.id} ref={(el) => (textRefs.current[i] = el)} className="pt-32">
                <Copy slide={s} />
              </div>
            ))}
          </div>
        </div>
        <div className="relative pb-40">
          <div ref={mediaRef} className="sticky top-0 ml-auto grid min-h-dvh max-w-[613px] grid-cols-1">
            {slides.map((s, i) => (
              <div
                key={s.id}
                className={`relative col-start-1 row-start-1 aspect-[613/800] w-full overflow-hidden ${fade} ${
                  active === i ? "visible opacity-100" : "invisible opacity-0"
                }`}
              >
                <Media s={s} sizes="(min-width: 1000px) 613px, 100vw" active={active === i} reduced={reduced} sound={sound} setSound={setSound} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ===== Mobile / tablet ===== */}
      {reduced ? (
        // Reduced motion: no pinning, slides simply stack
        <div className="lg:hidden">
          {slides.map((s, i) => (
            <div key={s.id} id={`${s.id}-m`}>
              <div className="px-[calc(var(--spacing-inset)+var(--spacing-fp))] pt-8 pb-14">
                <p className="mb-6 font-glacial text-[13px] leading-none font-normal text-head">{s.tab}</p>
                <Copy slide={s} mobile />
              </div>
              <div className="relative aspect-[393/513] w-full overflow-hidden">
                <Media s={s} sizes="100vw" active={active === i} reduced={reduced} sound={sound} setSound={setSound} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div ref={wrapRef} className="relative lg:hidden" style={{ height: `${slides.length * 100}dvh` }}>
          <div ref={pinRef} className="sticky top-0 z-[12] flex h-dvh flex-col overflow-hidden">
            <div className="flex-none bg-stage px-[calc(var(--spacing-inset)+var(--spacing-fp))] pt-6">
              <nav aria-label="Our story sections" className="flex gap-8 overflow-x-auto [scrollbar-width:none]">
                {slides.map((s, i) => (
                  <Tab key={s.id} slide={s} active={active === i} onClick={goMobile(i)} mobile />
                ))}
              </nav>
              <div className="grid">
                {slides.map((s, i) => (
                  <div
                    key={s.id}
                    aria-hidden={active !== i}
                    className={`col-start-1 row-start-1 pt-6 pb-6 ${
                      active === i ? "visible opacity-100" : "invisible opacity-0"
                    }`}
                  >
                    <Copy slide={s} mobile />
                  </div>
                ))}
              </div>
            </div>
            <div className="relative grid min-h-0 flex-1">
              {slides.map((s, i) => (
                <div
                  key={s.id}
                  className={`relative col-start-1 row-start-1 h-full w-full overflow-hidden ${fade} ${
                    active === i ? "visible opacity-100" : "invisible opacity-0"
                  }`}
                >
                  <Media s={s} sizes="100vw" active={active === i} reduced={reduced} sound={sound} setSound={setSound} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
