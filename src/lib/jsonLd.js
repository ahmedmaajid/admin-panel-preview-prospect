import { site, mainNav } from "./site";

// Structured data for the home page (Organization, WebSite + search, main navigation).
// Test it at https://validator.schema.org after deploying.
export function homeJsonLd() {
  const abs = (path) => new URL(path, site.url).toString();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site.url}/#organization`,
        name: site.name,
        alternateName: site.shortName,
        url: site.url,
        logo: abs(site.logo),
        description: site.description,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Colombo",
          addressCountry: "LK",
        },
        sameAs: [site.social.instagram],
      },
      {
        "@type": "WebSite",
        "@id": `${site.url}/#website`,
        name: site.name,
        url: site.url,
        inLanguage: "en-LK",
        publisher: { "@id": `${site.url}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${site.url}/shop?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "ItemList",
        "@id": `${site.url}/#main-navigation`,
        name: "Main navigation",
        itemListElement: mainNav.map((item, i) => ({
          "@type": "SiteNavigationElement",
          position: i + 1,
          name: item.menuLabel ?? item.label,
          url: abs(item.href),
        })),
      },
    ],
  };
}


// Structured data for a product page: Product with an AggregateOffer (hardcover/softcover
// price range from pricing.js) and a BreadcrumbList.
export function productJsonLd(product, category) {
  const abs = (path) => new URL(path, site.url).toString();
  const url = abs(`/products/${product.slug}`);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: product.name,
        description: product.description,
        sku: product.slug,
        url,
        image: (product.images ?? []).map((img) => abs(img.url)),
        brand: { "@type": "Brand", name: site.name },
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "LKR",
          lowPrice: product.basePrice,
          highPrice: product.maxPrice ?? product.basePrice,
          offerCount: product.coverTypes?.length ?? 1,
          availability: "https://schema.org/InStock",
          url,
          seller: { "@id": `${site.url}/#organization` },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: "Home", url: abs("/") },
          ...(category ? [{ name: category.label, url: abs(category.href) }] : []),
          { name: product.name, url },
        ].map((crumb, i) => ({ "@type": "ListItem", position: i + 1, name: crumb.name, item: crumb.url })),
      },
    ],
  };
}
