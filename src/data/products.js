// Static product catalogue. Field names follow src/models/Product.js so this file can be
// replaced by a MongoDB query later (see src/lib/products.js, the only reader).
// Prices are NOT stored here: they come from src/config/pricing.js via `layout`.
// `category` is a category slug here; in MongoDB it becomes a Category ObjectId.

import { ADD_ONS, LAYOUTS } from "../config/pricing.js";

const coverImage = (file) => `/images/covers/${file}`;
const hdCover = (file) => `/images/covers/hd/${file}`;
const productPhoto = (file) => `/images/products/hd/${file}`;

export const products = [
  // Seed creation dates; the admin panel will supply these for new products.
  {
    slug: "weekly-planner",
    createdAt: "2026-10-01T00:00:00.000Z",
    name: "Weekly planner",
    type: "planner",
    category: "planners",
    layout: "weekly",
    design: "verdure", // BookPreview cover design used in the gallery
    shortDescription: "A week across two pages, with room for notes.",
    description:
      "A week laid out across two open pages, so you can see Monday through Sunday at a glance and still have space for the notes that never fit in a tiny box. Plan the big things, jot the small ones, and leave a little room for whatever arrives midweek. Each book is made to order: pick a hardcover or softcover, choose your binding and cover design, then add your name in metal foil. It is a calm, practical companion for a year that likes a little structure without feeling stiff.",
    images: [
      { url: productPhoto("spiral-planners-ivory-maroon-foil-name.webp"), alt: "Ivory and maroon spiral planners with a gold foil name" },
      { url: productPhoto("spiral-planners-trio-navy-ivory-maroon.webp"), alt: "Three spiral bound planners in navy, ivory and maroon" },
      { url: productPhoto("spiral-planner-ivory-monogram.webp"), alt: "Ivory spiral planner with a gold foil monogram" },
      { url: productPhoto("spiral-planner-maroon-cream-linen.webp"), alt: "Maroon spiral planner with a foil name on cream linen" },
    ],
    covers: [
      // Real Colour Press cover designs (HD renders of the client PDFs)
      { id: "abs01-sky-canvas", name: "Sky Canvas", image: hdCover("abs01-sky-canvas.webp") },
      { id: "flo01-blue-lotus", name: "Blue Lotus", image: hdCover("flo01-blue-lotus.webp") },
      { id: "vin01-vintage-floral", name: "Vintage Floral", image: hdCover("vin01-vintage-floral.webp") },
      { id: "sle01-sleek-green", name: "Sleek Green", image: hdCover("sle01-sleek-green.webp") },
      { id: "fau02-deer-diary", name: "Deer Diary", image: hdCover("fau02-deer-diary.webp") },
      { id: "dre03-pink-marble", name: "Pink Marble", image: hdCover("dre03-pink-marble.webp") },
      { id: "flo03-midnight-blooms", name: "Midnight Blooms", image: hdCover("flo03-midnight-blooms.webp") },
      { id: "abs02-summer-strokes", name: "Summer Strokes", image: hdCover("abs02-summer-strokes.webp") },
      // Plain solid-colour cover (keeps the colour swatch option)
      { id: "hold", name: "Plain colour", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    isFeatured: true,
    bestseller: true,
    tags: ["planner", "weekly", "personalised"],
  },
  {
    slug: "daily-planner",
    createdAt: "2026-10-02T00:00:00.000Z",
    name: "Daily planner",
    type: "planner",
    category: "planners",
    layout: "daily",
    design: "root",
    shortDescription: "A page for every day of the year.",
    description:
      "A full page for every day of the year, ready for lists, appointments, and the thoughts you want to keep somewhere nicer than a sticky note. There is room to plan the morning, chase the afternoon, and still scribble something worth remembering. Made to order with your choice of hardcover or softcover, binding, and cover, finished with your name in metal foil. Built for people who like their days written out, not squeezed into a grid.",
    images: [
      { url: productPhoto("spiral-planner-navy-cream-linen.webp"), alt: "Navy spiral planner on cream linen" },
      { url: productPhoto("spiral-planners-flatlay-maroon-ivory-navy.webp"), alt: "Maroon, ivory and navy spiral planners laid flat on white linen" },
      { url: productPhoto("spiral-planner-ivory-cream-linen.webp"), alt: "Ivory spiral planner with a gold monogram on cream linen" },
    ],
    covers: [
      // Real Colour Press cover designs (HD renders of the client PDFs)
      { id: "flo01-blue-lotus", name: "Blue Lotus", image: hdCover("flo01-blue-lotus.webp") },
      { id: "abs03-coal-to-ashes", name: "Coal to Ashes", image: hdCover("abs03-coal-to-ashes.webp") },
      { id: "vin02-secret-garden", name: "Secret Garden", image: hdCover("vin02-secret-garden.webp") },
      { id: "sle03-dark-knight", name: "Dark Knight", image: hdCover("sle03-dark-knight.webp") },
      { id: "dre01-powder-mist", name: "Powder Mist", image: hdCover("dre01-powder-mist.webp") },
      { id: "fau03-zebra-tales", name: "Zebra Tales", image: hdCover("fau03-zebra-tales.webp") },
      // Plain solid-colour cover (keeps the colour swatch option)
      { id: "hold", name: "Plain colour", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    bestseller: true,
    isGift: true,
    tags: ["planner", "daily", "personalised"],
  },
  {
    slug: "notebook-planner",
    createdAt: "2026-10-03T00:00:00.000Z",
    name: "Notebook planner",
    type: "planner",
    category: "planners",
    layout: "notebook-planner",
    design: "hold",
    shortDescription: "Plan and write in one undated book.",
    description:
      "An undated notebook planner for the weeks that do not belong to a printed calendar year. The front of the book is laid out for planning, and the pages behind it stay open for notes, lists, and the things you want to keep close. Start on any day you like; there are no dates to skip and nothing that expires in December. Choose a hardcover or softcover, a binding and a cover, then add your name in metal foil. Each one is made to order, so the book you receive is the one you put together.",
    images: [
      { url: productPhoto("hardbound-planner-green-gold-foil.webp"), alt: "Forest green hardbound planner with gold foil lettering" },
      { url: productPhoto("hardbound-planner-green-flatlay.webp"), alt: "Forest green hardbound planner on white linen" },
      { url: productPhoto("hardbound-planners-green-elastic-band.webp"), alt: "Two forest green hardbound books with an elastic band" },
    ],
    covers: [
      // Real Colour Press cover designs (HD renders of the client PDFs)
      { id: "sle01-sleek-green", name: "Sleek Green", image: hdCover("sle01-sleek-green.webp") },
      { id: "fau02-deer-diary", name: "Deer Diary", image: hdCover("fau02-deer-diary.webp") },
      { id: "abs01-sky-canvas", name: "Sky Canvas", image: hdCover("abs01-sky-canvas.webp") },
      { id: "flo02-hello-croton", name: "Hello Croton", image: hdCover("flo02-hello-croton.webp") },
      { id: "dre02-pastel-tiles", name: "Pastel Tiles", image: hdCover("dre02-pastel-tiles.webp") },
      { id: "nomad", name: "Nomad", image: hdCover("nomad.webp") },
      // Plain solid-colour cover (keeps the colour swatch option)
      { id: "hold", name: "Plain colour", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    bestseller: true,
    isGift: true,
    tags: ["planner", "undated", "personalised"],
  },
  {
    slug: "dated-diary-full-day",
    createdAt: "2026-10-04T00:00:00.000Z",
    name: "Dated diary, one day per page",
    type: "planner",
    category: "planners",
    layout: "dated-full",
    design: "aurea",
    shortDescription: "Every date printed, one full page each.",
    description:
      "A dated diary with every day of the year printed for you, one full page each, so nothing has to share space with tomorrow. Use it for appointments, reflections, or the quiet record of how a year actually felt. Made to order with hardcover or softcover, your pick of binding and cover design, and your name pressed in metal foil. Ideal when you want the calendar already filled in and a generous page waiting every morning.",
    images: [
      { url: productPhoto("hardcover-planner-mustard-pattern-foil-name.webp"), alt: "Mustard patterned hardcover planner with a foil name" },
      { url: productPhoto("hardcover-planner-mustard-pattern-styled.webp"), alt: "Mustard patterned hardcover planner styled with yellow fabric" },
      { url: productPhoto("spiral-planner-ivory-monogram.webp"), alt: "Ivory spiral planner with a gold foil monogram" },
    ],
    covers: [
      // Real Colour Press cover designs (HD renders of the client PDFs)
      { id: "vin01-vintage-floral", name: "Vintage Floral", image: hdCover("vin01-vintage-floral.webp") },
      { id: "vin03-golden", name: "Golden", image: hdCover("vin03-golden.webp") },
      { id: "dre03-pink-marble", name: "Pink Marble", image: hdCover("dre03-pink-marble.webp") },
      { id: "flo03-midnight-blooms", name: "Midnight Blooms", image: hdCover("flo03-midnight-blooms.webp") },
      { id: "abs02-summer-strokes", name: "Summer Strokes", image: hdCover("abs02-summer-strokes.webp") },
      { id: "sle02-yellow-fellow", name: "Yellow Fellow", image: hdCover("sle02-yellow-fellow.webp") },
      // Plain solid-colour cover (keeps the colour swatch option)
      { id: "hold", name: "Plain colour", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    isNew: true,
    tags: ["diary", "dated", "personalised"],
  },
  {
    slug: "dated-diary-half-day",
    createdAt: "2026-10-05T00:00:00.000Z",
    name: "Dated diary, half a day per page",
    type: "planner",
    category: "planners",
    layout: "dated-half",
    design: "aurea",
    shortDescription: "Every date printed, two days to a page.",
    description:
      "A slimmer dated diary with two days printed on each page, keeping the year dated without the bulk of a full day layout. Enough room for plans and notes, light enough to carry when you are not settling in at a desk. Made to order: choose hardcover or softcover, binding, and cover, then finish it with your name in metal foil. A neat choice when you want dates ready and a book that still feels easy to live with.",
    images: [
      { url: productPhoto("spiral-planner-maroon-cream-linen.webp"), alt: "Maroon spiral planner with a foil name on cream linen" },
      { url: productPhoto("spiral-planner-ivory-cream-linen.webp"), alt: "Ivory spiral planner with a gold monogram on cream linen" },
      { url: productPhoto("hardcover-planner-mustard-pattern-styled.webp"), alt: "Mustard patterned hardcover planner styled with yellow fabric" },
    ],
    covers: [
      // Real Colour Press cover designs (HD renders of the client PDFs)
      { id: "vin02-secret-garden", name: "Secret Garden", image: hdCover("vin02-secret-garden.webp") },
      { id: "dre01-powder-mist", name: "Powder Mist", image: hdCover("dre01-powder-mist.webp") },
      { id: "fau01-paw-punch", name: "Paw Punch", image: hdCover("fau01-paw-punch.webp") },
      { id: "abs03-coal-to-ashes", name: "Coal to Ashes", image: hdCover("abs03-coal-to-ashes.webp") },
      { id: "small-girl-big-plans", name: "Small Girl Big Plans", image: hdCover("small-girl-big-plans.webp") },
      // Plain solid-colour cover (keeps the colour swatch option)
      { id: "hold", name: "Plain colour", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    isNew: true,
    isGift: true,
    tags: ["diary", "dated", "personalised"],
  },
  {
    slug: "notebook",
    createdAt: "2026-10-06T00:00:00.000Z",
    name: "Notebook",
    type: "notebook",
    category: "notebooks",
    layout: "notebook",
    design: "hold",
    shortDescription: "Ruled, blank or dotted pages.",
    description:
      "A made to order notebook with ruled, blank, or dotted inner pages, ready for whatever you like to put on paper. Pick the page style that suits your pen, then choose a hardcover or softcover, a binding, and a cover design that feels like yours. Your name goes on in metal foil, so the book looks finished before you write a word. Simple, personal stationery for notes, sketches, lists, and the half ideas that deserve a proper home.",
    innerPages: [
      { label: "Ruled", value: "ruled" },
      { label: "Blank", value: "blank" },
      { label: "Dotted", value: "dotted" },
    ],
    covers: [
      // Real Colour Press cover designs (HD renders of the client PDFs)
      { id: "abs01-sky-canvas", name: "Sky Canvas", image: hdCover("abs01-sky-canvas.webp") },
      { id: "abs02-summer-strokes", name: "Summer Strokes", image: hdCover("abs02-summer-strokes.webp") },
      { id: "abs03-coal-to-ashes", name: "Coal to Ashes", image: hdCover("abs03-coal-to-ashes.webp") },
      { id: "fau01-paw-punch", name: "Paw Punch", image: hdCover("fau01-paw-punch.webp") },
      { id: "fau03-zebra-tales", name: "Zebra Tales", image: hdCover("fau03-zebra-tales.webp") },
      { id: "sle03-dark-knight", name: "Dark Knight", image: hdCover("sle03-dark-knight.webp") },
      // Plain solid-colour cover (keeps the colour swatch option)
      { id: "hold", name: "Plain colour", image: coverImage("hold-thumb.webp") },
    ],
    images: [
      { url: productPhoto("hardbound-planners-green-elastic-band.webp"), alt: "Two forest green hardbound books with an elastic band" },
      { url: productPhoto("hardbound-planner-green-flatlay.webp"), alt: "Forest green hardbound planner on white linen" },
      { url: productPhoto("spiral-planner-navy-cream-linen.webp"), alt: "Navy spiral planner on cream linen" },
    ],
    processingDays: 3,
    isActive: true,
    isNew: true,
    isGift: true,
    tags: ["notebook", "personalised"],
  },
  {
    slug: "planner-gift-set",
    createdAt: "2026-10-07T00:00:00.000Z",
    name: "Planner gift set",
    type: "gift-set",
    category: "gift-sets",
    layout: "gift-set",
    layoutLabel: "Weekly planner, pen and gift box",
    // TODO: placeholder price until the client confirms the gift set price
    prices: { hardcover: 4500, softcover: 4500 },
    design: "verdure",
    shortDescription: "A weekly planner and a pen, boxed and ready to give.",
    description:
      "A weekly planner and a matching pen, tucked into a gift box so the hard part of gifting is already done. Choose the cover, the binding and the name in metal foil, and it arrives looking like you planned it weeks ago. The planner keeps a week across two open pages, and the pen means there is no excuse not to start on Monday. Add a greeting card with a note, and all that is left for you is the handing over.",
    included: ["Weekly planner", "Pen", "Gift box"],
    // TODO: replace with a real gift set photo when the client supplies one
    images: [
      {
        url: "/images/categories/gift-sets.webp",
        alt: "Colour Press planner gift set with a weekly planner and pen in a gift box",
      },
    ],
    covers: [
      // Real Colour Press cover designs (HD renders of the client PDFs)
      { id: "flo01-blue-lotus", name: "Blue Lotus", image: hdCover("flo01-blue-lotus.webp") },
      { id: "vin01-vintage-floral", name: "Vintage Floral", image: hdCover("vin01-vintage-floral.webp") },
      { id: "abs01-sky-canvas", name: "Sky Canvas", image: hdCover("abs01-sky-canvas.webp") },
      { id: "dre03-pink-marble", name: "Pink Marble", image: hdCover("dre03-pink-marble.webp") },
      { id: "fau02-deer-diary", name: "Deer Diary", image: hdCover("fau02-deer-diary.webp") },
      { id: "flo03-midnight-blooms", name: "Midnight Blooms", image: hdCover("flo03-midnight-blooms.webp") },
      // Plain solid-colour cover (keeps the colour swatch option)
      { id: "hold", name: "Plain colour", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    isNew: true,
    isGift: true,
    tags: ["gift set", "planner", "pen", "personalised"],
  },
];

const SOLID_COVERS = new Set(["hold", "root"]);
const COLOUR_SWATCHES = [
  { id: "forest", name: "Forest", hex: "#243832" },
  { id: "sand", name: "Sand", hex: "#c4b49a" },
  { id: "oxblood", name: "Oxblood", hex: "#6e2430" },
  { id: "navy", name: "Navy", hex: "#1e2a4a" },
  { id: "ivory", name: "Ivory", hex: "#e7e1d6" },
  { id: "black", name: "Black", hex: "#1a1a1a" },
];
const BINDING_OPTIONS = [
  { id: "hardcover-hardbound", cover: "hardcover", binding: "hardbound", name: "Hardcover hardbound", note: "A firm cover, sewn in" },
  { id: "hardcover-spiral", cover: "hardcover", binding: "spiral", name: "Hardcover spiral bound", note: "A firm cover that opens flat" },
  { id: "softcover-hardbound", cover: "softcover", binding: "hardbound", name: "Softcover hardbound", note: "A light cover, sewn in" },
  { id: "softcover-spiral", cover: "softcover", binding: "spiral", name: "Softcover spiral bound", note: "A light cover that opens flat" },
];
const ADDON_ID = {
  "book-band": "band",
  "book-ribbon": "ribbon",
  "pen-loop": "pen-loop",
  "gift-wrap": "gift-wrap",
  "greeting-card": "card",
  "off-white-pages": "off-white",
  "custom-foiling": "foiling",
};
const PAGE_NOTES = {
  ruled: "Even lines for notes",
  blank: "Open pages",
  dotted: "A light dot grid",
};

for (const product of products) {
  product.sku = product.slug;
  // Only notebooks offer an inner page choice; planner layouts are fixed by the product
  if (product.type !== "notebook") delete product.innerPages;
  // The customise panel reads `prices`; take them from pricing.js unless the product sets its own
  const layout = LAYOUTS.find((l) => l.value === product.layout);
  if (!product.prices && layout) product.prices = { hardcover: layout.hardcover, softcover: layout.softcover };
  product.covers = (product.covers ?? []).map((cover) => ({
    ...cover,
    allowsColour: SOLID_COVERS.has(cover.id),
    note: SOLID_COVERS.has(cover.id) ? "Solid colour" : "Pattern",
  }));
  product.colours = COLOUR_SWATCHES;
  product.bindings = BINDING_OPTIONS;
  const allowed = new Set(product.addonIds || ["book-band", "book-ribbon", "gift-wrap", "off-white-pages", "custom-foiling"]);
  product.addons = ADD_ONS.filter((item) => allowed.has(item.slug)).map((item) => ({
    id: ADDON_ID[item.slug] || item.slug,
    slug: item.slug,
    name: item.name,
    price: item.price,
    message: item.slug === "greeting-card",
  }));
  if (!product.specs) {
    product.specs = [
      { label: "Size", value: "A5" },
      { label: "Pages", value: product.type === "notebook" ? "192" : "240" },
      { label: "Paper", value: "120 gsm" },
    ];
  }
  if (!product.included && product.type === "planner") {
    product.included = ["Dated or undated planner pages", "Foil name on the cover"];
  }
  product.pages = (product.innerPages ?? []).map((page) => ({
    ...page,
    id: page.value,
    name: page.label,
    note: PAGE_NOTES[page.value] ?? "",
  }));
  const coverImage = product.covers?.[0]?.image || product.images?.[0]?.url || "";
  product.preview = {
    coverImage,
    nameArea: { x: 50, y: 78, w: 62, align: "middle" },
    pageStyle: product.type === "notebook" ? "ruled" : "planner",
    clothColour: "#243832",
    ribbonColour: "#B8954A",
    insideImage: "",
  };
}
