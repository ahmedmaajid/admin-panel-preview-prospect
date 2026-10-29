export const PLANNER_LAYOUTS = [
  { id: "daily", label: "Daily Planner", image: "/images/layouts/daily.jpeg", detail: "Plan each day" },
  { id: "weekly", label: "Weekly Planner", image: "/images/layouts/weekly.jpeg", detail: "See your week together" },
  { id: "notebook-planner", label: "Notebook Planner", image: "/images/layouts/notebook-planner.jpeg", detail: "Room for plans and notes" },
  { id: "dated-full", label: "Dated Diary — Full Page per Day", shortLabel: "Full-page diary", image: "/images/layouts/dated-full.png", detail: "One page per day" },
  { id: "dated-half", label: "Dated Diary — Half Page per Day", shortLabel: "Half-page diary", image: "/images/layouts/dated-half.png", detail: "Two days per page" },
];

export const plannerLayout = id => PLANNER_LAYOUTS.find(layout => layout.id === id);

export const catalogueSlug = name => String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const matchesCatalogueChoice = (choice, value) => choice.id === value || catalogueSlug(choice.name) === value;

export function plannerProductHref(product, coverId, mode) {
  const query = new URLSearchParams();
  if (coverId) query.set("coverDesign", coverId);
  if (mode) query.set("mode", mode);
  return `/products/${encodeURIComponent(product.slug)}${query.size ? `?${query}` : ""}`;
}
