import { site } from "./site.js";

export const SHOP_PAGE_SIZE = 20;
const FACETS = ["layout", "cover", "binding", "pages", "colour", "price"];
const SORTS = ["bestsellers", "new", "price-asc", "price-desc"];
export const SHOP_CATEGORY_ALIASES = {
  customised: "personalised-stationery",
  "2027-year-planners": "planners",
};

export function normaliseShopParams(params = {}) {
  return Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(Array.isArray(value) ? value[0] ?? "" : value ?? "")]));
}

export function shopRequest(category, params = {}) {
  const input = normaliseShopParams(params);
  const rawPage = input.page || "1";
  const page = Number(rawPage);
  const validPage = /^\d+$/.test(rawPage) && Number.isSafeInteger(page) && page > 0 && page <= 10000;
  const filters = {};
  for (const key of FACETS) {
    const value = [...new Set((input[key] || "").split(",").map((part) => part.trim()).filter(Boolean))].sort().slice(0, 20).join(",");
    if (value) filters[key] = value;
  }
  const selected = [...new Set((category || input.category || "").split(",").map((part) => {
    const slug = part.trim();
    return SHOP_CATEGORY_ALIASES[slug] || slug;
  }).filter(Boolean))].sort().slice(0, 20);
  if (selected.length) filters.category = selected.join(",");
  const query = (input.q || "").trim().slice(0, 80);
  if (query) filters.q = query;
  if (input.personal === "1") filters.personal = "1";
  if (SORTS.includes(input.sort) && input.sort !== "bestsellers") filters.sort = input.sort;
  if (validPage && page > 1) filters.page = String(page);
  return { input, filters, selected, page, validPage };
}

// Keep pagination in the canonical URL. Presentation and tracking parameters
// do not change the collection; filters/search/sort remain crawlable but noindex.
export function shopUrl(category, filters = {}) {
  const query = new URLSearchParams(filters);
  if (category) query.delete("category");
  query.delete("view");
  query.sort();
  const path = category ? `/shop/${encodeURIComponent(category)}` : "/shop";
  return query.size ? `${path}?${query}` : path;
}

const descriptions = {
  planners: `Shop ${site.collectionYear} year planners from Colour Press in Sri Lanka. Explore dated layouts, covers and personalisation options to find a planner for your year.`,
  notebooks: "Shop Colour Press notebooks in Sri Lanka. Explore page styles, covers and personalisation options for work, study and everyday writing.",
  "personalised-stationery": "Explore personalised stationery from Colour Press in Sri Lanka, including notebooks and planners with custom names, initials or cover designs.",
  "gift-sets": "Explore stationery gift sets from Colour Press in Sri Lanka. Browse planner and notebook sets and discover the available personalisation options.",
  "corporate-gifting": "Explore corporate stationery from Colour Press in Sri Lanka. Discover branded planners and notebooks, and enquire about custom orders for your team or clients.",
};

export function shopSeo(category, request, data) {
  const label = category?.label || "Shop all";
  const baseTitle = category?.id === "planners"
    ? `${site.collectionYear} Year Planners in Sri Lanka`
    : category ? `${category.label}${/sri lanka/i.test(category.label) ? "" : " in Sri Lanka"}` : "Shop Planners & Personalised Stationery in Sri Lanka";
  const title = `${baseTitle}${request.page > 1 ? ` – Page ${request.page}` : ""} | ${site.shortName}`;
  const description = category
    ? descriptions[category.id] || category.description?.trim() || `Explore ${label.toLowerCase()} from Colour Press in Sri Lanka. Browse the collection and available options.`
    : "Shop planners, notebooks, personalised stationery and gift sets from Colour Press in Sri Lanka. Explore layouts, covers and customisation options.";
  const url = shopUrl(category?.id, request.filters);
  const filtered = [...FACETS, "q", "personal", "sort"].some((key) => Boolean(request.filters[key])) || (!category && request.selected.length > 0);
  const index = !filtered && data.pagination.total > 0;
  return {
    title: { absolute: title }, description,
    alternates: { canonical: url },
    robots: { index, follow: true, googleBot: { index, follow: true, "max-image-preview": "large" } },
    openGraph: { type: "website", title, description, url, siteName: site.name, locale: site.locale, images: [{ url: site.ogImage, width: 500, height: 500, alt: site.shortName }] },
    twitter: { card: "summary_large_image", title, description, images: [site.ogImage] },
  };
}

export function shopJsonLd(category, request, data, metadata) {
  const url = new URL(metadata.alternates.canonical, site.url).href;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`, url,
    name: category?.id === "planners" ? `${site.collectionYear} Year Planners` : category?.label || "Shop all",
    description: metadata.description,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: data.products.length,
      itemListElement: data.products.map((product, index) => ({
        "@type": "ListItem",
        position: (request.page - 1) * SHOP_PAGE_SIZE + index + 1,
        name: product.name,
        url: new URL(`/products/${encodeURIComponent(product.slug)}`, site.url).href,
      })),
    },
  };
}
