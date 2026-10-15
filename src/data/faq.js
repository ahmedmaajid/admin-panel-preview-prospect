// FAQ copy. Every answer is backed by the pricing config, site settings or corporate data;
// numbers are read from those files so they stay in sync when the client changes them.
import { ADD_ONS, BINDINGS, COVER_TYPES, DELIVERY_AFTER_DISPATCH, DELIVERY_AREAS, FOIL_COLOURS, FROM_PRICE, FULFILMENT, LAYOUTS, PROCESSING_TIME } from "@/config/pricing";
import { site } from "@/lib/site";
import { services, steps, howIntro } from "@/data/corporate";

const lkr = (n) => `LKR ${new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 }).format(n)}`;
const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

const delivery = DELIVERY_AREAS[0];
const express = ADD_ONS.find((a) => a.slug === "express");
const extras = ADD_ONS.filter((a) => a.slug !== "express");
const bulk = services.find((s) => s.id === "bulk");
const proof = steps.find((s) => s.title === "Proof");
const top = Math.max(...LAYOUTS.map((l) => l.hardcover));

export const faqIntro = {
  code: "CP / 03",
  number: "03",
  title: { plain: "Questions,", accent: "answered" },
  text: "How ordering, personalisation and delivery work at Colour Press.",
  more: "Still have a question?",
  whatsappLabel: "Ask via WhatsApp",
  whatsappText: "Hello Colour Press, I have a question.",
};

export const faqGroups = [
  {
    id: "ordering",
    title: "Ordering",
    items: [
      { q: "How do I place an order?", a: "Choose a layout, pick a cover and binding, add your name and put it in your cart. You can check out on the site or send the order to us on WhatsApp." },
      { q: "Can I order more than one product at once?", a: "Yes. Everything you add goes into one cart, so several planners, notebooks or gift sets can go out as a single order." },
      { q: "Which layouts do you make?", a: `${list(LAYOUTS.map((l, i) => { const s = l.label.replace(", ", " with "); return i ? lower(s) : s; }))}.` },
      { q: "Can I use my own cover design?", a: "Yes. Choose a layout, upload a high resolution PDF of your design, then personalise it as usual." },
    ],
  },
  {
    id: "personalisation",
    title: "Personalisation",
    items: [
      { q: "What can I personalise?", a: "Every planner and notebook can carry a name or initials. You choose the font style and where it sits on the cover, and the preview shows how it will read." },
      { q: "Which foil colours are available?", a: `${list(FOIL_COLOURS.map((c, i) => (i ? lower(c) : c)))}.` },
      { q: "Which covers and bindings can I choose?", a: `${COVER_TYPES.map((c, i) => (i ? lower(c.label) : c.label)).join(" or ")}, each ${BINDINGS.map((b) => lower(b.label)).join(" or ")}. The binding does not change the price.` },
      { q: "Which page styles do notebooks come in?", a: "Ruled, blank or dotted." },
      { q: "Which extras can I add?", a: `${list(extras.map((a) => `${lower(a.name)} (${lkr(a.price)})`))}.`.replace(/^./, (c) => c.toUpperCase()) },
      { q: "How long does a personalised order take?", a: `Each book is made to order and takes ${PROCESSING_TIME} to make. ${DELIVERY_AFTER_DISPATCH}` },
    ],
  },
  {
    id: "delivery",
    title: "Delivery and pickup",
    items: [
      { q: "How much is delivery?", a: `Delivery is ${lkr(delivery.fee)} to any address, and you see it before you pay.` },
      { q: "How long does delivery take?", a: `${delivery.time.charAt(0).toUpperCase() + delivery.time.slice(1)} once your order is dispatched.` },
      { q: "Can I collect my order?", a: `Yes. Choose ${FULFILMENT.pickup.label} at checkout. Pickup is free.` },
      ...(express ? [{ q: "Can I get my order sooner?", a: `Express service starts at ${lkr(express.price)} and goes up to ${lkr(express.maxPrice)} depending on how much sooner you need it. We confirm it with you on WhatsApp.` }] : []),
    ],
  },
  {
    id: "payment",
    title: "Payment",
    items: [
      { q: "How much does a planner cost?", a: `Planners and notebooks start from ${lkr(FROM_PRICE)} and go up to ${lkr(top)}, depending on the layout and cover type. Extras are priced separately.` },
      { q: "Is delivery included in the price?", a: "No. Delivery is added at checkout, and your total is shown before you pay." },
    ],
  },
  {
    id: "corporate",
    title: "Corporate and bulk",
    items: [
      { q: "Do you take corporate and bulk orders?", a: "Yes. Request a quote on the corporate page and we will reply within one working day with pricing and a proof." },
      { q: "What is the minimum order?", a: `Bulk pricing starts ${lower(bulk.note)}.` },
      { q: "Will I see a proof first?", a: proof.text },
      { q: "How long does a corporate order take?", a: `${howIntro.text} The exact timeline is confirmed once your order is approved.` },
    ],
  },
];

export const faqContact = { whatsapp: site.contact.whatsapp, email: site.contact.email };

export const faqMeta = [
  { label: "Topics", value: String(faqGroups.length) },
  { label: "Last updated", value: "October 2026" },
];
