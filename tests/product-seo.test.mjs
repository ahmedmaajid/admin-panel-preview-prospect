import test from "node:test";
import assert from "node:assert/strict";
import { productJsonLd, productMetadata } from "../src/lib/product-seo.js";

const product = {
  slug: "weekly-planner",
  name: "Weekly planner",
  type: "planner",
  shortDescription: "A week across two pages, with room for notes.",
  description: "A made-to-order weekly planner with a choice of covers and bindings.",
  sku: "CP-WEEKLY",
  basePrice: 2600,
  coverTypes: ["hardcover", "softcover"],
  layouts: [{ hardcoverPrice: 2900, softcoverPrice: 2600 }],
  images: [{ url: "/images/products/weekly.webp", alt: "Weekly planner on linen" }],
};
const category = { label: "Planners", href: "/shop/planners" };

test("paused products expose unavailable offers while retaining their product page", () => {
  const paused = { ...product, acceptingOrders: false };
  assert.equal(productJsonLd(paused, category)["@graph"][0].offers.availability, "https://schema.org/OutOfStock");
  assert.equal(productMetadata(paused).robots.index, true);
});

test("metadata and offer include default cover and inner-page surcharges", () => {
  const configured = { ...product, covers: [{ price: 150 }], innerPages: [{ priceAdd: 200 }] };
  assert.match(productMetadata(configured).description, /LKR 3,250/);
  assert.equal(productJsonLd(configured, category)["@graph"][0].offers.price, 3250);
});

test("legacy price maps remain consistent with the product page", () => {
  const legacy = { ...product, layouts: [], prices: { hardcover: 3100 } };
  assert.equal(productJsonLd(legacy, category)["@graph"][0].offers.price, 3100);
});

test("product metadata describes the canonical product and its real starting price", () => {
  const meta = productMetadata(product);
  assert.equal(meta.title.absolute, "Weekly planner 2027 | Colour Press");
  assert.equal(meta.alternates.canonical, "/products/weekly-planner");
  assert.match(meta.description, /LKR 2,900 for the default configuration/);
  assert.equal(meta.openGraph.images[0].url, "https://colourpress.lk/images/products/weekly.webp");
  assert.equal(meta.twitter.images[0], meta.openGraph.images[0].url);
  assert.equal(meta.robots.googleBot["max-image-preview"], "large");
});

test("purchasable products expose a merchant Offer and matching breadcrumbs", () => {
  const graph = productJsonLd(product, category)["@graph"];
  assert.equal(graph[0]["@type"], "Product");
  assert.equal(graph[0].sku, "CP-WEEKLY");
  assert.equal(graph[0].offers["@type"], "Offer");
  assert.equal(graph[0].offers.price, 2900);
  assert.equal(graph[0].offers.priceCurrency, "LKR");
  assert.equal(graph[0].offers.availability, undefined);
  assert.deepEqual(graph[1].itemListElement.map((item) => item.item), [
    "https://colourpress.lk/",
    "https://colourpress.lk/shop/planners",
    "https://colourpress.lk/products/weekly-planner",
  ]);
});

test("quote-only products never claim a purchasable price or offer", () => {
  const quote = { ...product, slug: "corporate-set", name: "Corporate set", type: "corporate", quoteOnly: true };
  const meta = productMetadata(quote);
  const schema = productJsonLd(quote, null)["@graph"][0];
  assert.doesNotMatch(meta.description, /From LKR/);
  assert.equal(schema.offers, undefined);
});

test("dated and undated planner names do not gain a misleading duplicate year", () => {
  assert.equal(productMetadata({ ...product, name: "2027 Daily planner" }).title.absolute, "2027 Daily planner | Colour Press");
  assert.equal(productMetadata({ ...product, name: "Notebook planner", shortDescription: "An undated planner." }).title.absolute, "Notebook planner | Colour Press");
});

test("invalid image schemes are excluded from product schema", () => {
  const item = { ...product, images: [{ url: "javascript:alert(1)" }, { url: "/images/products/weekly.webp" }] };
  assert.deepEqual(productJsonLd(item, category)["@graph"][0].image, ["https://colourpress.lk/images/products/weekly.webp"]);
});
