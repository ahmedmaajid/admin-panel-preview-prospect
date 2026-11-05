import test from "node:test";
import assert from "node:assert/strict";
import { availableCheckoutAddons, withGiftWrap, withoutItemGiftWrap } from "../src/lib/checkout-addons.js";

const gift = { slug: "gift-wrap", name: "Gift wrap", price: 650, isActive: true, showAtCheckout: true };
test("editing a line to include gift wrap removes an existing order-level wrap from totals", () => {
  assert.deepEqual(withoutItemGiftWrap([gift], [{config:{addons:[gift.name]}}]), []);
  assert.deepEqual(withoutItemGiftWrap([gift], [{config:{addons:[]}}]), [gift]);
});
test("customiser and server offer the same active gift wrap once, at the current price", () => {
  for (const type of ["planner", "notebook"]) {
    assert.deepEqual(withGiftWrap([], gift, type), [gift]);
    assert.deepEqual(withGiftWrap([{ ...gift, price: 100 }], gift, type), [gift]);
    assert.deepEqual(withGiftWrap([gift], null, type), []);
    assert.deepEqual(withGiftWrap([], { ...gift, showAtCheckout: false }, type), [{ ...gift, showAtCheckout: false }]);
  }
  assert.deepEqual(withGiftWrap([], gift, "corporate"), []);
});
test("gift wrap uses current catalogue price without a product association", () => {
  assert.deepEqual(availableCheckoutAddons([gift], [], [{ config: { addons: [] } }]), [gift]);
});
test("hidden and checkout-disabled extras are not offered", () => {
  assert.deepEqual(availableCheckoutAddons([{ ...gift, isActive: false }, { ...gift, showAtCheckout: false }], [], []), []);
});
test("selected order or item gift wrap is not suggested twice", () => {
  assert.deepEqual(availableCheckoutAddons([gift], [gift], []), []);
  assert.deepEqual(availableCheckoutAddons([gift], [], [{ config: { addons: [gift.name] } }]), []);
  assert.deepEqual(availableCheckoutAddons([gift], [], [{ lineAddons: [gift] }]), []);
});
test("checkout cannot bypass binding and paper rules by suggesting item extras", () => {
  assert.deepEqual(availableCheckoutAddons([{ ...gift, slug: "book-ribbon" }, { ...gift, slug: "off-white-pages" }], [], []), []);
});
