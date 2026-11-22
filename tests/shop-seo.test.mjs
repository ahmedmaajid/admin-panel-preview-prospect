import test from "node:test";
import assert from "node:assert/strict";
import { shopRequest, shopUrl, shopSeo, shopJsonLd } from "../src/lib/shop-seo.js";
import { site } from "../src/lib/site.js";

const category = { id: "notebooks", label: "Notebooks" };
const data = { products: [{ name: "Ruled Notebook", slug: "ruled-notebook" }], pagination: { total: 45, pages: 3 } };

test("shop and category pagination keep their own canonical and remain indexable", () => {
  for (const collection of [null, category]) {
    const request = shopRequest(collection?.id, { page: "2", utm_source: "instagram", view: "single" });
    const seo = shopSeo(collection, request, data);
    assert.equal(seo.alternates.canonical, `${collection ? "/shop/notebooks" : "/shop"}?page=2`);
    assert.equal(seo.robots.index, true);
    assert.match(seo.title.absolute, /Page 2/);
    assert.equal(seo.openGraph.url, seo.alternates.canonical);
  }
});

test("search, sort and each facet are noindex without preventing product link discovery", () => {
  for (const params of [{ q: "notebook" }, { sort: "price-asc" }, { category: "planners,notebooks" }, { personal: "1" }, ...["layout", "cover", "binding", "pages", "colour", "price"].map((key) => ({ [key]: "example" }))]) {
    const seo = shopSeo(null, shopRequest(null, params), data);
    assert.equal(seo.robots.index, false, JSON.stringify(params));
    assert.equal(seo.robots.googleBot.index, false);
    assert.equal(seo.robots.follow, true);
  }
});

test("presentation, tracking, defaults and ignored parameters do not create canonical copies", () => {
  const request = shopRequest("notebooks", { page: "01", view: "single", sort: "bestsellers", limit: "100", utm_source: "ig", category: "planners" });
  const seo = shopSeo(category, request, data);
  assert.equal(seo.alternates.canonical, "/shop/notebooks");
  assert.equal(seo.robots.index, true);
});

test("normalisation handles repeated values, legacy category names and reordered filters", () => {
  const request = shopRequest(null, { category: "customised", q: ["  planner  ", "ignored"], cover: "softcover,hardcover,softcover" });
  assert.deepEqual(request.selected, ["personalised-stationery"]);
  assert.equal(request.filters.q, "planner");
  assert.equal(shopUrl(request.selected[0], request.filters), "/shop/personalised-stationery?cover=hardcover%2Csoftcover&q=planner");
  assert.equal(shopRequest("2027-year-planners").selected[0], "planners");
});

test("nonexistent page syntax is rejected before it can become a duplicate page one", () => {
  for (const page of ["0", "-1", "1.5", "banana", "Infinity", "10001", "1e2"]) {
    assert.equal(shopRequest(null, { page }).validPage, false, page);
  }
});

test("empty collections are noindex and new database categories get meaningful metadata", () => {
  const seo = shopSeo({ id: "journals", label: "Journals", description: "Explore our journals." }, shopRequest("journals"), { ...data, pagination: { total: 0 } });
  assert.equal(seo.robots.index, false);
  assert.equal(seo.description, "Explore our journals.");
  assert.equal(seo.alternates.canonical, "/shop/journals");
});

test("planner collection metadata uses the year-planner search phrase consistently", () => {
  const planners = { id: "planners", label: "Planners", description: "Existing category description." };
  const request = shopRequest("planners");
  const seo = shopSeo(planners, request, data);
  const schema = shopJsonLd(planners, request, data, seo);
  assert.match(seo.title.absolute, new RegExp(`${site.collectionYear} Year Planners`));
  assert.match(seo.description, new RegExp(`${site.collectionYear} year planners`));
  assert.equal(seo.openGraph.title, seo.title.absolute);
  assert.equal(schema.name, `${site.collectionYear} Year Planners`);
});

test("collection structured data lists actual page products with absolute links and correct positions", () => {
  const request = shopRequest("notebooks", { page: "2" });
  const schema = shopJsonLd(category, request, data, shopSeo(category, request, data));
  assert.equal(schema["@type"], "CollectionPage");
  assert.equal(schema.mainEntity.numberOfItems, 1);
  assert.equal(schema.mainEntity.itemListElement[0].position, 21);
  assert.equal(schema.mainEntity.itemListElement[0].url, "https://colourpress.lk/products/ruled-notebook");
  assert.equal(schema.mainEntity.itemListElement[0].name, data.products[0].name);
  assert.equal(schema.mainEntity.itemListElement[0].offers, undefined);
});
