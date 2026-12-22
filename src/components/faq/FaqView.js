"use client";

import { useEffect, useRef, useState } from "react";
import { LegalMeta, Reveal } from "@/components/legal/LegalPage";
import { faqContact, faqGroups, faqIntro, faqMeta } from "@/data/faq";

// Navbar header (data-nav) slides up while the mobile pill bar is stuck, unless the menu is open.
const HIDE_NAV = "@media (max-width: 1023.98px) { html[data-faq-stuck]:not(.menu-open) header[data-nav] { translate: 0 -100% !important; transition: translate 300ms var(--ease-smooth, cubic-bezier(0.22, 1, 0.36, 1)) !important; } }";

const WA = `https://wa.me/${faqContact.whatsapp}?text=${encodeURIComponent(faqIntro.whatsappText)}`;

function Row({ id, item, open, onToggle }) {
  return (
    <li className="border-b border-ink/15">
      <h3>
        <button type="button" id={`${id}-q`} aria-expanded={open} aria-controls={`${id}-a`} onClick={onToggle}
          className="flex w-full items-center justify-between gap-6 py-6 text-left font-montreal text-[17px] leading-[1.3] font-normal text-neutral-950 sm:text-[19px] focus-visible:outline-2 focus-visible:outline-offset-4">
          {item.q}
          <span aria-hidden="true" className="relative size-3 shrink-0">
            <span className="absolute top-1/2 left-0 h-px w-3 bg-ink" />
            <span className={`absolute top-1/2 left-0 h-px w-3 bg-ink transition-transform duration-300 ease-smooth ${open ? "rotate-0" : "rotate-90"}`} />
          </span>
        </button>
      </h3>
      <div id={`${id}-a`} role="region" aria-labelledby={`${id}-q`}
        aria-hidden={!open} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-smooth motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="overflow-hidden">
          <p className="max-w-[620px] pb-7 pr-6 font-glacial text-[16px] leading-[1.55] text-neutral-800">{item.a}</p>
        </div>
      </div>
    </li>
  );
}

