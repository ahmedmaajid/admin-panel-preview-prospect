"use client";

import { useState } from "react";
import { quote, WHATSAPP_DISPLAY, WHATSAPP_URL } from "@/data/corporate";
import s from "@/app/corporate/CorporatePage.module.css";

const EMPTY = {
  name: "",
  company: "",
  contact: "",
  products: [],
  quantity: "",
  neededBy: "",
  message: "",
};

function QuoteField({ id, label, full = false, className = "", children }) {
  return <div className={`${s.field}${full ? ` ${s.full}` : ""}${className ? ` ${className}` : ""}`}>
    {children}
    <label htmlFor={id}>{label}</label>
  </div>;
}

export default function QuoteForm() {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState({ type: "idle", text: "" });
  const sending = status.type === "sending";

  const set = (key) => (event) => {
    const value = event.target.value;
    setValues((current) => ({ ...current, [key]: value }));
    if (status.type !== "idle") setStatus({ type: "idle", text: "" });
  };

  async function onSubmit(event) {
    event.preventDefault();
    setStatus({ type: "sending", text: "" });
    const payload = {
      name: values.name.trim(),
      company: values.company.trim(),
      contact: values.contact.trim(),
      products: values.products,
      quantity: values.quantity,
      date: values.neededBy,
      message: values.message.trim(),
    };

    try {
      const response = await fetch("/api/corporate-enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Something went wrong. Please try again or message us on WhatsApp.");
      setValues({ ...EMPTY, products: [] });
      setStatus({ type: "success", text: "Thank you. We will reply within one working day." });
    } catch (error) {
      setStatus({ type: "error", text: error.message || "Something went wrong. Please try again or message us on WhatsApp." });
    }
  }

  function openWhatsApp() {
    const lines = [
      "Hello Colour Press, I would like a corporate quote.",
      values.name && `Name: ${values.name}`,
      values.company && `Company: ${values.company}`,
      values.products.length > 0 && `Product: ${values.products.join(", ")}`,
      values.quantity && `Quantity: ${values.quantity}`,
      values.neededBy && `Needed by: ${values.neededBy}`,
      values.message && `Message: ${values.message}`,
    ].filter(Boolean);
    window.open(`${WHATSAPP_URL}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
  }

  return <section className={s.quoteSection} id="quote" aria-labelledby="quote-title">
    <div className={s.quoteInner}>
      <div className={s.quoteGrid}>
        <div className={s.quoteAside}>
          <small>WhatsApp</small>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{WHATSAPP_DISPLAY}</a>
        </div>

        <form className={s.quoteForm} onSubmit={onSubmit}>
          <h2 className={s.quoteTitle} id="quote-title">Tell us what you need</h2>
          <p className={s.quoteDescription}>Share a few details and we will reply within one working day with pricing and a proof.</p>

          <div className={s.fieldGrid}>
            <QuoteField id="q-name" label="Name*" full>
              <input id="q-name" name="name" value={values.name} onChange={set("name")} placeholder=" " autoComplete="name" required />
            </QuoteField>

            <QuoteField id="q-company" label="Company*" full>
              <input id="q-company" name="company" value={values.company} onChange={set("company")} placeholder=" " autoComplete="organization" required />
            </QuoteField>

            <QuoteField id="q-contact" label="Phone or email*" full>
              <input id="q-contact" name="contact" value={values.contact} onChange={set("contact")} placeholder=" " autoComplete="email" required />
            </QuoteField>

            <QuoteField id="q-product" label="Product" full className={s.productField}>
              <select
                id="q-product"
                name="product"
                value={values.products[0] || ""}
                onChange={(event) => {
                  const product = event.target.value;
                  setValues((current) => ({ ...current, products: product ? [product] : [] }));
                  if (status.type !== "idle") setStatus({ type: "idle", text: "" });
                }}
              >
                <option value="" disabled hidden></option>
                {quote.products.map((product) => <option key={product} value={product}>{product}</option>)}
              </select>
            </QuoteField>

            <QuoteField id="q-qty" label="Quantity">
              <input id="q-qty" name="quantity" type="number" min="1" inputMode="numeric" value={values.quantity} onChange={set("quantity")} placeholder=" " />
            </QuoteField>

            <QuoteField id="q-date" label="Needed by">
              <input id="q-date" name="neededBy" type="date" value={values.neededBy} onChange={set("neededBy")} />
            </QuoteField>

            <QuoteField id="q-msg" label="Message: dates, colours, logo details" full>
              <textarea id="q-msg" name="message" rows={2} value={values.message} onChange={set("message")} placeholder=" " />
            </QuoteField>
          </div>

          <div className={s.formActions}>
            <button className={s.submitButton} type="submit" disabled={sending}>{sending ? "Sending…" : "Send enquiry"}</button>
            <button className={s.whatsappButton} type="button" onClick={openWhatsApp}>Or ask via WhatsApp</button>
            {status.type === "success" && <p className={s.formMessage} role="status">{status.text}</p>}
            {status.type === "error" && <p className={s.formMessage} role="alert">{status.text}</p>}
          </div>
        </form>
      </div>
    </div>
  </section>;
}
