// Colour Press prices, from the client (10 Oct 2026). Whole rupees.
// Change prices HERE only; the seed script, cards and customiser all read from this file.

// Price depends on layout + cover type. Spiral vs hard bound costs the same.
export const LAYOUTS = [
  { value: "notebook", label: "Notebook", hardcover: 2900, softcover: 2600 },
  { value: "dated-full", label: "Dated diary, one day per page", hardcover: 3200, softcover: 2800 },
  { value: "dated-half", label: "Dated diary, half day per page", hardcover: 2500, softcover: 2300 },
  { value: "notebook-planner", label: "Notebook planner", hardcover: 3000, softcover: 2700 },
  { value: "daily", label: "Daily planner", hardcover: 3100, softcover: 2700 },
  { value: "weekly", label: "Weekly planner", hardcover: 2900, softcover: 2600 },
];

export const COVER_TYPES = [
  { value: "hardcover", label: "Hardcover" },
  { value: "softcover", label: "Softcover" },
];

export const BINDINGS = [
  { value: "spiral", label: "Spiral bound" },
  { value: "hardbound", label: "Hard bound" },
];

export const FOIL_COLOURS = ["Gold", "Rose gold", "Silver"];

export const ADD_ONS = [
  { slug: "custom-foiling", name: "Custom foiling (gold, rose gold or silver)", price: 500 },
  { slug: "book-band", name: "Book band", price: 250 },
  { slug: "book-ribbon", name: "Book ribbon", price: 200 },
  { slug: "gift-wrap", name: "Gift wrap", price: 500 },
  { slug: "off-white-pages", name: "Premium off-white pages", price: 500 },
  // 500 for 2 days faster, +100 per extra day, max 1000. Confirmed on WhatsApp for now.
  { slug: "express", name: "Express service", price: 500, maxPrice: 1000, confirmOnWhatsApp: true },
];

export const FULFILMENT = {
  delivery: { label: "Delivery (all areas)", fee: 500 },
  pickup: { label: "Pickup (in person or PickMe Flash)", fee: 0 },
};

// Price of one layout in one cover type
export function layoutPrice(layoutValue, coverType) {
  const layout = LAYOUTS.find((l) => l.value === layoutValue);
  return layout ? layout[coverType] ?? null : null;
}

// Lowest price, for "From Rs X" on cards
export const FROM_PRICE = Math.min(...LAYOUTS.map((l) => l.softcover));
