// Static product catalogue. Field names follow src/models/Product.js so this file can be
// replaced by a MongoDB query later (see src/lib/products.js, the only reader).
// Prices are NOT stored here: they come from src/config/pricing.js via `layout`.
// `category` is a category slug here; in MongoDB it becomes a Category ObjectId.

const coverImage = (file) => `/images/covers/${file}`;

export const products = [
  {
    slug: "weekly-planner",
    name: "Weekly planner",
    type: "planner",
    category: "planners",
    layout: "weekly",
    design: "verdure", // BookPreview cover design used in the gallery
    shortDescription: "A week across two pages, with room for notes.",
    description:
      "A week across two pages, with room for notes. Made to order and finished with your name pressed in metal foil on the cover.",
    // TODO: replace with real product photos when the client supplies them
    images: [{ url: coverImage("verdure-thumb.webp"), alt: "Verdure weekly planner cover in deep green with a leaf pattern" }],
    covers: [
      { id: "verdure", name: "Verdure", image: coverImage("verdure-thumb.webp") },
      // TODO: swap these placeholder covers for the client's real 2027 cover photos
      { id: "hold", name: "Hold", image: coverImage("hold-thumb.webp") },
      { id: "root", name: "Root", image: coverImage("root-thumb.webp") },
      { id: "aurea", name: "Aurea", image: coverImage("aurea-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    isFeatured: true,
    bestseller: true,
    tags: ["planner", "weekly", "personalised"],
  },
  {
    slug: "daily-planner",
    name: "Daily planner",
    type: "planner",
    category: "planners",
    layout: "daily",
    design: "root",
    shortDescription: "A page for every day of the year.",
    description:
      "A full page for every day, to plan, list and note as you go. Made to order with your name in metal foil on the cover.",
    // TODO: placeholder image (this cover is styled as a journal); swap for a daily planner photo
    images: [{ url: coverImage("root-thumb.webp"), alt: "Root daily planner cover in warm brown" }],
    covers: [
      { id: "root", name: "Root", image: coverImage("root-thumb.webp") },
      // TODO: swap these placeholder covers for the client's real 2027 cover photos
      { id: "verdure", name: "Verdure", image: coverImage("verdure-thumb.webp") },
      { id: "hold", name: "Hold", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    bestseller: true,
    isGift: true,
    tags: ["planner", "daily", "personalised"],
  },
  {
    slug: "notebook-planner",
    name: "Notebook planner",
    type: "planner",
    category: "planners",
    layout: "notebook-planner",
    design: "hold",
    shortDescription: "Plan and write in one undated book.",
    description:
      "Undated planner pages with notebook pages behind them, so you can start any time of year. Made to order with your name in metal foil.",
    // TODO: placeholder image; swap for a notebook planner photo
    images: [{ url: coverImage("hold-thumb.webp"), alt: "Hold notebook planner cover in cream with a botanical print" }],
    covers: [
      { id: "hold", name: "Hold", image: coverImage("hold-thumb.webp") },
      // TODO: swap these placeholder covers for the client's real 2027 cover photos
      { id: "verdure", name: "Verdure", image: coverImage("verdure-thumb.webp") },
      { id: "aurea", name: "Aurea", image: coverImage("aurea-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    bestseller: true,
    isGift: true,
    tags: ["planner", "undated", "personalised"],
  },
  {
    slug: "dated-diary-full-day",
    name: "Dated diary, one day per page",
    type: "planner",
    category: "planners",
    layout: "dated-full",
    design: "aurea",
    shortDescription: "Every date printed, one full page each.",
    description:
      "A dated diary with one full page for every day of the year. Made to order with your name in metal foil on the cover.",
    // TODO: placeholder image (this cover reads 'Gratitude journal'); swap for a dated diary photo
    images: [{ url: coverImage("aurea-thumb.webp"), alt: "Aurea dated diary cover in white with a gold crescent design" }],
    covers: [
      { id: "aurea", name: "Aurea", image: coverImage("aurea-thumb.webp") },
      // TODO: swap these placeholder covers for the client's real 2027 cover photos
      { id: "verdure", name: "Verdure", image: coverImage("verdure-thumb.webp") },
      { id: "hold", name: "Hold", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    isNew: true,
    tags: ["diary", "dated", "personalised"],
  },
  {
    slug: "dated-diary-half-day",
    name: "Dated diary, half a day per page",
    type: "planner",
    category: "planners",
    layout: "dated-half",
    design: "aurea",
    shortDescription: "Every date printed, two days to a page.",
    description:
      "A slimmer dated diary with two days to each page. Made to order with your name in metal foil on the cover.",
    // TODO: placeholder image (this cover reads 'Gratitude journal'); swap for a dated diary photo
    images: [{ url: coverImage("aurea-thumb.webp"), alt: "Aurea dated diary cover in white with a gold crescent design" }],
    covers: [
      { id: "aurea", name: "Aurea", image: coverImage("aurea-thumb.webp") },
      // TODO: swap these placeholder covers for the client's real 2027 cover photos
      { id: "root", name: "Root", image: coverImage("root-thumb.webp") },
      { id: "hold", name: "Hold", image: coverImage("hold-thumb.webp") },
    ],
    processingDays: 3,
    isActive: true,
    isNew: true,
    isGift: true,
    tags: ["diary", "dated", "personalised"],
  },
  {
    slug: "notebook",
    name: "Notebook",
    type: "notebook",
    category: "notebooks",
    layout: "notebook",
    design: "hold",
    shortDescription: "Ruled, blank or dotted pages.",
    description:
      "A made to order notebook with your choice of inner pages, finished with your name in metal foil on the cover.",
    innerPages: [
      { label: "Ruled", value: "ruled" },
      { label: "Blank", value: "blank" },
      { label: "Dotted", value: "dotted" },
    ],
    images: [{ url: "/images/categories/notebooks.webp", alt: "Two linen notebooks in sage green and sand" }],
    processingDays: 3,
    isActive: true,
    isNew: true,
    isGift: true,
    tags: ["notebook", "personalised"],
  },
];
