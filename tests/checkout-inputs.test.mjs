import test from "node:test";
import assert from "node:assert/strict";
import { buildCheckoutPayload, normalizeCheckoutPhone, sanitizeCheckoutForm, validateCheckoutForm } from "../src/lib/checkout-inputs.js";

const form = {
  firstName: "  Test  ", lastName: "සිල්වා", email: "  Test@EXAMPLE.COM ",
  phone: "077 123 4567", area: "delivery", address: "1 Test Road", city: "Colombo",
  district: "Colombo", postal: "00100",
};
const item = { key: "notebook", qty: 1, price: 1, config: { binding: "Softcover hardbound", total: 1, addons: ["Book band"] } };

test("paper, finish and perfect binding reach the server contract without client prices", () => {
  const result = buildCheckoutPayload({ items: [{ ...item, config: { binding: "Hardcover Perfect bound", paper: "Premium Off-White", finish: "Matte", paperPrice: 1 } }], form });
  assert.deepEqual(result.errors, {});
  assert.equal(result.payload.items[0].selection.paper, "Premium Off-White");
  assert.equal(result.payload.items[0].selection.finish, "Matte");
  assert.equal(result.payload.items[0].selection.binding, "Hardcover Perfect bound");
  assert.equal(result.payload.items[0].selection.paperPrice, undefined);
});

test("Sri Lankan mobile formats normalize to the same international number", () => {
  for (const value of ["0771234567", "077 123-4567", "+94 (77) 123 4567", "94771234567", "0094771234567", "771234567"]) {
    assert.equal(normalizeCheckoutPhone(value), "+94771234567");
  }
});

test("foreign phone formats normalize to international country-code format", () => {
  for (const [value, expected] of [["+44 7700 900123", "+447700900123"], ["00447700900123", "+447700900123"], ["1 (202) 555-0123", "+12025550123"]]) {
    assert.equal(normalizeCheckoutPhone(value), expected);
    assert.deepEqual(validateCheckoutForm({ ...form, phone: value }), {});
  }
});

test("invalid, incomplete, or alphabetic phone numbers are rejected", () => {
  for (const phone of ["077123456", "+447", "0112345678", "0771234567ext8", "abc0771234567", "+01234567890"]) {
    assert.ok(validateCheckoutForm({ ...form, phone }).phone);
  }
});

test("cleanup preserves Unicode names, email local part and postal leading zeroes", () => {
  const cleaned = sanitizeCheckoutForm({ ...form, firstName: "  Test\u0000  Name  ", status: "paid" });
  assert.equal(cleaned.firstName, "Test Name");
  assert.equal(cleaned.lastName, "සිල්වා");
  assert.equal(cleaned.email, "Test@example.com");
  assert.equal(cleaned.postal, "00100");
  assert.equal(cleaned.status, undefined);
  assert.deepEqual(validateCheckoutForm(form), {});
});

test("email validation rejects malformed email addresses", () => {
  for (const email of ["a@@example.com", "a..b@example.com", "a b@example.com", ".a@example.com", "a@-example.com", "a@example", "a@exam_ple.com"]) {
    assert.ok(validateCheckoutForm({ ...form, email }).email);
  }
});

test("delivery, billing, length and gift checks cannot be bypassed", () => {
  assert.ok(validateCheckoutForm({ ...form, area: "fake-area" }).area);
  assert.ok(validateCheckoutForm({ ...form, postal: "1234" }).postal);
  assert.ok(validateCheckoutForm({ ...form, billingDifferent: true }).billAddress);
  assert.ok(validateCheckoutForm({ ...form, firstName: "a".repeat(81) }).firstName);
  assert.ok(validateCheckoutForm({ ...form, gift: true, giftMessage: "a".repeat(181) }).giftMessage);
  assert.deepEqual(validateCheckoutForm({ ...form, area: "pickup", address: "", city: "", district: "", postal: "" }), {});
});

test("payload whitelists fields, gathers choices and excludes client pricing", () => {
  const { payload, errors } = buildCheckoutPayload({ items: [item], orderAddons: [{ slug: "gift-wrap", price: 1 }], form });
  assert.deepEqual(errors, {});
  assert.equal(payload.customer.phone, "+94771234567");
  assert.equal(payload.items[0].productSlug, "notebook");
  assert.equal(payload.items[0].selection.binding, "Softcover hardbound");
  assert.deepEqual(payload.items[0].addOnSlugs, ["book-band"]);
  assert.deepEqual(payload.orderAddOnSlugs, ["gift-wrap"]);
  assert.equal(payload.fulfilment.address.postalCode, "00100");
  assert.equal(payload.total, undefined);
  assert.equal(payload.items[0].price, undefined);
  assert.equal(payload.items[0].config, undefined);
  assert.equal(payload.paymentStatus, undefined);
});

test("confirmed choices and accessory colours reach the saved order note", () => {
  const { payload, errors } = buildCheckoutPayload({ items: [{ ...item, config: { ...item.config, optionsConfirmed: true, bandColour: "Velvet Plum", ribbonColour: "Burgundy", note: "Please call first" } }], form });
  assert.deepEqual(errors, {});
  assert.equal(payload.items[0].selection.optionsConfirmed, true);
  assert.equal(payload.items[0].note, "Please call first · Book band colour: Velvet Plum · Book ribbon colour: Burgundy");
});

test("catalogue lines added before product choices are confirmed must be edited", () => {
  const result = buildCheckoutPayload({ items: [{ ...item, key: "2027-weekly-planner|legacy", checkoutProduct: { slug: "2027-weekly-planner", clientCatalogue: true } }], form });
  assert.equal(result.payload, null);
  assert.match(result.errors.items, /edit this planner/);
});

test("inactive optional fields and pickup addresses stay out of the payload", () => {
  const { payload } = buildCheckoutPayload({ items: [item], form: { ...form, area: "pickup", company: "Old value", giftMessage: "Old message", notes: "Old note" } });
  assert.equal(payload.fulfilment.address, null);
  assert.equal(payload.billingAddress, null);
  assert.equal(payload.customer.company, "");
  assert.equal(payload.gift.message, "");
  assert.equal(payload.note, "");
});

test("invalid cart quantities, products and add-ons prevent payload creation", () => {
  for (const badItem of [{ ...item, qty: 0 }, { ...item, qty: 21 }, { ...item, qty: 1.5 }, { ...item, key: "missing-product" }, { ...item, config: { addons: ["Unknown extra"] } }]) {
    const result = buildCheckoutPayload({ items: [badItem], form });
    assert.equal(result.payload, null);
    assert.ok(result.errors.items);
  }
  assert.equal(buildCheckoutPayload({ items: [], form }).payload, null);
});
