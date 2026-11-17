import { site } from "./site.js";

const absolute = (path) => new URL(path, site.url).href;
const formatPrice = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

function productUrl(product) {
  return `/products/${encodeURIComponent(product.slug)}`;
}

function productImages(product) {
  return [...new Set((product.images || []).map((image) => {
    if (!image?.url) return null;
    try {
      const url = new URL(image.url, site.url);
      return ["http:", "https:"].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }).filter(Boolean))];
}

function displayedPrice(product) {
  if (product.quoteOnly || product.pricingReview) return null;
  const cover = product.coverTypes?.includes("hardcover") ? "hardcover" : product.coverTypes?.[0] || "hardcover";
  const layout = product.layouts?.[0];
  const base = layout?.[`${cover}Price`] ?? product.prices?.[cover] ?? product.basePrice;
  const defaultBinding = product.bindingOptions?.find((option) => option.value === "hardbound") || product.bindingOptions?.[0];
  const price = Number(base) + Number(defaultBinding?.surcharge || 0) + Number(product.covers?.[0]?.price || 0) + Number(product.innerPages?.[0]?.priceAdd || product.innerPages?.[0]?.price || 0);
  return Number.isFinite(price) && price > 0 ? price : null;
}

function productName(product) {
  const name = product.name.trim();
  const undated = /undated/i.test(`${name} ${product.shortDescription || ""}`);
  return product.type === "planner" && !undated && !/\b20\d{2}\b/.test(name)
    ? `${name} ${site.collectionYear}`
    : name;
}

function productDescription(product) {
  const summary = (product.shortDescription || product.description || "").replace(/\s+/g, " ").trim();
  const concise = summary.length > 135 ? `${summary.slice(0, 132).replace(/\s+\S*$/, "").trim()}…` : summary;
  const price = displayedPrice(product);
  const ending = price
    ? `LKR ${formatPrice.format(price)} for the default configuration. Made to order in Sri Lanka.`
    : `Enquire with ${site.shortName} in Sri Lanka for pricing and ordering.`;
  return `${concise}${/[.!?…]$/.test(concise) ? "" : "."} ${ending}`;
}

export function productMetadata(product) {
  const url = productUrl(product);
  const title = `${productName(product)} | ${site.shortName}`;
  const description = productDescription(product);
  const image = productImages(product)[0] || absolute(site.ogImage);
  const imageAlt = product.images?.find((item) => item?.url)?.alt || product.name;

  return {
    title: { absolute: title }, description,
    alternates: { canonical: url },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    openGraph: {
      type: "website", url, title, description,
      siteName: site.shortName, locale: site.locale,
      images: [{ url: image, alt: imageAlt }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export function productJsonLd(product, category) {
  const url = absolute(productUrl(product));
  const images = productImages(product);
  const price = displayedPrice(product);
  const productNode = {
    "@type": "Product", "@id": `${url}#product`,
    name: product.name,
    description: product.description || product.shortDescription,
    sku: product.sku || product.slug,
    url,
    ...(images.length ? { image: images } : {}),
    ...(category ? { category: category.label } : {}),
    brand: { "@type": "Brand", name: site.shortName },
    ...(price ? { offers: {
      "@type": "Offer", url,
      price, priceCurrency: "LKR",
      ...(product.acceptingOrders === false ? { availability: "https://schema.org/OutOfStock" } : {}),
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": `${site.url}/#organization` },
    } } : {}),
  };
  const breadcrumbs = [
    { name: "Home", url: absolute("/") },
    ...(category ? [{ name: category.label, url: absolute(category.href) }] : []),
    { name: product.name, url },
  ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      productNode,
      {
        "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`,
        itemListElement: breadcrumbs.map((crumb, index) => ({
          "@type": "ListItem", position: index + 1, name: crumb.name, item: crumb.url,
        })),
      },
    ],
  };
}
