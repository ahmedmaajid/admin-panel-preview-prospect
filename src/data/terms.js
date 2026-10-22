// Copy for the /terms page. Numbers are read from the pricing config, site settings and
// corporate data so they stay in sync when the client changes them.
import { DELIVERY_AFTER_DISPATCH, DELIVERY_AREAS, FROM_PRICE, FULFILMENT, LAYOUTS, PROCESSING_TIME } from "@/config/pricing";
import { site } from "@/lib/site";
import { howIntro, services, steps } from "@/data/corporate";

const lkr = (n) => `LKR ${new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 }).format(n)}`;
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

const delivery = DELIVERY_AREAS[0];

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
      ],
    },
    {
      id: "bulk-discounts",
      title: "Bulk Discounts",
      body: [
        "Bulk discounts are available for single orders of over 10 of the same type of item (e.g. 10 daily planners or 10 diaries). Designs and customisation can vary according to your preference.",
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
        "Cancellations: Once payment is completed, website orders cannot ordinarily be cancelled. Exceptions may apply under certain circumstances, where agreed by Colour Press.",
        "Returns and Exchanges: We do not accept returns for change of mind or incorrect product selection. If you receive a damaged, defective or incorrect item, please contact us as soon as possible with your order number and supporting photos. We request that issues be reported within 48 hours of delivery.",
        "Refund Eligibility: Refunds or replacements may be provided for verified defective, damaged or incorrectly supplied items, or where Colour Press cannot fulfil an order. Each request will be reviewed, and an appropriate resolution will be offered in accordance with applicable law.",
        "Refund Processing: Approved refunds will be processed through the original payment method where possible. Processing times may vary depending on the payment provider or bank.",
        "Customised Orders: Customers are responsible for checking and approving personalised details and artwork before production. Up to two rounds of artwork edits are free of charge after the artwork is shared. Additional rounds will be charged at LKR 200 per round.",
        {
          prefix: "For assistance, please contact Colour Press through our official ",
          linkLabel: "WhatsApp",
          href: `https://wa.me/${site.contact.whatsapp}`,
          suffix: " number or the contact details listed on our website.",
        },
        "Nothing in this policy limits any rights customers may have under applicable Sri Lankan law.",
      ],
    },
    {
      id: "contact",
      title: "Contact",
      body: [`For any question about these terms or your order, message us on WhatsApp or call ${phone}, or email ${email}.`],
    },
  ],
};
