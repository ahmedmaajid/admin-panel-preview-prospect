import { site } from "./site.js";

const title = `${site.collectionYear} Year Planners & Personalised Notebooks in Sri Lanka | Colour Press`;
const description = `Shop ${site.collectionYear} year planners in Sri Lanka from Colour Press. Explore planner layouts, notebooks, personalised stationery and gift sets, and choose your cover and personal touches.`;

export const homeMetadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website", url: "/", title, description,
    locale: site.locale, siteName: site.shortName,
    images: [{ url: site.ogImage, width: 500, height: 500, alt: "Colour Press Stationery logo" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [site.ogImage] },
};

export function homeJsonLd() {
  const abs = (path) => new URL(path, site.url).href;
  const organization = `${site.url}/#organization`;
  const website = `${site.url}/#website`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore", "@id": organization,
        name: site.shortName, alternateName: site.name,
        url: abs("/"), logo: abs(site.logo), description,
        telephone: site.contact.phone,
        sameAs: [site.social.instagram],
        contactPoint: { "@type": "ContactPoint", telephone: site.contact.phone, contactType: "customer support", url: abs("/contact") },
      },
      {
        "@type": "WebSite", "@id": website,
        name: site.shortName, alternateName: site.name,
        url: abs("/"), inLanguage: "en-LK",
        publisher: { "@id": organization },
      },
      {
        "@type": "WebPage", "@id": `${site.url}/#webpage`,
        url: abs("/"), name: title, description, inLanguage: "en-LK",
        isPartOf: { "@id": website }, about: { "@id": organization },
        primaryImageOfPage: { "@type": "ImageObject", url: abs(site.ogImage), width: 500, height: 500 },
      },
    ],
  };
}
