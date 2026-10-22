// Contact page copy. Facts come from site settings, the pricing config and the FAQ,
// so numbers stay in sync when they change there.
import { site } from "@/lib/site";
import { FULFILMENT, PROCESSING_TIME } from "@/config/pricing";
import { faqGroups } from "@/data/faq";

const wa = (text) => `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;

// Reuse FAQ answers instead of duplicating them
const allFaqs = faqGroups.flatMap((g) => g.items);
const pick = (q) => allFaqs.find((f) => f.q === q);

export const contact = {
  heading: "Contact us",
  intro:
    "We’re happy to help with any questions throughout the week! We aim to respond as promptly as possible, usually within one business day. Messages received over weekends and public holidays may take a little longer, but rest assured, we’ll get back to you as soon as we can.",
  blocks: [
    {
      title: "WhatsApp orders",
      lines: [site.contact.phone, "Orders, questions and express requests"],
      href: wa("Hello Colour Press, I would like to place an order."),
    },
    { title: "Email", lines: [site.contact.email], href: `mailto:${site.contact.email}` },
    {
      title: "Pickup",
      lines: [`${FULFILMENT.pickup.label}, free`, "Address shared on WhatsApp when your order is ready"],
      // TODO: add the pickup address once the client confirms it (site.contact.address is empty)
    },
    {
      title: "Making time",
      lines: [`${PROCESSING_TIME} per order`, "Delivery 2 to 4 working days after dispatch"],
      // TODO: add opening hours once the client confirms them
    },
    { title: "Instagram", lines: ["@colourpress_stationery"], href: site.social.instagram },
  ],
  faqTitle: "Quick questions",
  faqs: [
    pick("How do I place an order?"),
    pick("How long does a personalised order take?"),
    pick("How much is delivery?"),
    pick("Can I collect my order?"),
  ].filter(Boolean),
  faqLink: { label: "See all FAQs", href: "/faq" },
  closing: {
    text: "Start your order",
    label: "Message us on WhatsApp",
    href: wa("Hello Colour Press, I would like to start an order."),
  },
};
