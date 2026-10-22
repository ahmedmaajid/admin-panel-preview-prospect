import test from "node:test";
import assert from "node:assert/strict";
import { paymentRecovery } from "../src/lib/payment-recovery.js";
import { hasVerifiedPayment, notificationStatus } from "../src/lib/payment-attempts.js";
import { receiptPayment } from "../src/lib/order-receipt.js";

const future = "2030-01-01T00:30:00.000Z";
const now = Date.parse("2030-01-01T00:00:00.000Z");
const order = (paymentStatus, extra = {}) => ({ paymentStatus, paymentExpiresAt: future, paymentStartedAt: null, paymentReview: false, ...extra });

test("verified money is acknowledged to the customer even while fulfilment requires investigation", () => {
  const paid = order("paid", { paymentReview: true, totalMinor: 360000, currency: "LKR", paymentTransactions: [{ state: "paid", paymentId: "320032676550", amountMinor: 360000, currency: "LKR", source: "payhere_notify" }] });
  assert.equal(hasVerifiedPayment(paid), true);
  const receipt = { ...paid, paymentReceived: hasVerifiedPayment(paid) };
  assert.equal(paymentRecovery(receipt, now), "complete");
  assert.equal(receiptPayment(receipt), "Paid");
  assert.equal(paid.paymentReview, true);
  assert.equal(hasVerifiedPayment({ ...paid, totalMinor: 999999 }), false);
  assert.equal(hasVerifiedPayment({ ...paid, paymentTransactions: [{ ...paid.paymentTransactions[0], source: "legacy" }] }), false);
  assert.equal(hasVerifiedPayment({ ...paid, paymentTransactions: [{ ...paid.paymentTransactions[0], state: "authorized" }] }), false);
  assert.equal(notificationStatus({ status_code: "0", payment_id: "123" }), "pending");
  assert.equal(notificationStatus({ status_code: "-2", payment_id: "0" }), "failed");
});

test("an opened or dismissed popup never authorizes another payment", () => {
  assert.equal(paymentRecovery(order("pending", { paymentStartedAt: new Date(now), popupDismissedAt: new Date(now) }), now), "awaiting");
  assert.equal(paymentRecovery(order("pending", { paymentStartedAt: new Date(now), paymentExpiresAt: "2029-01-01" }), now), "awaiting");
  assert.equal(paymentRecovery(order("unpaid", { paymentStartedAt: new Date(now) }), now), "awaiting");
  assert.equal(paymentRecovery(order("pending", { paymentStartedAt: new Date(now), paymentReview: true }), now), "review");
  assert.equal(paymentRecovery(order("pending", { paymentStartedAt: new Date(now), paymentReview: true, recoveryStartedAt: new Date(now) }), now), "review");
  assert.equal(paymentRecovery(order("paid", { paymentReview: true, recoveryStartedAt: new Date(now) }), now), "review");
});

test("saved payment outcomes determine when a fresh checkout is offered", () => {
  assert.equal(paymentRecovery(order("unpaid"), now), "ready");
  assert.equal(paymentRecovery(order("unpaid", { paymentExpiresAt: "2029-01-01" }), now), "retry");
  assert.equal(paymentRecovery(order("failed", { paymentStartedAt: new Date(now) }), now), "retry");
  assert.equal(paymentRecovery(order("cancelled", { paymentStartedAt: new Date(now) }), now), "retry");
  assert.equal(paymentRecovery(order("paid", { paymentReview: true }), now), "review");
  assert.equal(paymentRecovery(order("paid"), now), "complete");
});
