import { site, sitemapPages } from "@/lib/site";
import { getProductSlugs, productHref } from "@/lib/products";
import { connection } from "next/server";
import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import Category from "@/models/Category";
import { getStorefrontCategories, getStorefrontProducts } from "@/lib/storefront-products";

// Served at /sitemap.xml. Add new pages to `sitemapPages` in src/lib/site.js.
export default async function sitemap() {
  await connection();
  await connectDB();
  const pages = sitemapPages.filter((page) => !page.path.startsWith("/shop/")).map((page) => ({
    url: new URL(page.path, site.url).toString(),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  // The live catalogue supplies canonical product URLs. Old static slugs are
  // compatibility redirects and must not compete with them in the sitemap.
  const categoryIds = await Category.find({ isActive: true }).distinct("_id");
  const legacySlugs = new Set(getProductSlugs());
  const rows = await Product.find({
    isActive: true,
    category: { $in: categoryIds },
    "images.0.url": { $exists: true, $ne: "" },
  }).select("slug updatedAt").sort({ slug: 1 }).lean();
  const products = rows.filter((product) => !legacySlugs.has(product.slug)).map((product) => ({
    url: new URL(productHref(product.slug), site.url).toString(),
    ...(product.updatedAt ? { lastModified: product.updatedAt } : {}),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const categories = [...await getStorefrontCategories()];
  if (!categories.some((category) => category.id === "personalised-stationery")) {
    categories.push({ id: "personalised-stationery", href: "/shop/personalised-stationery" });
  }
  const collections = await Promise.all(categories.map(async (category) => {
    const result = await getStorefrontProducts({ category: category.id, page: 1, limit: 1 });
    return result.pagination.total > 0 ? { url: new URL(category.href, site.url).href, changeFrequency: "weekly", priority: 0.8 } : null;
  }));
  return [...new Map([...pages, ...collections.filter(Boolean), ...products].map((entry) => [entry.url, entry])).values()];
}
