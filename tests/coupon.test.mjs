import test from "node:test";
import assert from "node:assert/strict";
import { calculateCouponDiscount, normalizeCouponCode, parseCouponInput, validateCouponCode } from "../src/lib/coupon.js";
import { validateCouponQuoteInput, validateOrderInput } from "../src/lib/checkout-validation.js";
import { gatewayItems } from "../src/lib/payment-attempts.js";
import { whatsappOrderHref } from "../src/lib/whatsapp-order.js";

const now = new Date("2030-01-10T12:00:00.000Z");
const coupon = (patch = {}) => ({ _id: "coupon-1", code: "SAVE10", normalizedCode: "SAVE10", normalizedEmail: "test@example.com", discountType: "percentage", discountValue: 10, isActive: true, status: "active", ...patch });
const input = () => ({
  currency: "LKR", paymentMethod: "payhere",
  customer: { firstName: "Test", lastName: "Customer", email: "test@example.com", phone: "+94771234567", company: "" },
  fulfilment: { method: "pickup", areaId: "pickup", address: null }, billingAddress: null,
  gift: { isGift: false, message: "" }, note: "", orderAddOnSlugs: [],
  items: [{ productSlug: "2027-weekly-planner", quantity: 1,
    selection: { layout: "weekly", coverType: "hardcover", cover: "Test", colour: "", binding: "Hardcover hardbound", spiralColour: "", pages: "", optionsConfirmed: true },
    personalisation: { name: "", initials: "", font: "", placement: "", foil: "" }, addOnSlugs: [], designFileName: "", designFileUrl: "", note: "" }],
});

test("assigned coupon input normalizes codes and validates the email and discount", () => {
  const valid = parseCouponInput({ code: " welcome300 ", assignedEmail: " Test@Example.com ", discountType: "fixed", discountValue: 300, minimumOrderAmount: "5000", expiresAt: null });
  assert.equal(valid.data.code, "WELCOME300");
  assert.equal(valid.data.normalizedCode, "WELCOME300");
  assert.equal(valid.data.normalizedEmail, "test@example.com");
  assert.equal(valid.data.minimumOrderAmount, 5000);
  assert.match(parseCouponInput({ assignedEmail: "test@example.com", discountType: "fixed", discountValue: 100 }).data.code, /^CP[A-F0-9]{16}$/);
  assert.ok(parseCouponInput({ code: "SAVE10", assignedEmail: "test@example.com", discountType: "percentage", discountValue: 100.01 }).error);
  assert.ok(parseCouponInput({ code: "SAVE10", assignedEmail: "test@example.com", discountType: "fixed", discountValue: 1.25 }).error);
  assert.ok(parseCouponInput({ code: "SAVE10", assignedEmail: "bad-email", discountType: "fixed", discountValue: 1 }).error);
  assert.equal(normalizeCouponCode(" save10 "), "SAVE10");
});

test("fixed and percentage discounts require the assigned email and validate dates and minimum", () => {
  const owner = { email: "TEST@example.com", orderId: "order-1" };
  assert.deepEqual(calculateCouponDiscount(coupon({ discountType: "fixed", discountValue: 500 }), 100000, now, owner), { couponId: "coupon-1", code: "SAVE10", discountType: "fixed", discountValue: 500, minimumOrderAmount: null, expiresAt: null, discountAmount: 500, discountAmountMinor: 50000 });
  assert.equal(calculateCouponDiscount(coupon(), 50001, now, owner).discountAmountMinor, 5000);
  assert.equal(calculateCouponDiscount(coupon({ discountType: "fixed", discountValue: 5000 }), 20000, now, owner).discountAmountMinor, 20000);
  for (const candidate of [coupon({ isActive: false }), coupon({ expiresAt: new Date("2030-01-10T11:59:59Z") }), coupon({ startsAt: new Date("2030-01-10T12:00:01Z") }), coupon({ minimumOrderAmount: 501 })]) {
    assert.throws(() => calculateCouponDiscount(candidate, 50000, now, owner), /coupon|minimum/i);
  }
  assert.throws(() => calculateCouponDiscount(coupon({ discountType: "percentage", discountValue: 101 }), 10000, now, owner), /invalid discount/i);
  assert.throws(() => calculateCouponDiscount(coupon(), 50000, now, { email: "other@example.com", orderId: "order-1" }), /assigned to a different email/i);
  assert.throws(() => calculateCouponDiscount(coupon({ status: "redeemed" }), 50000, now, owner), /already been redeemed/i);
  assert.throws(() => calculateCouponDiscount(coupon({ status: "reserved", reservedOrderId: "other-order" }), 50000, now, owner), /another order/i);
  assert.doesNotThrow(() => calculateCouponDiscount(coupon({ status: "reserved", reservedOrderId: "order-1" }), 50000, now, owner));
  assert.throws(() => validateCouponCode({ $ne: "" }));
});

