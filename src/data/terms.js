// Copy for the /terms page. Numbers are read from the pricing config, site settings and
// corporate data so they stay in sync when the client changes them.
import { ADD_ONS, DELIVERY_AFTER_DISPATCH, DELIVERY_AREAS, FROM_PRICE, FULFILMENT, LAYOUTS, PROCESSING_TIME } from "@/config/pricing";
import { site } from "@/lib/site";
import { howIntro, services, steps } from "@/data/corporate";

const lkr = (n) => `LKR ${new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 }).format(n)}`;
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

const delivery = DELIVERY_AREAS[0];
const express = ADD_ONS.find((a) => a.slug === "express");
const bulk = services.find((s) => s.id === "bulk");
const proof = steps.find((s) => s.title === "Proof");
const top = Math.max(...LAYOUTS.map((l) => l.hardcover));
const { phone, email } = site.contact;

export const termsPage = {
  code: "CP / 02",
  number: "02",
  title: "Terms and conditions",
  meta: [
    { label: "Status", value: "Active" },
    { label: "Version", value: "1" },
    { label: "Last updated", value: "October 2026" },
  ],
  intro: `These terms explain how ordering, personalisation, pricing and delivery work when you buy from ${site.name}. Please read them before you place an order.`,
  sections: [
    {
      id: "about",
      title: "About these terms",
      body: [
        `These terms apply to every order placed with ${site.shortName}, on this site or on WhatsApp. By placing an order you agree to them.`,
        "We may update these terms from time to time. The version and date at the top of this page show when they last changed.",
      ],
    },
    {
      id: "orders",
      title: "Orders and confirmation",
      body: [
        "Every product is made to order for you. You can check out on the site or send your order to us on WhatsApp.",
        "We confirm each order with you on WhatsApp before we start making it.",
      ],
    },
    {
      id: "personalisation",
      title: "Personalisation and proofs",
      body: [
        "Names, initials and other text are printed exactly as you enter them. Please check spelling, spacing and capitals carefully before you place your order, as personalised items are made to your details.",
        "If you upload your own cover design, please send a high resolution PDF.",
      ],
    },
    {
      id: "pricing",
      title: "Pricing",
      body: [
        `Prices are in Sri Lankan rupees. Planners and notebooks start from ${lkr(FROM_PRICE)} and go up to ${lkr(top)}, depending on the layout and cover type. Extras are priced separately.`,
        "Delivery is not included in the product price. It is added at checkout, and your total is shown before you pay.",
        "Our full payment terms will be published here soon. For any question about paying for an order, contact us on WhatsApp.",
      ],
    },
    {
      id: "delivery",
      title: "Delivery and pickup",
      body: [
        `Delivery is ${lkr(delivery.fee)} to any address and takes ${delivery.time} once your order is dispatched.`,
        `You can also choose ${FULFILMENT.pickup.label} at checkout. Pickup is free.`,
      ],
    },
    {
      id: "production",
      title: "Production times",
      body: [
        `Each item is made to order and takes ${PROCESSING_TIME} to make. ${DELIVERY_AFTER_DISPATCH}`,
        ...(express
          ? [`If you need your order sooner, express service starts at ${lkr(express.price)} and goes up to ${lkr(express.maxPrice)} depending on how much sooner you need it. We confirm express orders with you on WhatsApp.`]
          : []),
      ],
    },
    {
      id: "corporate",
      title: "Corporate orders",
      body: [
        `Bulk pricing for corporate orders starts ${lower(bulk.note)}. Request a quote and we will reply with pricing and a proof.`,
        `${proof.text} Production starts once you approve the proof. ${howIntro.text} The exact timeline is confirmed once your order is approved.`,
      ],
    },
    {
      id: "refunds",
      title: "Cancellations, returns and refunds",
      body: [
        "Our full cancellation, returns and refund policy will be published here soon. For any issue with an order, contact us on WhatsApp.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      body: [`For any question about these terms or your order, message us on WhatsApp or call ${phone}, or email ${email}.`],
    },
  ],
};
