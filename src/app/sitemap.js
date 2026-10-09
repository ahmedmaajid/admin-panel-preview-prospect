import { site, sitemapPages } from "@/lib/site";

// Served at /sitemap.xml. Add new pages to `sitemapPages` in src/lib/site.js.
export default function sitemap() {
  return sitemapPages.map((page) => ({
    url: new URL(page.path, site.url).toString(),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
