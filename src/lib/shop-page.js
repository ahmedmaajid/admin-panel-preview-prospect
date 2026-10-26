import { cache } from "react";
import { connection } from "next/server";
import { notFound, permanentRedirect } from "next/navigation";
import { getStorefrontCategories, getStorefrontProducts } from "@/lib/storefront-products";
import { PRODUCT_CATEGORIES } from "@/lib/products";
import { SHOP_PAGE_SIZE, shopRequest, shopSeo } from "@/lib/shop-seo";

// Metadata and HTML share the same request-scoped read and product snapshot.
export const getShopPage = cache(async (routeCategory, queryString) => {
  await connection();
  const request = shopRequest(routeCategory, JSON.parse(queryString));
  if (!request.validPage) notFound();
  const categories = await getStorefrontCategories();
  const categoryId = routeCategory ? request.selected[0] : request.selected.length === 1 ? request.selected[0] : null;
  let category = categories.find((item) => item.id === categoryId);
  // This collection also includes personalisable products in other categories.
  if (!category && categoryId === "personalised-stationery") {
    category = { id: categoryId, ...PRODUCT_CATEGORIES[categoryId] };
  }
  if (routeCategory && !category) notFound();
  if (category && (routeCategory !== category.id)) {
    // Keep campaign attribution and UI preferences through legacy redirects.
    const query = new URLSearchParams(request.input);
    query.delete("category");
    permanentRedirect(`${category.href}${query.size ? `?${query}` : ""}`);
  }
  const data = await getStorefrontProducts({
    ...request.filters,
    query: request.filters.q,
    page: request.page,
    limit: SHOP_PAGE_SIZE,
  });
  if (request.page > 1 && request.page > data.pagination.pages) notFound();
  return { category, request, data, metadata: shopSeo(category, request, data) };
});
