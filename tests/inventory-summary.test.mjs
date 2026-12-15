import test from "node:test";
import assert from "node:assert/strict";
import { buildInventorySummary } from "../src/lib/inventory-summary.js";

test("inventory summary combines tracked choices with applied sale totals", () => {
  const summary = buildInventorySummary([
    {
      _id: "product-1",
      name: "Premium Planner",
      slug: "premium-planner",
      isActive: true,
      optionGroups: [{ key: "colour", name: "Colour", options: [
        { key: "burgundy", name: "Burgundy", hex: "#692136", tracksStock: true, stockQuantity: 4 },
        { key: "custom", name: "Custom", tracksStock: false, stockQuantity: 99 },
      ] }],
    },
  ], [
    { _id: { productId: "product-1", groupKey: "colour", choiceKey: "burgundy" }, purchased: 6 },
  ]);

  assert.deepEqual(summary[0].groups[0].options[0], {
    key: "burgundy",
    name: "Burgundy",
    hex: "#692136",
    remaining: 4,
    purchased: 6,
    status: { key: "low", label: "Low stock" },
  });
  assert.equal(summary[0].groups[0].options.length, 1);
});

test("inventory summary includes inactive tracked products and sold-out status", () => {
  const summary = buildInventorySummary([{
    _id: "product-2",
    name: "Paused Planner",
    slug: "paused-planner",
    isActive: false,
    acceptingOrders: false,
    optionGroups: [{ key: "colour", name: "Colour", options: [{ key: "black", name: "Black", tracksStock: true, stockQuantity: 0 }] }],
  }]);

  assert.equal(summary[0].isActive, false);
  assert.equal(summary[0].acceptingOrders, false);
  assert.deepEqual(summary[0].groups[0].options[0].status, { key: "sold-out", label: "Sold out" });
});

