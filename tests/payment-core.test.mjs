import test from "node:test";
import assert from "node:assert/strict";
import { COMBINED_NOTE_LIMIT } from "../src/lib/order-notes.js";
import { formatAmount, minorUnits, notificationHash, paymentHash, verifyNotification } from "../src/lib/payment-core.js";
import { validateOrderInput } from "../src/lib/checkout-validation.js";

test("money uses exact cents and rejects invalid catalogue precision", () => {
  assert.equal(minorUnits("0.29"), 29);
  assert.equal(formatAmount(minorUnits("2600") + minorUnits("500.15")), "3100.15");
  for (const value of [-1, NaN, Infinity, "1.001", "1e3", {}, undefined]) assert.throws(() => minorUnits(value));
  assert.throws(() => formatAmount(0));
});
test("gateway hashes follow the protocol and forged values fail verification", () => {
  const fields = { merchant_id: "123", order_id: "CP1", payhere_amount: "3100.00", payhere_currency: "LKR", status_code: "2" };
  const secret = "test-only-secret";
  const signature = notificationHash(fields, secret);
  assert.equal(signature.length, 32);
  assert.equal(paymentHash("123", "CP1", "3100.00", "LKR", secret).length, 32);
  assert.equal(verifyNotification({ ...fields, md5sig: signature }, { merchantId: "123", secret }), true);
  for (const patch of [{ payhere_amount: "1.00" }, { payhere_currency: "USD" }, { status_code: "-1" }, { merchant_id: "456" }, { md5sig: "a" }]) {
    assert.equal(verifyNotification({ ...fields, md5sig: signature, ...patch }, { merchantId: "123", secret }), false);
  }
});
const input = () => ({
  currency: "LKR", paymentMethod: "payhere",
  customer: { firstName: "Test", lastName: "Customer", email: "test@example.com", phone: "+94771234567", company: "" },
  fulfilment: { method: "pickup", areaId: "pickup", address: null }, billingAddress: null,
  gift: { isGift: false, message: "" }, note: "", orderAddOnSlugs: [],
  items: [{ productSlug: "2027-weekly-planner", quantity: 1,
    selection: { layout: "weekly", coverType: "hardcover", cover: "Test", colour: "", binding: "Hardcover hardbound", spiralColour: "", pages: "", optionsConfirmed: true },
    personalisation: { name: "", initials: "", font: "", placement: "", foil: "" }, addOnSlugs: [], designFileName: "", designFileUrl: "", note: "" }],
});
test("one-item and multi-item checkouts share the same strict contract", () => {
  assert.equal(validateOrderInput(input()).items.length, 1);
  const body = input(); body.items.push(structuredClone(body.items[0]));
  assert.equal(validateOrderInput(body).items.length, 2);
});
test("reject client prices, operator injection, prototype keys, malformed shapes and quantities", () => {
  const mutations = [
    (b) => { b.total = 1; }, (b) => { b.items[0].price = 1; },
    (b) => { b.items[0].productSlug = { $ne: null }; }, (b) => { b.items[0].quantity = 1.5; },
    (b) => { b.items[0].quantity = 0; }, (b) => { b.items[0].quantity = 21; },
    (b) => { b.customer = []; }, (b) => { b.fulfilment.method = "free"; },
    (b) => { b.items[0].selection.cover = { $gt: "" }; },
    (b) => { b.items[0].addOnSlugs = ["gift-wrap", "gift-wrap"]; },
    (b) => { b.customer.email = "not-email"; }, (b) => { b.note = "x".repeat(COMBINED_NOTE_LIMIT + 1); },
    (b) => { Object.defineProperty(b, "__proto__", { value: {}, enumerable: true }); },
  ];
  for (const mutate of mutations) { const body = input(); mutate(body); assert.throws(() => validateOrderInput(body)); }
  for (const value of [null, [], "hello"]) assert.throws(() => validateOrderInput(value));
});
