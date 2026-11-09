// Colour Press prices, from the client (10 Oct 2026). Whole rupees.
// Change prices HERE only; the seed script, cards and customiser all read from this file.

// Price depends on layout + cover type. Spiral vs hard bound costs the same.
export const LAYOUTS = [
  { value: "notebook", label: "Notebook", hardcover: 2900, softcover: 2600 },
  { value: "dated-full", label: "Dated diary, one day per page", hardcover: 3200, softcover: 2800 },
  { value: "dated-half", label: "Dated diary, half page per day", hardcover: 2500, softcover: 2300 },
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
  { value: "perfectbound", label: "Perfect bound" },
];

export const SPIRAL_COLOURS = [
  { value: "black", label: "Black" },
  { value: "white", label: "White" },
];

export const FOIL_COLOURS = ["Gold", "Rose gold", "Silver"];

export const ADD_ONS = [
  { slug: "custom-foiling", name: "Custom foiling", price: 500 },
  { slug: "book-band", name: "Book band", price: 250 },
  { slug: "book-ribbon", name: "Book ribbon", price: 200 },
  { slug: "gift-wrap", name: "Gift wrap", price: 500 },
  { slug: "off-white-pages", name: "Premium off-white pages", price: 500 },
];

// One fee for every address. Pickup is separate and free.
export const DELIVERY_AREAS = [
  { id: "delivery", label: "Delivery", fee: 500, time: "2 to 4 working days" },
];

// Processing time for made-to-order and personalised items (every product today)
export const PROCESSING_TIME = "7 to 10 working days";
export const DELIVERY_AFTER_DISPATCH = "Delivery is 2 to 4 working days after dispatch.";

export const FULFILMENT = {
  delivery: { label: "Delivery", fee: DELIVERY_AREAS[0].fee },
  pickup: { label: "Pickup — Piliyandala (in person or PickMe Flash)", location: "Piliyandala", fee: 0 },
};

// Price of one layout in one cover type
export function layoutPrice(layoutValue, coverType) {
  const layout = LAYOUTS.find((l) => l.value === layoutValue);
  return layout ? layout[coverType] ?? null : null;
}

// Lowest price, for "From Rs X" on cards
export const FROM_PRICE = Math.min(...LAYOUTS.map((l) => l.softcover));

// Unit price already includes cover, binding, foil and add-ons saved on the line.
// Order-level add-ons are not part of the line.
function fixedAddOnPrice(addOn) {
  const match = ADD_ONS.find((row) => row.slug === addOn?.slug || row.slug === addOn || row.name === addOn?.name);
  return match ? match.price : 0;
}

export function calcLineTotal(item) {
  const addOnSum = (item.lineAddons || []).reduce((sum, addOn) => sum + fixedAddOnPrice(addOn), 0);
  const unit = Number(item.unitPrice ?? item.price) || 0;
  return (unit + addOnSum) * (Number(item.qty) || 1);
}
