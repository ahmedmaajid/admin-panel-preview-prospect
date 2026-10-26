import { site, sitemapPages } from "@/lib/site";
import { getProductSlugs, productHref } from "@/lib/products";
import { connection } from "next/server";
import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import Category from "@/models/Category";

// Served at /sitemap.xml. Add new pages to `sitemapPages` in src/lib/site.js.
export default async function sitemap() {
  await connection();
  await connectDB();
  const pages = sitemapPages.map((page) => ({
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

  return [...pages, ...products];
}
