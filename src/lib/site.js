// Site-wide settings used by the layout, SEO files and navigation.
// Change values here instead of hunting through components.

export const site = {
  name: "Colour Press Stationery",
  shortName: "Colour Press",
  // Placeholder until the real domain is live
  url: "https://colourpress.lk",
  title:
    "Colour Press Stationery | Personalised planners and journals from Colombo",
  description:
    "Personalised planners, gratitude journals, notebooks and wedding planners, made to order in Colombo. Choose your cover, inner layout and name in foil.",
  shareDescription:
    "Written in your name. Personalised planners and journals from Colombo.",
  locale: "en_LK",
  ogImage: "/og.jpg",
  logo: "/logo.png",
  keywords: [
    "personalised planners Sri Lanka",
    "gratitude journal Sri Lanka",
    "personalised notebooks Colombo",
    "custom diary Sri Lanka",
    "wedding planner book Sri Lanka",
    "foil name notebook",
    "stationery Colombo",
    "personalised gifts Sri Lanka",
    "Colour Press Stationery",
  ],
  social: {
    instagram: "https://www.instagram.com/colourpress_stationery/",
  },
  // TODO: placeholder contact details, replace with the client's real address, phone and email
  contact: {
    address: "[Studio address line 1]\n[Postcode, City]",
    phone: "[+94 00 000 0000]",
    email: "hello@colourpress.lk",
    // TODO: client WhatsApp number in international format, digits only (e.g. 94771234567)
    whatsapp: "",
  },
  collectionYear: 2027,
};

// Main navigation (desktop bar + mobile menu + structured data).
// `menuLabel` is the longer label shown in the mobile menu.
// Links point to planned pages; update them as pages are built.
export const mainNav = [
  { label: "Planners", href: "/shop/planners" },
  { label: "Gratitude journals", href: "/shop?category=gratitude-journals" },
  {
    label: "Notebooks",
    menuLabel: "Notebooks & diaries",
    href: "/shop/notebooks",
  },
  { label: "Wedding planners", href: "/shop?category=wedding-planners" },
  { label: "Personalise", href: "/#personalise" },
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
  { path: "/shop/gifts", priority: 0.8, changeFrequency: "weekly" },
  { path: "/corporate", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" },
];
