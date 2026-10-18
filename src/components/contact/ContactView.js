"use client";

import { useState } from "react";
import Link from "next/link";
import { Reveal } from "@/components/legal/LegalPage";
import { contact } from "@/data/contact";

const btn = "inline-flex h-[30px] items-center gap-1.5 rounded-full border px-4 font-glacial text-sm font-normal tracking-[-0.015em] transition-colors duration-300";

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 fill-current">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.03c-.25.69-1.44 1.32-1.98 1.37-.5.05-1.13.07-1.83-.11a16.7 16.7 0 0 1-1.66-.61c-2.92-1.26-4.83-4.2-4.98-4.39-.14-.2-1.19-1.58-1.19-3.02 0-1.43.75-2.14 1.02-2.43.27-.3.59-.37.78-.37h.57c.18 0 .43-.07.67.51.25.59.84 2.03.91 2.18.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.39-.45.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.02.96.3.15.49.22.57.34.07.12.07.71-.18 1.4Z" />
    </svg>
  );
}

function Faq({ item, open, onToggle, id }) {
  return (
    <div className="border-t border-neutral-900/15">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={id}
        className="flex w-full items-center justify-between gap-6 py-5 text-left font-montreal text-lg leading-snug font-normal tracking-normal md:text-xl"
      >
        <span>{item.q}</span>
        <span aria-hidden="true" className="relative size-3.5 shrink-0">
          <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current" />
          <span className={`absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current transition-transform duration-300 ${open ? "scale-y-0" : ""}`} />
        </span>
      </button>
      <div id={id} className={`grid transition-[grid-template-rows] duration-500 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <p className="overflow-hidden pr-10 text-sm leading-relaxed text-neutral-900/75">
          <span className="block pb-5">{item.a}</span>
        </p>
      </div>
    </div>
  );
}

export default function ContactView() {
  const [open, setOpen] = useState(0);
  const { heading, intro, blocks, faqTitle, faqs, faqLink, closing } = contact;

  return (
    <main className="px-5 pt-28 pb-24 font-glacial tracking-[-0.015em] text-neutral-900 md:px-10 md:pt-36">
      <h1 className="font-serif text-[18vw] leading-[0.88] font-normal tracking-[-0.025em] italic md:text-[15vw]">{heading}</h1>

      <div className="mt-10 grid gap-10 md:mt-16 md:grid-cols-2 md:gap-8">
        <Reveal>
          <p className="max-w-[320px] text-base leading-relaxed">{intro}</p>
        </Reveal>
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-10">
          {blocks.map((b) => (
            <Reveal key={b.title}>
              <h2 className="font-serif text-[30px] leading-none font-normal tracking-[-0.015em] italic">{b.title}</h2>
              <div className="mt-2 space-y-0.5 text-sm text-neutral-900/75">
                {b.lines.map((line, i) =>
                  b.href && i === 0 ? (
                    <a key={line} href={b.href} target={b.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="block text-neutral-900 underline-offset-4 hover:underline">
                      {line}
                    </a>
                  ) : (
                    <p key={line}>{line}</p>
                  ),
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <section className="mt-20 md:mt-28 md:w-1/2">
        <Reveal>
          <h2 className="mb-6 font-serif text-[34px] leading-none font-normal tracking-[-0.015em] italic md:text-[44px]">{faqTitle}</h2>
          <div className="border-b border-neutral-900/15">
            {faqs.map((f, i) => (
              <Faq key={f.q} id={`contact-faq-${i}`} item={f} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
            ))}
          </div>
          <Link href={faqLink.href} className={`${btn} mt-8 border-neutral-900 hover:bg-ink/5`}>
            {faqLink.label}
          </Link>
        </Reveal>
      </section>

      <Reveal className="mt-28 flex flex-col items-center gap-6 text-center md:mt-40">
        <p className="font-montreal text-[12vw] leading-none font-normal tracking-[-0.035em] md:text-[7vw]">{closing.text}</p>
        <a href={closing.href} target="_blank" rel="noopener noreferrer" className={`${btn} border-[#128C7E] text-[#128C7E] hover:bg-[#128C7E]/10`}>
          <WhatsAppIcon />
          {closing.label}
        </a>
      </Reveal>
    </main>
  );
}
