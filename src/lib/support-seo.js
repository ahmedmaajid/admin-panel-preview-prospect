import { site } from "@/lib/site";

export function supportMetadata(path, title, description, index = true) {
  return {
    title, description,
    alternates: { canonical: new URL(path, site.url).href },
    robots: { index, follow: true, googleBot: { index, follow: true, "max-image-preview": "large" } },
    openGraph: { title: `${title} | ${site.shortName}`, description, url: path, type: "website", siteName: site.name, locale: site.locale, images: [{ url: site.ogImage }] },
    twitter: { card: "summary_large_image", title: `${title} | ${site.shortName}`, description, images: [site.ogImage] },
  };
}

export function supportSchema(path, name, description, questions) {
  const url = new URL(path, site.url).href;
  return {
    "@context": "https://schema.org",
    "@type": questions ? "FAQPage" : "WebPage",
    "@id": `${url}#webpage`, url, name, description, inLanguage: "en-LK",
    isPartOf: { "@type": "WebSite", url: site.url, name: site.name },
    ...(questions ? { mainEntity: questions.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) } : {}),
  };
}
