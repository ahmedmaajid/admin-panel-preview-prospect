import { connection } from "next/server";
import { site, sitemapPages } from "@/lib/site";
import { getProductSlugs, productHref } from "@/lib/products";
import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import Category from "@/models/Category";
import { getCachedSitemap, saveSitemap } from "@/lib/sitemap-cache";

function publicCategory(category) { const id = category.slug === "2027-year-planners" ? "planners" : category.slug; return { id, href: `/shop/${id}` }; }

async function buildSitemap() {
  await connectDB();
  const pages = sitemapPages.filter((page) => !page.path.startsWith("/shop/")).map((page) => ({ url: new URL(page.path, site.url).toString(), changeFrequency: page.changeFrequency, priority: page.priority }));
  const categories = await Category.find({ isActive: true }).select("name slug").sort({ order: 1, name: 1 }).lean();
  const categoryIds = categories.map((category) => category._id);
  const legacySlugs = new Set(getProductSlugs());
  const [rows, counts] = await Promise.all([
    Product.find({ isActive: true, category: { $in: categoryIds }, "images.0.url": { $exists: true, $ne: "" } }).select("slug updatedAt").sort({ slug: 1 }).lean(),
    Product.aggregate([{ $match: { isActive: true, category: { $in: categoryIds }, "images.0.url": { $exists: true, $ne: "" } } }, { $facet: { categories: [{ $group: { _id: "$category", count: { $sum: 1 } } }], personal: [{ $match: { $or: [{ "customisation.allowPersonalisation": true }, { "customisation.allowOwnDesign": true }] } }, { $count: "count" }] } }]),
  ]);
  const products = rows.filter((product) => !legacySlugs.has(product.slug)).map((product) => ({ url: new URL(productHref(product.slug), site.url).toString(), ...(product.updatedAt ? { lastModified: product.updatedAt } : {}), changeFrequency: "weekly", priority: 0.8 }));
  const categoryCounts = new Map((counts[0]?.categories || []).map((row) => [String(row._id), row.count]));
  const collections = categories.filter((category) => categoryCounts.get(String(category._id)) > 0).map((category) => { const page = publicCategory(category); return { url: new URL(page.href, site.url).href, changeFrequency: "weekly", priority: 0.8 }; });
  if ((counts[0]?.personal?.[0]?.count || 0) > 0) collections.push({ url: new URL("/shop/personalised-stationery", site.url).href, changeFrequency: "weekly", priority: 0.8 });
  return [...new Map([...pages, ...collections, ...products].map((entry) => [entry.url, entry])).values()];
}

export default async function sitemap() {
  await connection();
  const cached = await getCachedSitemap();
  if (cached?.fresh) return cached.entries;
  try { const entries = await buildSitemap(); await saveSitemap(entries); return entries; } catch (error) { if (cached?.entries) return cached.entries; throw error; }
}
