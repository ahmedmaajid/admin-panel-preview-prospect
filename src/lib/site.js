// Site-wide settings used by the layout, SEO files and navigation.
// Change values here instead of hunting through components.

export const site = {
  name: "Colour Press Stationery",
  shortName: "Colour Press",
  // Production domain used by metadata, canonical URLs and sitemaps
  url: "https://colourpress.lk",
  title:
    "Colour Press Stationery | 2027 Year Planners, made around your year",
  description:
    "Choose a 2027 planner layout, pick a cover and add your name. Or send your own design. Notebooks, personalised stationery and gift sets, made to order.",
  shareDescription:
    "2027 Year Planners, made around your year. Choose your layout, cover and name.",
  locale: "en_LK",
  ogImage: "/images/logo/logo-colour.png",
  logo: "/images/logo/logo-dark.png",
  keywords: [
    "personalised planners Sri Lanka",
    "personalised notebooks Sri Lanka",
    "custom diary Sri Lanka",
    "foil name notebook",
    "stationery Sri Lanka",
    "personalised gifts Sri Lanka",
    "Colour Press Stationery",
  ],
  social: {
    instagram: "https://www.instagram.com/colourpress_stationery/",
  },
  contact: {
    address: "",
    phone: "+94 77 877 3907",
    email: "shop.colourpress@gmail.com",
    whatsapp: "94778773907",
  },
  collectionYear: 2027,
};

// Main navigation (desktop bar + mobile menu + structured data).
// `navLabel` is the short label shown in the desktop bar.
// Links point to planned pages; update them as pages are built.
export const mainNav = [
  { label: "2027 Year Planners", navLabel: "Planners", href: "/shop/planners" },
  { label: "Notebooks", navLabel: "Notebooks", href: "/shop/notebooks" },
  { label: "Personalised Stationery", navLabel: "Personalised", href: "/shop/personalised-stationery" },
  { label: "Gift Sets", navLabel: "Gift sets", href: "/shop/gift-sets" },
  { label: "Corporate Gifting", navLabel: "Corporate", href: "/corporate" },
];

// Extra link shown on the right of the navbar and at the end of the mobile menu
export const howToOrder = { label: "How to order", href: "/faq" };

// Quick links inside the hero photo (desktop and tablet)
export const heroLinks = [
  { label: "Shop", href: "/shop" },
  { label: "Personalise", href: "/#personalise" },
  howToOrder,
];

// Planned pages, used by sitemap.js
export const sitemapPages = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/shop", priority: 0.9, changeFrequency: "daily" },
  { path: "/shop/planners", priority: 0.8, changeFrequency: "weekly" },
  { path: "/shop/notebooks", priority: 0.8, changeFrequency: "weekly" },
  { path: "/shop/personalised-stationery", priority: 0.8, changeFrequency: "weekly" },
  { path: "/shop/gift-sets", priority: 0.8, changeFrequency: "weekly" },
  { path: "/shop/corporate-gifting", priority: 0.8, changeFrequency: "weekly" },
  { path: "/corporate", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
];
