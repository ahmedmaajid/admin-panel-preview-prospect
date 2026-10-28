"use client";

import { useEffect, useRef, useState } from "react";
import { quote, WHATSAPP_URL, WHATSAPP_DISPLAY } from "@/data/corporate";
import { wrap } from "./styles";

// Bare field. The row around it draws the lines, so the input stays borderless.
const input =
  "block w-full rounded-none border-0 bg-transparent p-0 pt-1.5 font-montreal text-[15px] leading-6 text-ink outline-none placeholder:text-ink/45";
const label = "text-[12px] font-medium text-ink";

// Fade up 12px in a 60ms stagger once the section is in view (see data-shown on the section).
const reveal = (i, extra = "") => ({
  className: `${extra} translate-y-3 opacity-0 transition-[opacity,translate] duration-[600ms] ease-smooth group-data-[shown=true]:translate-y-0 group-data-[shown=true]:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none`,
  style: { transitionDelay: `${i * 60}ms` },
});

function WhatsAppIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-3.5 fill-current"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.03c-.25.69-1.44 1.32-1.98 1.37-.5.05-1.13.07-1.83-.11a16.7 16.7 0 0 1-1.66-.61c-2.92-1.26-4.83-4.2-4.98-4.39-.14-.2-1.19-1.58-1.19-3.02 0-1.43.75-2.14 1.02-2.43.27-.3.59-.37.78-.37h.57c.18 0 .43-.07.67.51.25.59.84 2.03.91 2.18.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.39-.45.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.02.96.3.15.49.22.57.34.07.12.07.71-.18 1.4Z" />
    </svg>
  );
}

