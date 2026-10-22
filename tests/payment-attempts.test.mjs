import test from "node:test";
import assert from "node:assert/strict";
import { nextPaymentAttempt, gatewayItems, attemptsFor, quoteMatches, notificationStatus, canRetryUnknown } from "../src/lib/payment-attempts.js";
import { paymentTransition } from "../src/lib/payment-transition.js";
import { checkoutIdentity, resemblesPurchase } from "../src/lib/checkout-identity.js";
import { allowedOrderStatuses } from "../src/lib/order-status.js";

const now = new Date("2030-01-01T00:00:00Z");
const base = () => ({ orderId: `CP${"A".repeat(32)}`, orderReference: "CP-2030-000001", status: "pending", paymentStatus: "unpaid", totalMinor: 300000, currency: "LKR", paymentReview: false, paymentExpiresAt: new Date(now.getTime() + 60000), paymentAttempts: [], paymentTransactions: [] });
const opened = () => { const order = base(); order.paymentAttempts = [nextPaymentAttempt(order, now)]; order.paymentStatus = "pending"; return order; };
const observation = (status, extra = {}) => ({ attemptReference: "CP-2030-000001-A01", paymentId: "PAY001", amountMinor: 300000, currency: "LKR", status, source: "payhere_notify", at: now, ...extra });

test("unknown or authorized attempts cannot be reopened and legacy references survive", () => {
  const order = opened();
  assert.throws(() => nextPaymentAttempt(order, now));
  order.paymentAttempts[0].state = "authorized"; order.paymentStatus = "unpaid";
  assert.throws(() => nextPaymentAttempt(order, now));
  assert.equal(attemptsFor({ ...base(), paymentStartedAt: now, paymentStatus: "pending" })[0].reference, base().orderId);
});

test("an unknown retry requires explicit acknowledgement of the current attempt, and never marks it failed", () => {
  const order = opened();
  const ack = { retryOf: order.paymentAttempts[0].reference, acceptDuplicateRisk: true };
  assert.equal(canRetryUnknown(order, { ...ack, acceptDuplicateRisk: false }), false);
  assert.equal(canRetryUnknown(order, { ...ack, retryOf: "other-attempt" }), false);
  const next = nextPaymentAttempt(order, now, ack);
  assert.equal(next.reference, "CP-2030-000001-A02");
  assert.equal(order.paymentAttempts[0].state, "pending");
  assert.throws(() => nextPaymentAttempt({ ...order, paymentAttempts: [...order.paymentAttempts, next] }, now, ack));
  assert.throws(() => nextPaymentAttempt({ ...order, paymentStatus: "paid" }, now, ack));
  assert.throws(() => nextPaymentAttempt({ ...order, paymentReview: true }, now, ack));
});

test("a deliberate new purchase has a distinct stable identity while product resemblance only prompts a choice", () => {
  const body = { items: [{ productSlug: "weekly-planner" }] };
  const original = checkoutIdentity(body, "owner", "sandbox", "key1");
  const next = checkoutIdentity(body, "owner", "sandbox", "key2", "previous-order");
  assert.notEqual(original.activeCheckoutKey, next.activeCheckoutKey);
  assert.equal(next.activeCheckoutKey, checkoutIdentity(body, "owner", "sandbox", "key3", "previous-order").activeCheckoutKey);
  assert.equal(resemblesPurchase(body, { checkoutInput: body }, original.requestHash), true);
  assert.equal(resemblesPurchase({ items: [{ productSlug: "notebook" }] }, { checkoutInput: body }, "different"), false);
});

