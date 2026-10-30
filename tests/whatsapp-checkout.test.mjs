import test from "node:test";
import assert from "node:assert/strict";
import { calculateDeliveryEstimate, formatDeliveryWindow } from "../src/lib/delivery-dates.js";
import { whatsappOrderHref } from "../src/lib/whatsapp-order.js";
import { allowedOrderStatuses } from "../src/lib/order-status.js";
import { orderEmail } from "../src/lib/email/templates.js";
import { checkoutIdentity } from "../src/lib/checkout-identity.js";

const settings = { normalMinWorkingDays: 7, normalMaxWorkingDays: 10, nonWorkingDays: [], preorder: { enabled: true, deliveriesFrom: "2026-11-12" } };

test("pre-orders show an onwards date and revert to normal estimates on launch day", () => {
  const preorder = calculateDeliveryEstimate(settings, new Date("2026-10-30T00:00:00Z"));
  assert.equal(preorder.preorder, true);
  assert.equal(preorder.earliestDate, "2026-11-12");
  assert.match(formatDeliveryWindow(preorder), /12 November 2026 onwards/);
  const normal = calculateDeliveryEstimate(settings, new Date("2026-11-12T00:00:00Z"));
  assert.equal(normal.preorder, undefined);
  assert.equal(normal.earliestDate, "2026-11-23");
});

test("WhatsApp message carries the saved order, customer choices, delivery and tracking", () => {
  const order = { orderReference: "CP-2026-000001", customer: { name: "Test Customer", phone: "+94771234567", email: "test@example.invalid", address: "Test address", city: "Colombo", postalCode: "00100" }, fulfilment: { type: "delivery" }, items: [{ name: "Weekly Planner", quantity: 2, cover: { name: "Atelier" }, binding: "spiral", paper: "Off-white", finish: "Matte", personalisation: { text: "A & B", font: "Montreal", placement: "Top", foil: "Gold" }, addOns: [{ name: "Book ribbon" }], lineMinor: 600000 }], feeMinor: 50000, totalMinor: 650000, trackingId: "CPTRK-" + "A".repeat(32), deliveryEstimate: calculateDeliveryEstimate(settings, new Date("2026-10-30T00:00:00Z")) };
  const url = new URL(whatsappOrderHref(order, { phone: "+94 76 662 6778", base: "https://www.colourpress.lk" }));
  assert.equal(url.hostname, "wa.me");
  const text = url.searchParams.get("text");
  for (const value of ["CP-2026-000001", "Test address", "00100", "Atelier", "A & B", "Book ribbon", "6,500.00", "Payment pending", "12 November 2026 onwards", "/track-order?id=CPTRK-"]) assert.ok(text.includes(value), value);
});

test("unpaid WhatsApp orders cannot progress to production; paid ones can without gateway capture", () => {
  const order = { channel: "whatsapp", status: "confirmed", paymentStatus: "unpaid", checkoutVersion: 2, captureVerified: false, paymentMode: "live" };
  assert.deepEqual(allowedOrderStatuses(order), ["cancelled"]);
  assert.deepEqual(allowedOrderStatuses({ ...order, paymentStatus: "paid" }), ["processing", "cancelled"]);
  assert.deepEqual(allowedOrderStatuses({ ...order, channel: "payhere", paymentStatus: "paid" }), ["cancelled"]);
});

test("confirmation email describes an order as confirmed and payment pending", async () => {
  const email = await orderEmail({ orderId: "CP123", trackingId: "CPTRK-" + "A".repeat(32), paymentMode: "live" }, { kind: "placed" });
  assert.match(email.subject, /order is confirmed/);
  assert.match(email.text, /Payment is pending/);
  assert.match(email.text, /track-order\?id=/);
});

test("retry identities deduplicate identical orders but separate payment methods", () => {
  const body = { paymentMethod: "whatsapp", items: [{ productSlug: "weekly" }] };
  const first = checkoutIdentity(body, "owner", "live", "key1");
  const retry = checkoutIdentity(body, "owner", "live", "key2");
  assert.equal(first.activeCheckoutKey, retry.activeCheckoutKey);
  assert.notEqual(first.activeCheckoutKey, checkoutIdentity({ ...body, paymentMethod: "payhere" }, "owner", "live", "key1").activeCheckoutKey);
});
