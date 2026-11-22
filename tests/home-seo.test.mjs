import test from "node:test";
import assert from "node:assert/strict";
import { homeMetadata, homeJsonLd } from "../src/lib/home-seo.js";
import { site } from "../src/lib/site.js";

test("homepage search and sharing metadata describe the same canonical page", () => {
  assert.equal(homeMetadata.alternates.canonical, "/");
  assert.equal(homeMetadata.openGraph.url, "/");
  assert.equal(homeMetadata.title.absolute, homeMetadata.openGraph.title);
  assert.equal(homeMetadata.twitter.title, homeMetadata.openGraph.title);
  assert.equal(homeMetadata.description, homeMetadata.twitter.description);
  assert.ok(homeMetadata.description.includes(String(site.collectionYear)));
  assert.match(homeMetadata.title.absolute, new RegExp(`${site.collectionYear} Year Planners`));
  assert.match(homeMetadata.description, new RegExp(`${site.collectionYear} year planners`));
  assert.equal(homeMetadata.twitter.images[0], homeMetadata.openGraph.images[0].url);
});

test("homepage schema connects its page, website and store without dangling references", () => {
  const nodes = homeJsonLd()["@graph"];
  const ids = new Set(nodes.map((node) => node["@id"]));
  assert.equal(ids.size, nodes.length);
  const page = nodes.find((node) => node["@type"] === "WebPage");
  const website = nodes.find((node) => node["@type"] === "WebSite");
  assert.ok(ids.has(page.isPartOf["@id"]));
  assert.ok(ids.has(page.about["@id"]));
  assert.ok(ids.has(website.publisher["@id"]));
  assert.equal(page.url, new URL(homeMetadata.alternates.canonical, site.url).href);
  assert.equal(page.name, homeMetadata.title.absolute);
  assert.equal(page.primaryImageOfPage.url, new URL(homeMetadata.twitter.images[0], site.url).href);
});

test("store identity uses configured public contact details without invented business facts", () => {
  const store = homeJsonLd()["@graph"].find((node) => node["@type"] === "OnlineStore");
  assert.equal(store.contactPoint.telephone, site.contact.phone);
  assert.deepEqual(store.sameAs, [site.social.instagram]);
  for (const property of ["address", "aggregateRating", "review", "founder", "foundingDate"]) {
    assert.equal(store[property], undefined);
  }
});
