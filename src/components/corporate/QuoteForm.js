"use client";

import { useState } from "react";
import { quote, WHATSAPP_URL, WHATSAPP_DISPLAY } from "@/data/corporate";
import { btn, h2, wrap } from "./styles";

const input = "h-10 w-full rounded-[8px] border border-[#E5E5E5] bg-transparent px-3 text-[13px] text-ink outline-none transition-colors focus:border-[#111]";
const label = "mb-1.5 block text-[12px]";

// For now the enquiry opens WhatsApp with a prefilled message.
// Later this will post to the admin panel (enquiries) instead of, or as well as, WhatsApp.
export default function QuoteForm() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");

  const toggle = (p) => setProducts((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));

  const onSubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    if (!d.name?.trim() || !d.contact?.trim()) {
      setError("Please add your name and a phone number or email.");
      return;
    }
    setError("");
    const lines = [
      "Hello Colour Press, I would like a corporate quote.",
      `Name: ${d.name}`,
      d.company && `Company: ${d.company}`,
      `Contact: ${d.contact}`,
      products.length && `Product: ${products.join(", ")}`,
      d.quantity && `Quantity: ${d.quantity}`,
      d.date && `Needed by: ${d.date}`,
      d.message && `Message: ${d.message}`,
    ].filter(Boolean);
    window.open(`${WHATSAPP_URL}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
  };

  return (
    <section id="quote" className="scroll-mt-24 py-16 lg:py-32" aria-labelledby="quote-title">
      <div className={wrap}>
        <div className="grid gap-8 lg:grid-cols-[4fr_7fr] lg:gap-20">
          <div>
            <h2 id="quote-title" className={h2}>{quote.title}</h2>
            <a href={WHATSAPP_URL} className="mt-4 inline-block text-[15px] text-ink">{WHATSAPP_DISPLAY}</a>
          </div>
          <form onSubmit={onSubmit} noValidate className="grid gap-x-4 gap-y-[18px] sm:grid-cols-2">
            <div><label htmlFor="q-name" className={label}>Name</label><input id="q-name" name="name" required autoComplete="name" placeholder="Your name" className={input} /></div>
            <div><label htmlFor="q-company" className={label}>Company</label><input id="q-company" name="company" autoComplete="organization" placeholder="Company" className={input} /></div>
            <div><label htmlFor="q-contact" className={label}>Phone or email</label><input id="q-contact" name="contact" required placeholder="you@company.com" className={input} /></div>
            <div><label htmlFor="q-qty" className={label}>Quantity</label><input id="q-qty" name="quantity" inputMode="numeric" placeholder="e.g. 100" className={input} /></div>
            <fieldset className="sm:col-span-2">
              <legend className={label}>Product</legend>
              <div className="flex flex-wrap gap-2">
                {quote.products.map((p) => {
                  const on = products.includes(p);
                  return (
                    <button key={p} type="button" aria-pressed={on} onClick={() => toggle(p)}
                      className={`inline-flex h-[30px] items-center border px-3 text-[12px] transition-colors ${on ? "border-[#111]" : "border-[#E5E5E5]"}`}>
                      {p}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div><label htmlFor="q-date" className={label}>Needed by</label><input id="q-date" name="date" type="date" className={input} /></div>
            <div className="sm:col-span-2"><label htmlFor="q-msg" className={label}>Message</label><textarea id="q-msg" name="message" placeholder="Dates, colours, logo details" className={`${input} h-24 resize-none py-2.5`} /></div>
            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
              <button type="submit" className={btn}>Send enquiry</button>
              {error && <p role="alert" className="text-[12px]">{error}</p>}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
