import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBulkDiscountMinor,
  cartBulkDiscountMinor,
  stockVariationKey,
} from "../src/lib/bulk-discount.js";

test("quantity discount starts at ten units of one tracked product variation", () => {
  const variationKey = "planner|cover:navy";
  assert.equal(calculateBulkDiscountMinor([
    { variationKey, quantity: 9, unitMinor: 350000 },
  ]), 0);
  assert.equal(calculateBulkDiscountMinor([
    { variationKey, quantity: 10, unitMinor: 350000 },
  ]), 350000);
});

test("matching cart lines combine but different products and stock variations stay separate", () => {
  assert.equal(calculateBulkDiscountMinor([
    { variationKey: "planner|cover:navy", quantity: 6, unitMinor: 350000 },
    { variationKey: "planner|cover:navy", quantity: 4, unitMinor: 350000 },
    { variationKey: "planner|cover:red", quantity: 6, unitMinor: 350000 },
    { variationKey: "diary|cover:navy", quantity: 6, unitMinor: 350000 },
  ]), 350000);
});

test("client cart keys use only the selected stock tracked choices", () => {
  const groups = [
    { key: "material", options: [{ key: "leather", tracksStock: true }] },
    { key: "colour", options: [{ key: "navy", tracksStock: true }, { key: "gold", tracksStock: false }] },
  ];
  assert.equal(stockVariationKey("planner", groups, { material: ["leather"], colour: ["navy", "gold"] }), "planner|colour:navy|material:leather");
  assert.equal(stockVariationKey("planner", groups, { colour: ["gold"] }), "");
});

test("cart discount preview combines quantity and uses the displayed unit price", () => {
  const item = (qty, colour) => ({
    qty,
    checkoutProduct: {
      slug: "premium-planner",
      optionGroups: [{ key: "colour", options: [{ key: colour, tracksStock: true }] }],
    },
    config: { optionSelections: { colour: [colour] } },
    unitPrice: 3500,
  });
  assert.equal(cartBulkDiscountMinor([item(6, "navy"), item(4, "navy")], (row) => row.unitPrice * row.qty), 350000);
  assert.equal(cartBulkDiscountMinor([item(6, "navy"), item(4, "red")], (row) => row.unitPrice * row.qty), 0);
});