test("checkout accepts only a normalized coupon code and does not accept browser discount totals", () => {
  const body = input(); body.couponCode = " save10 ";
  assert.equal(validateOrderInput(body).couponCode, "SAVE10");
  for (const mutate of [b => { b.discountMinor = 1; }, b => { b.coupon = { code: "SAVE10", discountAmountMinor: 1 }; }, b => { b.couponCode = { $ne: "" }; }]) {
    const invalid = input(); mutate(invalid); assert.throws(() => validateOrderInput(invalid));
  }
});

test("coupon previews validate the customer email used to bind the coupon while allowing incomplete other fields", () => {
  const body = input(); body.couponCode = "SAVE10"; body.customer.firstName = ""; body.customer.phone = "7"; body.fulfilment.method = "delivery"; body.fulfilment.areaId = "delivery";
  const quoteInput = validateCouponQuoteInput(body);
  assert.equal(quoteInput.customer.email, "test@example.com");
  assert.equal(quoteInput.customer.phone, "+94771234567");
  assert.equal(quoteInput.fulfilment.address.postalCode, "00100");
  body.customer.email = "not-an-email";
  assert.throws(() => validateCouponQuoteInput(body), /email/i);
  body.discountMinor = 1;
  assert.throws(() => validateCouponQuoteInput(body));
});

test("PayHere receives non-negative discounted merchandise rows whose sum matches the saved amount", () => {
  const order = { ...input(), totalMinor: 31499, feeMinor: 3500, discountMinor: 2501, coupon: { code: "SAVE10" }, items: [
    { name: "Planner", productCode: "planner", quantity: 2, unitMinor: 10000 },
    { name: "Notebook", productCode: "notebook", quantity: 1, unitMinor: 10000 },
  ], orderAddOns: [{ name: "Gift wrap", price: 5 }] };
  const fields = gatewayItems(order);
  let sum = 0;
  for (let index = 1; fields[`amount_${index}`] !== undefined; index++) {
    assert.ok(Number(fields[`amount_${index}`]) >= 0);
    sum += Math.round(Number(fields[`amount_${index}`]) * 100) * Number(fields[`quantity_${index}`]);
  }
  assert.equal(sum, order.totalMinor);
  const attempt = gatewayItems({ ...order, discountMinor: 0, coupon: null, totalMinor: 34000 });
  assert.equal(attempt.amount_1, "100.00");
});

test("WhatsApp order content includes the saved coupon snapshot and discounted total", () => {
  const href = whatsappOrderHref({ orderId: "CP1", orderReference: "CP-1", customer: { name: "Test", phone: "+94771234567", email: "test@example.com" }, fulfilment: { type: "pickup" }, items: [{ name: "Planner", quantity: 1, lineMinor: 10000 }], orderAddOns: [], feeMinor: 0, discountMinor: 1000, coupon: { code: "SAVE10", discountAmountMinor: 1000 }, totalMinor: 9000, trackingId: "CPTRK-TEST" }, { phone: "+94770000000", base: "https://colourpress.lk" });
  const message = decodeURIComponent(new URL(href).searchParams.get("text"));
  assert.match(message, /Promo code \(SAVE10\): -LKR 10\.00/);
  assert.match(message, /Total: LKR 90\.00/);
});
