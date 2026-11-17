import test from "node:test";
import assert from "node:assert/strict";
import { bindingPricingFor, cleanBindingPricing, DEFAULT_BINDINGS, DEFAULT_SPIRAL_COLOURS } from "../src/lib/binding-pricing.js";

test("binding prices and Spiral colours default to the current catalogue options", () => {
  assert.deepEqual(bindingPricingFor(null), { bindings: DEFAULT_BINDINGS, spiralColours: DEFAULT_SPIRAL_COLOURS });
});

test("legacy Spiral surcharge settings remain readable during upgrade", () => {
  const settings = bindingPricingFor({ spiralSurcharge: 450 });
  assert.equal(settings.bindings[0].surcharge, 450);
  assert.equal(settings.bindings.find((row) => row.value === "hardbound").surcharge, 0);
});

test("all managed binding surcharges accept whole LKR values and new options", () => {
  const settings = cleanBindingPricing({
    bindings: [
      { value: "spiral", label: "Spiral bound", surcharge: 450, active: true },
      { value: "hardbound", label: "Hardbound", surcharge: 250, active: true },
      { value: "perfectbound", label: "Perfect bound", surcharge: 0, active: true },
      { value: "linen-bound", label: "Linen bound", surcharge: 800, active: true },
    ],
    spiralColours: [
      { value: "black", label: "Black", hex: "#202020", active: true },
      { value: "rose-gold", label: "Rose gold", hex: "#B76E79", active: true },
    ],
  });
  assert.equal(settings.bindings[3].surcharge, 800);
  assert.equal(settings.spiralColours[1].hex, "#B76E79");
});

test("price management rejects invalid prices, duplicate keys, malformed colours and unexpected fields", () => {
  const base = { bindings: [{ value: "spiral", label: "Spiral", surcharge: 300, active: true }], spiralColours: [] };
  for (const body of [
    { ...base, bindings: [{ ...base.bindings[0], surcharge: 1.5 }] },
    { ...base, bindings: [{ ...base.bindings[0], surcharge: -1 }] },
    { ...base, bindings: [{ ...base.bindings[0], surcharge: 1000001 }] },
    { ...base, bindings: [{ ...base.bindings[0], active: "yes" }] },
    { ...base, bindings: [base.bindings[0], { ...base.bindings[0], label: "Other" }] },
    { ...base, spiralColours: [{ value: "pink", label: "Pink", hex: "pink", active: true }] },
    { ...base, unexpected: true },
  ]) assert.throws(() => cleanBindingPricing(body));
});

test("all bindings cannot be deactivated", () => {
  assert.throws(() => cleanBindingPricing({ bindings: [{ value: "spiral", label: "Spiral", surcharge: 300, active: false }], spiralColours: [] }));
});
