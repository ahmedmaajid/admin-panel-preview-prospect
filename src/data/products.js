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
      "A week laid out across two open pages, so you can see Monday through Sunday at a glance and still have space for the notes that never fit in a tiny box. Plan the big things, jot the small ones, and leave a little room for whatever arrives midweek. Each book is made to order: pick a hardcover or softcover, choose your binding and cover design, then add your name in metal foil. It is a calm, practical companion for a year that likes a little structure without feeling stiff.",
    // TODO: replace with real product photos when the client supplies them
    images: [
      {
        url: coverImage("verdure-thumb.webp"),
        alt: "Verdure weekly planner cover in deep green with a leaf pattern",
      },
    ],
    covers: [
      {
        id: "verdure",
        name: "Verdure",
        image: coverImage("verdure-thumb.webp"),
      },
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
      "A full page for every day of the year, ready for lists, appointments, and the thoughts you want to keep somewhere nicer than a sticky note. There is room to plan the morning, chase the afternoon, and still scribble something worth remembering. Made to order with your choice of hardcover or softcover, binding, and cover, finished with your name in metal foil. Built for people who like their days written out, not squeezed into a grid.",
    // TODO: placeholder image (this cover is styled as a journal); swap for a daily planner photo
    images: [
      {
        url: coverImage("root-thumb.webp"),
        alt: "Root daily planner cover in warm brown",
      },
    ],
    covers: [
      { id: "root", name: "Root", image: coverImage("root-thumb.webp") },
      // TODO: swap these placeholder covers for the client's real 2027 cover photos
      {
        id: "verdure",
        name: "Verdure",
        image: coverImage("verdure-thumb.webp"),
      },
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
      "An undated notebook planner for the weeks that do not belong to a printed calendar year. The front of the book is laid out for planning, and the pages behind it stay open for notes, lists, and the things you want to keep close. Start on any day you like; there are no dates to skip and nothing that expires in December. Choose a hardcover or softcover, a binding and a cover, then add your name in metal foil. Each one is made to order, so the book you receive is the one you put together.",
    // TODO: placeholder image; swap for a notebook planner photo
    images: [
      {
        url: coverImage("hold-thumb.webp"),
        alt: "Hold notebook planner cover in cream with a botanical print",
      },
    ],
    covers: [
      { id: "hold", name: "Hold", image: coverImage("hold-thumb.webp") },
      // TODO: swap these placeholder covers for the client's real 2027 cover photos
      {
        id: "verdure",
        name: "Verdure",
        image: coverImage("verdure-thumb.webp"),
      },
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
      "A dated diary with every day of the year printed for you, one full page each, so nothing has to share space with tomorrow. Use it for appointments, reflections, or the quiet record of how a year actually felt. Made to order with hardcover or softcover, your pick of binding and cover design, and your name pressed in metal foil. Ideal when you want the calendar already filled in and a generous page waiting every morning.",
    // TODO: placeholder image (this cover reads 'Gratitude journal'); swap for a dated diary photo
    images: [
      {
        url: coverImage("aurea-thumb.webp"),
        alt: "Aurea dated diary cover in white with a gold crescent design",
      },
    ],
    covers: [
      { id: "aurea", name: "Aurea", image: coverImage("aurea-thumb.webp") },
      // TODO: swap these placeholder covers for the client's real 2027 cover photos
      {
        id: "verdure",
        name: "Verdure",
        image: coverImage("verdure-thumb.webp"),
      },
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
      "A slimmer dated diary with two days printed on each page, keeping the year dated without the bulk of a full day layout. Enough room for plans and notes, light enough to carry when you are not settling in at a desk. Made to order: choose hardcover or softcover, binding, and cover, then finish it with your name in metal foil. A neat choice when you want dates ready and a book that still feels easy to live with.",
    // TODO: placeholder image (this cover reads 'Gratitude journal'); swap for a dated diary photo
    images: [
      {
        url: coverImage("aurea-thumb.webp"),
        alt: "Aurea dated diary cover in white with a gold crescent design",
      },
    ],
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
      "A made to order notebook with ruled, blank, or dotted inner pages, ready for whatever you like to put on paper. Pick the page style that suits your pen, then choose a hardcover or softcover, a binding, and a cover design that feels like yours. Your name goes on in metal foil, so the book looks finished before you write a word. Simple, personal stationery for notes, sketches, lists, and the half ideas that deserve a proper home.",
    innerPages: [
      { label: "Ruled", value: "ruled" },
      { label: "Blank", value: "blank" },
      { label: "Dotted", value: "dotted" },
    ],
    images: [
      {
        url: "/images/categories/notebooks.webp",
        alt: "Two linen notebooks in sage green and sand",
      },
    ],
    processingDays: 3,
    isActive: true,
    isNew: true,
    isGift: true,
    tags: ["notebook", "personalised"],
  },
];
