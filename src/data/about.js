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
  text: [
    "Your style. Your layout. Your kind of planning.",
    "At Colour Press, we bring together a diverse world of designs, flexible layouts and personalisation options to suit your style and the way you work. Our planners and notebooks help you stay organised, boost productivity and turn everyday plans into meaningful progress. Made to order and finished with care, each piece is designed to make planning feel personal.",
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
    images: [{ src: "https://images.pexels.com/photos/7718812/pexels-photo-7718812.jpeg", alt: "A stack of notebooks with different cover textures" }],
    textSide: "right",
  },
  {
    id: "personal",
    title: "Personalised by hand",
    text: `Add a name or initials in ${list(FOIL_COLOURS.map(low))} foil, choose the font and where it sits, and see it in the preview before you order. Each piece is printed and bound by hand.`,
    images: [{ src: "https://images.pexels.com/photos/7699527/pexels-photo-7699527.jpeg", alt: "A person writing in a notebook" }],
    textSide: "left",
  },
  {
    id: "materials",
    title: "Considered materials",
    text: `${COVER_TYPES.map((c) => c.label).join(" or ")}, ${list(BINDINGS.map((b) => low(b.label)))}, with ruled, blank or dotted pages. Premium off-white paper is there when you want it.`,
    images: [
      { src: "https://images.pexels.com/photos/5827826/pexels-photo-5827826.jpeg", alt: "A notebook and beige pen on a wooden workspace" },
      { src: "https://images.pexels.com/photos/8947770/pexels-photo-8947770.jpeg", alt: "An open notebook beside dried botanical leaves" },
    ],
    textSide: "right",
  },
  {
    id: "gifting",
    title: "Built for gifting",
    text: "Gift wrap, greeting cards and gift sets with a matching pen in a box. For teams and clients, we foil your logo and make every piece to match.",
    images: [{ src: "https://images.pexels.com/photos/6833319/pexels-photo-6833319.jpeg", alt: "Hands wrapping a book in kraft paper" }],
    textSide: "left",
  },
];

export const closing = {
  image: { src: "https://images.pexels.com/photos/15422285/pexels-photo-15422285.jpeg", alt: "A kraft spiral notebook and pencils on a wooden desk" },
  tagline: site.name,
  title: "Made around your year",
  text: site.shareDescription,
  cta: { label: "Shop the collection", href: "/shop" },
};