export default function FaqView() {
  const [active, setActive] = useState(faqGroups[0].id);
  const [open, setOpen] = useState(() => new Set());
  const [stuck, setStuck] = useState(false);
  const pillsRef = useRef(null);
  const sentinelRef = useRef(null);

  // Below lg the pill bar sticks at the top and the navbar slides away (see HIDE_NAV).
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.height > 0 && e.boundingClientRect.top < 1));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (stuck) html.setAttribute("data-faq-stuck", "");
    else html.removeAttribute("data-faq-stuck");
    return () => html.removeAttribute("data-faq-stuck");
  }, [stuck]);

  // Keep the active pill centred inside the row without moving the page.
  useEffect(() => {
    const row = pillsRef.current;
    const pill = row?.querySelector(`[data-id="${active}"]`);
    if (!row || !pill || row.scrollWidth <= row.clientWidth) return;
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2, behavior: smooth ? "smooth" : "auto" });
  }, [active]);

  // Active group: the last one whose top has passed the sticky bar or navbar (or the last group at the page end).
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      let cur = faqGroups[0].id;
      faqGroups.forEach((g) => {
        const el = document.getElementById(g.id);
        if (el && el.getBoundingClientRect().top <= 140) cur = g.id;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = faqGroups.at(-1).id;
      setActive(cur);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const go = (id) => {
    setActive(id);
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  };
  const toggle = (key) => setOpen((cur) => { const next = new Set(cur); if (next.has(key)) next.delete(key); else next.add(key); return next; });

  return (
    <main id="main" className="bg-white pt-16 font-montreal text-neutral-950 lg:pt-20">
      <style>{HIDE_NAV}</style>
      <header className="mx-auto max-w-[1280px] px-[clamp(20px,4vw,56px)] pb-0">
        <div className="flex items-baseline justify-between gap-4 border-t-[4px] border-neutral-950 border-b border-neutral-950 py-3 text-[12px] sm:text-[14px]">
          <p>Colour Press Stationery</p>
          <p className="text-right">Help and information</p>
        </div>
        <h1 className="py-12 text-center text-[clamp(42px,10vw,132px)] leading-[.92] font-semibold tracking-[-.06em] sm:py-14">Frequently asked<br />questions</h1>
        <div className="grid grid-cols-1 border-y border-neutral-950 border-b-[3px] sm:grid-cols-12">
          <p className="py-5 text-[clamp(24px,2.2vw,32px)] leading-[1.15] tracking-[-.025em] sm:col-span-8 sm:py-6 sm:pr-8">
            {faqIntro.text}
          </p>
          <a href={WA} target="_blank" rel="noopener noreferrer" className="flex min-h-16 items-center justify-between gap-4 border-t border-neutral-300 py-4 text-[14px] text-neutral-950 sm:col-span-4 sm:border-t-0 sm:border-l sm:px-8 sm:py-6">
            {faqIntro.whatsappLabel}<span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>      <div className="w-full bg-neutral-50 px-[clamp(22px,5vw,80px)] pt-6 pb-16 lg:pt-16 lg:pb-[120px]">

        <div ref={sentinelRef} aria-hidden="true" className="mt-10 h-px lg:hidden" />
        <nav ref={pillsRef} aria-label="Question groups" className={`sticky top-0 z-30 overflow-x-auto bg-neutral-50 py-2.5 [scrollbar-width:none] transition-[border-color] duration-200 lg:hidden [&::-webkit-scrollbar]:hidden border-b ${stuck ? "border-ink/10" : "border-transparent"}`}>
          <ul className="flex w-max gap-1.5">
            {faqGroups.map((g) => (
              <li key={g.id}>
                <button type="button" data-id={g.id} onClick={() => go(g.id)} aria-current={active === g.id ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center whitespace-nowrap border-b px-3 font-montreal text-[14px] font-medium transition-colors duration-200 ease-smooth ${active === g.id ? "border-neutral-900 text-neutral-950" : "border-transparent text-neutral-600"}`}>
                  {g.title}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 grid lg:mt-20 lg:grid-cols-12 lg:gap-x-6">
          <div className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-28">
          <nav aria-label="Question groups">
            <ul className="space-y-2.5">
              {faqGroups.map((g) => {
                const on = active === g.id;
                return (
                  <li key={g.id}>
                    <button type="button" onClick={() => go(g.id)} aria-current={on ? "true" : undefined}
                      className={`relative font-montreal text-left text-sm font-medium transition-[color,padding] duration-500 ease-smooth ${on ? "pl-6 text-ink" : "text-ink/50 hover:text-ink"}`}>
                      <span aria-hidden="true" className={`absolute top-1/2 left-0 h-px w-4 -translate-y-1/2 bg-ink transition-[translate,opacity] duration-500 ease-smooth ${on ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"}`} />
                      {g.title}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
              <LegalMeta items={faqMeta} className="mt-10 flex flex-col gap-5 [&_dt]:font-montreal [&_dd]:font-montreal" />
            </div>
          </div>

          <div className="lg:col-span-8 lg:col-start-5">
            {faqGroups.map((g, gi) => (
              <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className={`scroll-mt-[80px] lg:scroll-mt-28 ${gi ? "mt-16 lg:mt-24" : ""}`}>
                <Reveal>
                <h2 id={`${g.id}-title`} className="mb-6 font-montreal text-[clamp(28px,3vw,42px)] leading-[1.05] font-medium tracking-[-.04em] text-neutral-950">{g.title}</h2>
                <ul className="mt-4 border-t border-ink/15">
                  {g.items.map((item, i) => {
                    const key = `${g.id}-${i}`;
                    return <Row key={key} id={`faq-${key}`} item={item} open={open.has(key)} onToggle={() => toggle(key)} />;
                  })}
                </ul>
                </Reveal>
              </section>
            ))}

            <div className="mt-16 flex flex-wrap items-center justify-between gap-5 border-t border-neutral-300 pt-8 lg:mt-24">
              <p className="text-[16px] leading-[21px]">{faqIntro.more}</p>
              <a href={WA} target="_blank" rel="noopener"
                className="inline-flex min-h-11 items-center gap-3 rounded-full border border-neutral-900 px-5 text-[14px] font-medium text-neutral-950 transition-colors duration-300 ease-smooth hover:bg-neutral-200">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 fill-current"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.03c-.25.69-1.44 1.32-1.98 1.37-.5.05-1.13.07-1.83-.11a16.7 16.7 0 0 1-1.66-.61c-2.92-1.26-4.83-4.2-4.98-4.39-.14-.2-1.190-1.58-1.19-3.02 0-1.43.75-2.14 1.02-2.43.27-.3.59-.37.78-.37h.57c.18 0 .43-.07.67.51.25.59.84 2.03.91 2.18.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.39-.45.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.02.96.3.15.49.22.57.34.07.12.07.71-.18 1.4Z" /></svg>
                {faqIntro.whatsappLabel}
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
