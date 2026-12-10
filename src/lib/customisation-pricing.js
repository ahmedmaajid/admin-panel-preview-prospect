import { ADD_ONS } from "../config/pricing.js";

// Names and centre letters are included when printed on notebooks and planners.
// The separate custom-foiling add-on is the only lettering charge for these books.
export function textPersonalisationPrice(product, text) {
  if (!String(text || "").trim()) return 0;
  if (["notebook", "planner"].includes(product.type) && !(product.letteringMethods?.length || product.initialsOnly || product.customisation?.letteringMethods?.length || product.customisation?.initialsOnly)) return 0;
  return Number(product.customisation?.personalisationPrice ?? product.personalisationPrice) || 0;
}

export function paperUpgradePrice(paper, addons = []) {
  if (String(paper || "").toLowerCase().replace(/[\s_-]+/g, "") !== "premiumoffwhite") return 0;
  return Number(addons.find(addon => addon.slug === "off-white-pages")?.price ??
    ADD_ONS.find(addon => addon.slug === "off-white-pages")?.price ?? 0);
}