test("delayed success is retained and two successful attempts hold one order for review", () => {
  const order = opened();
  const first = order.paymentAttempts[0];
  const second = nextPaymentAttempt(order, now, { retryOf: first.reference, acceptDuplicateRisk: true });
  order.paymentAttempts.push(second);
  const paid = paymentTransition(order, observation("paid", { attemptReference: second.reference, paymentId: "SECOND" }));
  const late = paymentTransition({ ...order, ...paid.set }, observation("paid", { paymentId: "FIRST" }));
  assert.equal(late.set.paymentTransactions.filter((t) => t.state === "paid").length, 2);
  assert.equal(late.set.paymentReview, true);
  assert.equal(allowedOrderStatuses({ ...order, ...late.set }, true).includes("confirmed"), false);
});
test("server metadata totals match the quote and exclude customer cover text", () => {
  const fields = gatewayItems({ ...base(), items: [{ name: "Planner", productCode: "planner", quantity: 2, unitMinor: 100000, personalisation: { text: "PRIVATE" } }], feeMinor: 50000, orderAddOns: [{ name: "Gift wrap", price: 500 }] });
  assert.equal(fields.amount_1, "1000.00"); assert.equal(fields.quantity_1, "2");
  assert.equal(JSON.stringify(fields).includes("PRIVATE"), false);
  assert.equal([1, 2, 3].reduce((total, n) => total + Number(fields[`amount_${n}`]) * Number(fields[`quantity_${n}`]), 0), 3000);
});
test("success records money once, later failure cannot downgrade, reversal cannot be replayed away", () => {
  const order = opened(); const paid = paymentTransition(order, observation("paid"));
  assert.equal(paid.set.paymentStatus, "paid"); assert.deepEqual(paid.emailKinds, ["paid", "admin_paid"]);
  const failed = paymentTransition({ ...order, ...paid.set }, observation("failed"));
  assert.equal(failed.set.paymentStatus, "paid"); assert.deepEqual(failed.emailKinds, []);
  const reversed = paymentTransition({ ...order, ...paid.set }, observation("chargeback"));
  assert.equal(paymentTransition({ ...order, ...reversed.set }, observation("paid")).set.paymentStatus, "chargeback");
});
test("late and duplicate successful charges block fulfilment and alert admin", () => {
  const order = opened(); order.paymentAttempts[0].state = "failed"; order.paymentStatus = "failed";
  const late = paymentTransition(order, observation("paid"));
  assert.equal(late.set.paymentReview, true); assert.equal(late.needsAlert, true); assert.deepEqual(late.emailKinds, []);
  const duplicate = paymentTransition({ ...order, ...late.set }, observation("paid", { paymentId: "PAY002" }));
  assert.equal(duplicate.set.paymentTransactions.length, 2); assert.equal(duplicate.set.paymentReview, true);
});
test("stale pending never reopens failed attempts, and an older quote cannot fulfil a repriced order", () => {
  const order = opened();
  const failed = paymentTransition(order, observation("failed"));
  const stale = paymentTransition({ ...order, ...failed.set }, observation("pending"));
  assert.equal(stale.set.paymentStatus, "failed");
  const late = paymentTransition({ ...order, totalMinor: 350000 }, observation("paid", { source: "manual_dashboard" }));
  assert.equal(late.set.paymentReview, true);
});
test("manual capture is distinct from authorization and later webhook corroborates without email duplication", () => {
  const order = opened();
  const auth = paymentTransition(order, observation("authorized", { source: "manual_dashboard" }));
  assert.equal(auth.set.paymentStatus, "authorized"); assert.deepEqual(auth.emailKinds, []);
  const paid = paymentTransition({ ...order, ...auth.set }, observation("paid", { source: "manual_dashboard" }));
  assert.equal(paid.set.paymentStatus, "paid");
  assert.equal(paid.set.captureVerified, true);
  const later = paymentTransition({ ...order, ...paid.set }, observation("paid"));
  assert.equal(later.set.paymentReview, false); assert.deepEqual(later.emailKinds, []);
  assert.throws(() => paymentTransition(order, observation("paid", { amountMinor: 1 })));
});
test("a changed quote or stale quote version cannot be accepted silently", () => {
  assert.equal(quoteMatches(base(), { acceptedTotalMinor: 300000, quoteVersion: 1 }), true);
  assert.equal(quoteMatches({ ...base(), totalMinor: 350000 }, { acceptedTotalMinor: 300000, quoteVersion: 1 }), false);
  assert.equal(quoteMatches({ ...base(), quoteVersion: 2 }, { acceptedTotalMinor: 300000, quoteVersion: 1 }), false);
});
test("different tab retry keys share an owner-bound active checkout identity", () => {
  const first = checkoutIdentity({ items: ["planner"], currency: "LKR" }, "owner", "sandbox", "first-key");
  const second = checkoutIdentity({ currency: "LKR", items: ["planner"] }, "owner", "sandbox", "second-key");
  assert.notEqual(first.idempotencyHash, second.idempotencyHash);
  assert.equal(first.activeCheckoutKey, second.activeCheckoutKey);
  assert.notEqual(first.activeCheckoutKey, checkoutIdentity({ items: ["planner"], currency: "LKR" }, "another-owner", "sandbox", "first-key").activeCheckoutKey);
});
test("verified Checkout success permits fulfilment while authorization and conflicts do not", () => {
  const order = opened(); const paid = paymentTransition(order, observation("paid"));
  assert.equal(paid.set.captureVerified, true);
  const candidate = { ...order, ...paid.set, checkoutVersion: 2, paymentMode: "live" };
  assert.equal(allowedOrderStatuses(candidate).includes("confirmed"), true);
  const authorized = paymentTransition(order, observation("authorized"));
  assert.equal(authorized.set.paymentStatus, "authorized"); assert.deepEqual(authorized.emailKinds, []);
  assert.equal(authorized.set.captureVerified, false);
  assert.equal(allowedOrderStatuses({ ...candidate, ...authorized.set }).includes("confirmed"), false);
  const duplicate = paymentTransition({ ...order, ...paid.set }, observation("paid", { paymentId: "PAY002" }));
  assert.equal(allowedOrderStatuses({ ...candidate, ...duplicate.set }).includes("confirmed"), false);
  assert.equal(notificationStatus({ status_code: "2", authorization_token: "held-funds" }), "authorized");
  assert.equal(notificationStatus({ status_code: "2", status_message: "AUTHORIZATION_SUCCESS" }), "authorized");
  assert.equal(notificationStatus({ status_code: "2", authorization_token: "null" }), "paid");
});
test("a duplicate capture must be fully refunded before a manual review can clear", () => {
  const order = opened();
  const first = paymentTransition(order, observation("paid", { source: "manual_dashboard" }));
  const duplicate = paymentTransition({ ...order, ...first.set }, observation("paid", { paymentId: "PAY002" }));
  const cannotClear = paymentTransition({ ...order, ...duplicate.set }, observation("paid", { source: "manual_dashboard" }));
  assert.equal(cannotClear.set.paymentReview, true);
  const refund = paymentTransition({ ...order, ...cannotClear.set }, observation("refunded", { paymentId: "PAY002", source: "manual_dashboard" }));
  const resolved = paymentTransition({ ...order, ...refund.set }, observation("paid", { source: "manual_dashboard" }));
  assert.equal(resolved.set.paymentReview, false);
  const replay = paymentTransition({ ...order, ...resolved.set }, observation("paid", { paymentId: "PAY002" }));
  assert.equal(replay.set.paymentReview, false);
  assert.equal(replay.set.paymentTransactions.find((item) => item.paymentId === "PAY002").state, "refunded");
  assert.equal(replay.set.paymentAttempts[0].state, "paid");
});