// One numbered row: hairline on top that draws in (left to right) on focus.
function Row({
  i,
  htmlFor,
  title,
  invalid,
  className = "",
  children,
  as: Tag = "div",
}) {
  const r = reveal(
    i,
    `group/f relative border-b border-ink/35 pt-1 pb-3 ${className}`,
  );
  return (
    <Tag className={r.className} style={r.style}>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-px left-0 h-px w-full origin-left bg-ink transition-transform duration-500 ease-smooth group-focus-within/f:scale-x-100 ${
          invalid ? "scale-x-100" : "scale-x-0"
        }`}
      />
      <div className="flex items-baseline justify-between gap-4">
        {htmlFor ? (
          <label htmlFor={htmlFor} className={label}>
            {title}
          </label>
        ) : (
          <legend className={`${label} float-left`}>{title}</legend>
        )}
        {invalid && <span className="text-[12px] text-ink">Required</span>}
      </div>
      {children}
    </Tag>
  );
}

export default function QuoteForm() {
  const sectionRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [sending, setSending] = useState(false);
  const [bad, setBad] = useState({ name: false, contact: false });

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.shown = "true";
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = (p) =>
    setProducts((cur) =>
      cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p],
    );
  const clear = (k) => bad[k] && setBad((b) => ({ ...b, [k]: false }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const next = { name: !d.name?.trim(), contact: !d.contact?.trim() };
    setBad(next);
    if (next.name || next.contact) {
      setError("Please add your name and a phone number or email.");
      return;
    }
    setError("");
    setSuccess(false);
    setSending(true);
    const form = e.currentTarget;
    try {
      const response = await fetch("/api/corporate-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...d, products }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to send your enquiry. Please try again.");
      form.reset();
      setProducts([]);
      setSuccess(true);
    } catch (err) {
      setError(err.message || "Unable to send your enquiry. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="quote"
      className="group scroll-mt-24 bg-[#3b3b3b] font-montreal tracking-normal text-white"
      aria-labelledby="quote-title"
    >
      <div className={`${wrap} py-16 lg:flex lg:min-h-[100svh] lg:items-center lg:py-10`}>
        <div className="grid w-full gap-10 lg:grid-cols-12 lg:items-center lg:gap-x-10">
          <div className="flex flex-col lg:col-span-5">
            <h2
              id="quote-title"
              style={reveal(0).style}
              className={`${reveal(0).className} max-w-[460px] text-[clamp(32px,3.3vw,48px)] leading-[1.05] font-normal tracking-[-.04em] uppercase`}
            >
              {quote.title}
            </h2>
            <p
              style={reveal(1).style}
              className={`${reveal(1).className} mt-5 max-w-[368px] text-[15px] leading-[1.4]`}
            >
              {quote.text}
            </p>
            <div
              style={reveal(2).style}
              className={`${reveal(2).className} mt-8 text-sm lg:mt-12`}
            >
              <p className="opacity-80">WhatsApp</p>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener"
                className="mt-1 inline-block transition-opacity duration-300 ease-smooth hover:opacity-60"
              >
                {WHATSAPP_DISPLAY}
              </a>
            </div>
          </div>

          <form
            onSubmit={onSubmit}
            noValidate
            className="grid gap-x-5 gap-y-3 bg-white p-6 text-ink sm:grid-cols-2 sm:p-8 lg:col-span-7 lg:col-start-6 lg:p-8"
          >
            <Row i={3} htmlFor="q-name" title="Name" invalid={bad.name}>
              <input
                id="q-name"
                name="name"
                required
                autoComplete="name"
                placeholder="Your name"
                aria-invalid={bad.name}
                onChange={() => clear("name")}
                className={input}
              />
            </Row>
            <Row
              i={4}
              htmlFor="q-company"
              title="Company"
            >
              <input
                id="q-company"
                name="company"
                autoComplete="organization"
                placeholder="Company"
                className={input}
              />
            </Row>
            <Row
              i={5}
              htmlFor="q-contact"
              title="Phone or email"
              invalid={bad.contact}
            >
              <input
                id="q-contact"
                name="contact"
                required
                placeholder="you@company.com"
                aria-invalid={bad.contact}
                onChange={() => clear("contact")}
                className={input}
              />
            </Row>
            <Row i={6} htmlFor="q-qty" title="Quantity">
              <input
                id="q-qty"
                name="quantity"
                inputMode="numeric"
                placeholder="e.g. 100"
                className={input}
              />
            </Row>

            <Row
              i={7}
              as="fieldset"
              title="Product"
              className="sm:col-span-2"
            >
              <div className="mt-2 flex flex-wrap gap-1.5 clear-both">
                {quote.products.map((p) => {
                  const on = products.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(p)}
                      className={`inline-flex h-7 items-center border px-3 text-[12px] font-medium transition-colors duration-200 ease-smooth ${
                        on
                          ? "border-ink bg-ink text-bg"
                          : "border-ink/20 text-ink hover:border-ink"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </Row>

            <Row
              i={8}
              htmlFor="q-date"
              title="Needed by"
              className="sm:col-span-2"
            >
              <input
                id="q-date"
                name="date"
                type="date"
                className={`${input} [color-scheme:light]`}
              />
            </Row>
            <Row
              i={9}
              htmlFor="q-msg"
              title="Message"
              className="sm:col-span-2"
            >
              <textarea
                id="q-msg"
                name="message"
                rows={2}
                placeholder="Dates, colours, logo details"
                className={`${input} h-auto resize-none`}
              />
            </Row>

            <div
              style={reveal(10).style}
              className={`${reveal(10).className} flex flex-wrap items-center gap-2 pt-3 sm:col-span-2`}
            >
              <button type="submit" disabled={sending} className="inline-flex min-h-10 flex-[1_1_160px] items-center justify-between gap-6 whitespace-nowrap bg-ink px-4 text-[12px] font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50">
                {sending ? "Sending…" : "Send enquiry"}
                <span aria-hidden="true">↗</span>
              </button>
              <a
                href={`${WHATSAPP_URL}?text=${encodeURIComponent(quote.whatsappText)}`}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-10 flex-[1_1_160px] items-center justify-center gap-1.5 whitespace-nowrap border border-black bg-transparent px-4 text-[12px] font-medium text-black transition-colors duration-200 hover:bg-neutral-100"
              >
                <WhatsAppIcon />
                {quote.whatsappLabel}
              </a>
              {error && (
                <p role="alert" className="w-full pt-2 text-[12px] opacity-70">
                  {error}
                </p>
              )}
              {success && <p role="status" className="w-full pt-2 text-[12px] text-green-700">Thank you. Your enquiry has been sent.</p>}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
