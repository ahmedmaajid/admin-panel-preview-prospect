import test from "node:test";
import assert from "node:assert/strict";
import { orderEmail } from "../src/lib/email/templates.js";
import { previewOrder } from "../src/lib/email/preview-order.js";
import { customerEmailModel, emailImageUrl } from "../src/lib/email/order-model.js";

test("customer confirmation contains products, images, customisation, add-ons, addresses and correct saved totals", async () => {
  const order = previewOrder();
  const email = await orderEmail(order, { kind: "placed" });
  for (const detail of ["Weekly Planner", "Notebook Planner", "SARAH", "Montreal", "Gold foil", "Premium Off-White", "Custom foiling", "Book ribbon", "Gift wrap", "7,800.00", "00500", "For a year full of good things.", "Please call before delivery.", "12 November 2026 onwards"]) assert.ok(email.text.includes(detail), detail);
  assert.match(email.html, /<table/);
  assert.match(email.html, /<img[^>]+https:\/\/colourpress\.lk/);
  assert.match(email.html, /TRACK YOUR ORDER/);
  assert.ok(Buffer.byteLength(email.html) < 80000, "Typical confirmation stays below common mailbox clipping thresholds");
});

test("model uses the selected cover, preserves item quantities and does not double-charge included extras", () => {
  const order = previewOrder();
  order.items[0].cover.thumbnail = "https://res.cloudinary.com/colourpress/image/upload/v123/atelier.png";
  order.items[0].quantity = 2;
  order.items[0].lineMinor = 720000;
  order.subtotalMinor = 1040000;
  order.totalMinor = 1140000;
  const model = customerEmailModel(order, { kind: "placed" });
  assert.match(model.items[0].image, /e_trim\/f_jpg,w_320,c_limit\/v123\/atelier.png/);
  assert.equal(model.items[0].quantity, 2);
  assert.equal(model.items[0].total, "LKR 7,200.00");
  assert.equal(model.total, "LKR 11,400.00", "Email displays the saved order total without adding extras again");
});

test("admin new-order alert includes saved products, selected choices, add-ons, customer and delivery", async () => {
  const email = await orderEmail(previewOrder(), { kind: "admin_placed" });
  for (const detail of ["New WhatsApp order", "Order confirmed", "Payment pending", "Weekly Planner", "Notebook Planner", "Sky Canvas", "Spiral bound", "Gold foil", "Custom foiling", "Book ribbon", "Sarah Perera", "+94 77 123 4567", "12, Sample Road", "12 November 2026 onwards", "LKR 7,800.00", "Please call before delivery."]) assert.ok(email.text.includes(detail), detail);
  assert.match(email.html, /<img[^>]+https:\/\/colourpress\.lk/);
  assert.match(email.html, /VIEW ORDER IN ADMIN/);
  assert.doesNotMatch(email.text, /Dear Sarah|Thank you for shopping/);
});

test("unsafe image URLs and private uploaded artwork never appear in customer email HTML", async () => {
  assert.equal(emailImageUrl("javascript:alert(1)"), "");
  assert.equal(emailImageUrl("//untrusted.example/image.png"), "");
  assert.equal(emailImageUrl("https://untrusted.example/image.png"), "");
  assert.equal(emailImageUrl("https://res.cloudinary.com/demo/raw/upload/private.pdf"), "");
  const order = previewOrder();
  order.customer.name = '<script>alert("name")</script>';
  order.items[0].ownDesignUrl = "https://res.cloudinary.com/demo/raw/upload/private.pdf";
  order.items[0].designFileName = "My cover.pdf";
  order.items[0].personalisation.text = '<img src=x onerror="alert(1)">';
  const email = await orderEmail(order, { kind: "placed" });
  assert.doesNotMatch(email.html, /<script>|<img src=x|raw\/upload\/private.pdf/);
  assert.match(email.html, /&lt;script&gt;/);
  assert.ok(email.text.includes("My cover.pdf"));
});

test("paid and cancelled customer emails communicate the correct state", async () => {
  const order = previewOrder();
  order.paymentStatus = "paid";
  const paid = await orderEmail(order, { kind: "paid" });
  assert.match(paid.subject, /Payment received/);
  assert.doesNotMatch(paid.text, /Payment pending|send payment details/);
  const cancelled = await orderEmail(order, { kind: "cancelled", reason: "Customer requested cancellation." });
  assert.match(cancelled.html, /color:#a13737[^>]*>Your order has been cancelled/);
  assert.match(cancelled.text, /Dear Sarah Perera/);
  assert.match(cancelled.text, /Reason for cancellation: Customer requested cancellation/);
  assert.match(cancelled.text, /Order details for your records/);
  assert.match(cancelled.text, /Customer requested cancellation/);
  assert.doesNotMatch(cancelled.text, /Thank you for shopping|TRACK YOUR ORDER/);
  assert.doesNotMatch(cancelled.text, /deliveries from/);
});

test("templates escape customer content and mark sandbox messages", async () => {
  const email = await orderEmail({ orderId: "CP123", paymentMode: "sandbox" }, { kind: "cancelled", reason: '<script>alert("x")</script>' });
  assert.match(email.subject, /Sandbox/);
  assert.doesNotMatch(email.html, /<script>/);
  assert.match(email.html, /&lt;script&gt;/);
  assert.doesNotMatch(email.text, /refund immediately/i);
});

test("unknown event types cannot create an email", async () => {
  await assert.rejects(orderEmail({ orderId: "CP123" }, { kind: "unknown" }));
});
import { emailDisplayState } from "../src/lib/email/state.js";

test("email states prevent retries after sent or an uncertain expired attempt", () => {
  const now = Date.parse("2026-10-21T12:00:00Z");
  assert.equal(emailDisplayState({ state: "sent", firstAttemptAt: "2026-10-01T00:00:00Z" }, now), "sent");
  assert.equal(emailDisplayState({ state: "failed", firstAttemptAt: "2026-10-21T11:00:00Z" }, now), "failed");
  assert.equal(emailDisplayState({ state: "failed", firstAttemptAt: "2026-10-20T12:00:00Z" }, now), "review");
  assert.equal(emailDisplayState({ state: "sending", leaseUntil: "2026-10-21T12:01:00Z" }, now), "sending");
  assert.equal(emailDisplayState({ state: "sending", leaseUntil: "2026-10-21T11:59:00Z" }, now), "pending");
});
