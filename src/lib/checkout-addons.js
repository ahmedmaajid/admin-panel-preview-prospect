// These extras apply to the whole order. Binding/paper extras stay on each item.
export const ORDER_ADDON_SLUGS = ["gift-wrap"];

export function withGiftWrap(addons, giftWrap, type) {
  if (!["planner", "notebook"].includes(type)) return addons;
  const others = addons.filter(row => row.slug !== "gift-wrap");
  return giftWrap?.isActive ? [...others, giftWrap] : others;
}

export function withoutItemGiftWrap(selected, items) {
  const names = new Set(items.flatMap(item => [
    ...(item.config?.addons || []),
    ...(item.lineAddons || []).map(row => row.name),
  ]));
  return selected.filter(row => row.slug !== "gift-wrap" || !names.has(row.name));
}

export function availableCheckoutAddons(catalogue, selected, items) {
  const taken = new Set(selected.map(row => row.slug));
  const names = new Set(items.flatMap(item => [
    ...(item.config?.addons || []),
    ...(item.lineAddons || []).map(row => row.name),
  ]));
  return catalogue.filter(row => ORDER_ADDON_SLUGS.includes(row.slug) &&
    row.isActive && row.showAtCheckout && !taken.has(row.slug) && !names.has(row.name));
}
