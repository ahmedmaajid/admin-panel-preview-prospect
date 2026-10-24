"use client";

import { useEffect, useRef } from "react";

// Editorial legal page layout, shared by Terms and (later) Privacy.
// data: { code, number, title, meta: [{ label, value }], intro, sections: [{ id, title, body: [] }] }
export function Reveal({ children, className = "", ...rest }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) return;
    el.dataset.reveal = "hidden";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.reveal = "shown";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-700 ease-out data-[reveal=hidden]:translate-y-3 data-[reveal=hidden]:opacity-0 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

// title: a string, or { plain, accent } with a restrained Montreal accent.
// Rule, label, big heading and the faint decorative number. Place inside a `relative` container.
export function LegalHeader({ code, number, title, numberClassName = "right-6 top-10 md:right-10 md:top-16", headingClassName = "text-[36px] leading-[40px] md:text-[56px] md:leading-[60px]", children }) {
  return (
    <>
      {number && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute ${numberClassName} select-none text-[72px] leading-none font-normal text-ink/5 md:text-[120px]`}
        >
          {number}
        </span>
      )}

      <header className="relative">
        <div className="h-px w-[120px] bg-ink/20" />
        {code && <p className="mt-4 text-[12px] font-medium text-ink">{code}</p>}
        <h1 className={`mt-6 ${headingClassName} font-serif font-normal tracking-[-0.02em] text-ink italic`}>
          {typeof title === "string" ? (
            title
          ) : (
            <>
              {title.plain}{" "}
              <span className="font-montreal text-[1.02em] font-normal">{title.accent}</span>
            </>
          )}
        </h1>
        {children}
      </header>
    </>
  );
}

// Small meta list: 11px label over a 14px value.
export function LegalMeta({ items = [], className = "" }) {
  return (
    <dl className={className}>
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-[11px] font-normal text-ink/60">{item.label}</dt>
          <dd className="mt-1 text-[14px] font-normal text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function LegalPage({ data, hideHeader = false }) {
  const { code, number, title, meta = [], intro, sections = [] } = data;

  return (
    <article className="relative bg-bg font-sans text-ink">
      <div className="relative mx-auto max-w-[1440px] px-6 pb-24 pt-16 md:px-10 md:pb-32 md:pt-24">
        {!hideHeader && <LegalHeader code={code} number={number} title={title} />}

        <div className={`${hideHeader ? "mt-0" : "mt-12 md:mt-20"} grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-6`}>
          <aside className="md:col-span-3">
            <LegalMeta items={meta} className={`flex flex-wrap gap-x-10 gap-y-5 md:sticky md:top-28 md:flex-col ${hideHeader ? "[&_dt]:font-montreal [&_dt]:text-[14px] [&_dd]:font-montreal [&_dd]:text-[14px]" : ""}`} />
          </aside>

          <div className="md:col-span-6 md:col-start-5">
            {intro && <p className="max-w-[560px] text-[17px] leading-[26px] font-normal text-ink">{intro}</p>}
            <div className="mt-10 flex flex-col gap-10">
              {sections.map((section) => (
                <Reveal key={section.id}>
                  <section id={section.id} aria-labelledby={`${section.id}-title`} className="max-w-[560px] scroll-mt-28">
                    <h2 id={`${section.id}-title`} className="text-[22px] leading-[28px] font-normal text-ink">
                      {section.title}
                    </h2>
                    {section.body.map((para, i) => (
                      <p key={i} className="mt-3 text-[15px] leading-[22px] font-normal text-ink/80">
                        {typeof para === "string" ? (
                          para
                        ) : (
                          <>
                            {para.prefix}
                            <a
                              href={para.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-ink underline underline-offset-4"
                            >
                              {para.linkLabel}
                            </a>
                            {para.suffix}
                          </>
                        )}
                      </p>
                    ))}
                  </section>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
