import { site, sitemapPages } from "@/lib/site";
import { getProductSlugs, productHref } from "@/lib/products";

// Served at /sitemap.xml. Add new pages to `sitemapPages` in src/lib/site.js.
export default function sitemap() {
  const pages = sitemapPages.map((page) => ({
    url: new URL(page.path, site.url).toString(),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  // One entry per product page
  const products = getProductSlugs().map((slug) => ({
    url: new URL(productHref(slug), site.url).toString(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...pages, ...products];
}
