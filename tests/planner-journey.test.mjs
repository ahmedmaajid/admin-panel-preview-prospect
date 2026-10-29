import test from "node:test";
import assert from "node:assert/strict";
import { PLANNER_LAYOUTS, plannerProductHref } from "../src/config/planner-layouts.js";
import { orderText } from "../src/lib/orderText.js";

test("layout and selected cover travel in a product link, not a new product record", () => {
  assert.equal(PLANNER_LAYOUTS.length, 5);
  assert.deepEqual(PLANNER_LAYOUTS.map(layout => layout.id), ["daily", "weekly", "notebook-planner", "dated-full", "dated-half"]);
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
