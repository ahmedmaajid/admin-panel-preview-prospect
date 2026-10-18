import { products as catalogue } from "@/data/products";
import { LAYOUTS } from "@/config/pricing";

// Single data access layer for products. Today it reads the static catalogue in
// src/data/products.js; to move to MongoDB, change `loadProducts()` only
// (e.g. `await Product.find({ isActive: true }).lean()`), keeping the same shape.

// Category slug -> breadcrumb label and listing page
export const PRODUCT_CATEGORIES = {
  planners: { label: "Planners", href: "/shop/planners" },
  notebooks: { label: "Notebooks", href: "/shop/notebooks" },
  "personalised-stationery": { label: "Personalised Stationery", href: "/shop/personalised-stationery" },
  "gift-sets": { label: "Gift Sets", href: "/shop/gift-sets" },
  "corporate-gifting": { label: "Corporate Gifting", href: "/shop/corporate-gifting" },
};
export const CATEGORY_ALIASES = { customised: "personalised-stationery" };

// Add the Product-model price fields from pricing.js (never hard-coded)
function withPricing(product) {
  const layout = LAYOUTS.find((l) => l.value === product.layout);
  const hardcover = product.prices?.hardcover ?? layout?.hardcover ?? null;
  const softcover = product.prices?.softcover ?? layout?.softcover ?? null;
  const layouts = hardcover != null || softcover != null
    ? [{ label: layout?.label || product.name, value: layout?.value || product.layout || "default", hardcoverPrice: hardcover, softcoverPrice: softcover }]
    : [];
  const prices = [hardcover, softcover].filter((n) => n != null);
  const personal = (product.addons || []).some((addon) => addon.slug === "custom-foiling" || addon.id === "foiling");
  return {
    coverTypes: ["hardcover", "softcover"],
    bindings: ["spiral", "hardbound"],
    spiralColours: ["black", "white"],
    ...product,
    personal,
    categoryIds: [...new Set([product.category, ...(personal ? ["personalised-stationery"] : [])])],
    layouts,
    basePrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
  };
}

function loadProducts() {
  return catalogue.filter((p) => p.isActive !== false).map(withPricing);
}

export async function getAllProducts() {
  return loadProducts();
}

export async function getProductBySlug(slug) {
  return loadProducts().find((p) => p.slug === slug) ?? null;
}

// Price of one product in one cover type
export function coverPrice(product, coverType) {
  const layout = product.layouts?.[0];
  if (!layout) return product.basePrice;
  return coverType === "softcover" ? layout.softcoverPrice : layout.hardcoverPrice;
}

/* ---------- URLs (sync, safe to use in client components) ---------- */

export const productHref = (slug) => `/products/${slug}`;

// First product that uses a pricing.js layout, e.g. "weekly" -> /products/weekly-planner
export function productHrefForLayout(layoutValue) {
  const match = catalogue.find((p) => p.layout === layoutValue && p.isActive !== false);
  return match ? productHref(match.slug) : null;
}

export function getProductSlugs() {
  return catalogue.filter((p) => p.isActive !== false).map((p) => p.slug);
}
