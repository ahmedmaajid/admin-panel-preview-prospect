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
