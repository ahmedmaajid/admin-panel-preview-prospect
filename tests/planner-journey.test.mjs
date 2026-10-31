import test from "node:test";
import assert from "node:assert/strict";
import { plannerLayoutsFromProducts, plannerProductHref } from "../src/config/planner-layouts.js";
import { orderText } from "../src/lib/orderText.js";

test("planner cards are driven by enabled products, ordered in admin, and keep the selected cover link", () => {
  const product = (slug, order, enabled = true) => ({ slug, name: slug, type: "planner", isActive: true, basePrice: 2700, layouts: [{ value: slug, label: slug }], images: [{ url: `/${slug}.png` }], plannerCard: { enabled, order, title: `Card ${slug}`, caption: "Editable" } });
  const cards = plannerLayoutsFromProducts([product("weekly", 2), product("daily", 1), product("sixth", 6), product("hidden", 3, false)]);
  assert.deepEqual(cards.map(card => card.id), ["daily", "weekly", "sixth"]);
  assert.equal(cards[2].image, "/sixth.png");
  assert.equal(cards[2].detail, "Editable");
  const url = new URL(plannerProductHref({ slug: "2027-daily-planner" }, "6ae1a2345678901234567890"), "https://colourpress.lk");
  assert.equal(url.pathname, "/products/2027-daily-planner");
  assert.equal(url.searchParams.get("coverDesign"), "6ae1a2345678901234567890");
  assert.equal(url.searchParams.has("mode"), false);
});

test("pricing review WhatsApp enquiries identify prices as provisional", () => {
  const message = orderText({ name: "Daily Planner", total: 2700, pricingReview: true });
  assert.match(message, /could you confirm the price/);
  assert.match(message, /Provisional total \(awaiting confirmation\)/);
  assert.doesNotMatch(message, /I'd like to order/);
  assert.match(orderText({ name: "Daily Planner", total: 2700 }), /I'd like to order/);
});

test("create your own has a direct route separate from collection selection", () => {
  assert.equal(plannerProductHref({ slug: "2027-weekly-planner" }, "", "solid"), "/products/2027-weekly-planner?mode=solid");
});
