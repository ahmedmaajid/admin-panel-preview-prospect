export function isPremiumCategory(slug) {
  const value = String(slug || "").toLowerCase();
  return value === "premium-collection" || value === "premium-collection-2027-year-planners";
}
