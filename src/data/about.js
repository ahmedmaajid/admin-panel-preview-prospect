// Copy for /about. Facts come from the pricing config, site settings and corporate data.
// Lines marked PLACEHOLDER are neutral brand voice for the client to confirm or replace.
import { BINDINGS, COVER_TYPES, DELIVERY_AFTER_DISPATCH, FOIL_COLOURS, PROCESSING_TIME } from "@/config/pricing";
import { site } from "@/lib/site";

const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} or ${a.at(-1)}`);
const low = (s) => s.toLowerCase();

export const aboutMeta = {
  title: "About",
  description: "Colour Press makes planners, notebooks and personalised stationery to order, finished with your name.",
};

// PLACEHOLDER
export const opening = ["Planners, notebooks and stationery, made to order and finished with your name."];

export const media = {
  image: { src: "/images/home/hero.webp", alt: "A Colour Press planner on a desk" },
  // PLACEHOLDER
  text: [
    "We make planners and notebooks around the way you plan, from the layout inside to the cover you hold every day.",
    "Each one is made once you order it, then personalised and bound with care.",
  ],
};

export const second = [
  "Choose a daily or weekly planner, a dated diary or a notebook, then pick a cover, a binding and the pages that suit your pen.",
  "Or send your own design, and we will make it into a book that is yours alone.",
];

export const slides = [
  {
    id: "made",
    title: "Made to order",
    text: `Nothing waits on a shelf. Every planner and notebook is made once you order it. Personalised pieces take ${PROCESSING_TIME} to make. ${DELIVERY_AFTER_DISPATCH}`,
    images: [{ src: "/images/categories/notebooks.webp", alt: "Notebooks in a row" }],
    textSide: "right",
  },
  {
    id: "personal",
    title: "Personalised by hand",
    text: `Add a name or initials in ${list(FOIL_COLOURS.map(low))} foil, choose the font and where it sits, and see it in the preview before you order. Each piece is printed and bound by hand.`,
    images: [{ src: "/images/personalise/dot-foil.webp", alt: "A name foiled on a cover" }],
    textSide: "left",
  },
  {
    id: "materials",
    title: "Considered materials",
    text: `${COVER_TYPES.map((c) => c.label).join(" or ")}, ${list(BINDINGS.map((b) => low(b.label)))}, with ruled, blank or dotted pages. Premium off-white paper is there when you want it.`,
    images: [
      { src: "/images/personalise/dot-cover.webp", alt: "Cover colours" },
      { src: "/images/categories/personalised.webp", alt: "A personalised cover" },
    ],
    textSide: "right",
  },
  {
    id: "gifting",
    title: "Built for gifting",
    text: "Gift wrap, greeting cards and gift sets with a matching pen in a box. For teams and clients, we foil your logo and make every piece to match.",
    images: [{ src: "/images/categories/gift-sets.webp", alt: "A gift set in a box" }],
    textSide: "left",
  },
];

export const closing = {
  image: { src: "/images/gift/banner.webp", alt: "Wrapped Colour Press gifts" },
  tagline: site.name,
  title: "Made around your year",
  text: site.shareDescription,
  cta: { label: "Shop the collection", href: "/shop" },
};