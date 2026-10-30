// Real MongoDB integration tests in uniquely named, temporary collections.
// No live orders/catalogue records, gateway requests or email sends are touched.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import mongoose from "mongoose";
import Order from "../src/models/Order.js";
import OrderCounter from "../src/models/OrderCounter.js";
import { recordPaymentObservation } from "../src/lib/payment-recording.js";
import { nextPaymentAttempt, paymentStartCondition } from "../src/lib/payment-attempts.js";
import { checkoutIdentity } from "../src/lib/checkout-identity.js";
import { allocateOrderReference } from "../src/lib/order-number.js";
import { reconciliationInput } from "../src/lib/payment-reconciliation.js";

createRequire(import.meta.url)("@next/env").loadEnvConfig(process.cwd());
assert.equal(process.env.PAYHERE_MODE, "sandbox", "Database tests require sandbox mode.");
const prefix = `checkout_test_${randomUUID().replaceAll("-", "")}`;
const names = [`${prefix}_orders`, `${prefix}_counters`];
const TestOrder = mongoose.model(`TestOrder_${prefix}`, Order.schema.clone(), names[0]);
const TestCounter = mongoose.model(`TestCounter_${prefix}`, OrderCounter.schema.clone(), names[1]);
let sequence = 0;
const seed = (extra = {}) => ({
  orderId: `CP${randomUUID().replaceAll("-", "").toUpperCase()}`, orderReference: `CP-2099-${String(++sequence).padStart(6, "0")}`, checkoutVersion: 2,
  channel: "payhere", paymentMode: "sandbox", paymentMerchant: "TEST_MERCHANT", currency: "LKR", paymentStatus: "unpaid", status: "pending", paymentExpiresAt: new Date(Date.now() + 1800000),
  totalMinor: 300000, subtotalMinor: 250000, feeMinor: 50000, subtotal: 2500, total: 3000, fulfilment: { type: "delivery", fee: 500 },
  customer: { name: "Automated database test", phone: "+94771234567", email: "test@example.invalid" },
  items: [{ name: "Fixture planner", quantity: 1, unitPrice: 2500, lineTotal: 2500, unitMinor: 250000, lineMinor: 250000 }],
  ...extra,
});
const opened = async () => { const data = seed(); data.paymentAttempts = [nextPaymentAttempt(data)]; data.paymentStartedAt = data.paymentAttempts[0].startedAt; data.paymentStatus = "pending"; return (await TestOrder.create(data)).toObject(); };
const observation = (order, status, paymentId = "PAY001", reference = order.paymentAttempts[0].reference) => ({ attemptReference: reference, paymentId, status, amountMinor: 300000, currency: "LKR", mode: "sandbox", merchantId: "TEST_MERCHANT", source: "payhere_notify", at: new Date() });
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000, autoIndex: false, autoCreate: false });
  await TestOrder.createIndexes();
  await TestCounter.createIndexes();
  const references = await Promise.all(Array.from({ length: 8 }, () => allocateOrderReference(TestCounter, "2099")));
  assert.equal(new Set(references).size, 8);
  console.log("PASS: concurrent readable reference allocation");

  const duplicateOrders = await Promise.allSettled(Array.from({ length: 4 }, () => TestOrder.create(seed({ activeCheckoutKey: "same-browser-same-purchase" }))));
  assert.equal(duplicateOrders.filter((result) => result.status === "fulfilled").length, 1);
  assert.ok(duplicateOrders.filter((result) => result.status === "rejected").every((result) => result.reason.code === 11000));
  console.log("PASS: unique active checkout blocks independent duplicate retry keys");

  const candidates = await TestOrder.create([seed({ ownerHash: "same-browser" }), seed({ ownerHash: "same-browser" })]);
  const claims = await Promise.all(candidates.map((order) => TestOrder.updateOne(paymentStartCondition(order.toObject()), { $set: { paymentStatus: "pending" }, $inc: { paymentRevision: 1 } })));
  assert.equal(claims.reduce((n, result) => n + result.modifiedCount, 0), 2);
  console.log("PASS: independent purchases in the same browser do not block each other");

  const uncertain = await opened();
  const ack = { retryOf: uncertain.paymentAttempts[0].reference, acceptDuplicateRisk: true };
  const retryAttempt = nextPaymentAttempt(uncertain, new Date(), ack);
  const starts = await Promise.all(Array.from({ length: 3 }, () => TestOrder.updateOne(paymentStartCondition(uncertain), { $push: { paymentAttempts: retryAttempt }, $inc: { paymentRevision: 1 } })));
  assert.equal(starts.reduce((n, result) => n + result.modifiedCount, 0), 1);
  const retried = await TestOrder.findById(uncertain._id).lean();
  assert.equal(retried.paymentAttempts.length, 2);
  assert.equal(retried.paymentAttempts[0].state, "pending");
  assert.throws(() => nextPaymentAttempt(retried, new Date(), ack));
  console.log("PASS: two tabs acknowledging the same unknown attempt issue only one new attempt");

  const identity = checkoutIdentity({ items: ["planner"] }, "same-browser", "sandbox", "new-key", uncertain.orderId);
  const oldSnapshot = JSON.stringify(await TestOrder.findById(uncertain._id).lean());
  const newPurchases = await Promise.allSettled([1, 2].map(() => TestOrder.create(seed({ activeCheckoutKey: identity.activeCheckoutKey }))));
  assert.equal(newPurchases.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(JSON.stringify(await TestOrder.findById(uncertain._id).lean()), oldSnapshot);
  console.log("PASS: explicit new purchase is deduplicated across tabs and does not mutate the previous order");

  const order = await opened();
  const concurrent = await Promise.all(Array.from({ length: 4 }, () => recordPaymentObservation(TestOrder, order.orderId, observation(order, "paid"))));
  assert.equal(concurrent.filter((result) => !result.duplicate).length, 1);
  let saved = await TestOrder.findById(order._id).lean();
  assert.equal(saved.paymentTransactions.length, 1); assert.equal(saved.emailEvents.length, 2); assert.equal(saved.captureVerified, true);
  await recordPaymentObservation(TestOrder, order.orderId, observation(order, "failed"));
  assert.equal((await TestOrder.findById(order._id).lean()).paymentStatus, "paid");
  console.log("PASS: real concurrent callbacks commit one success and one email pair; stale failure cannot undo it");

  const declinedOrders = await Promise.all([opened(), opened()]);
  await Promise.all(declinedOrders.map((declined) => recordPaymentObservation(TestOrder, declined.orderId, observation(declined, "failed", "0"))));
  for (const declined of declinedOrders) {
    const failed = await TestOrder.findById(declined._id).lean();
    assert.equal(failed.paymentReview, false); assert.equal(failed.paymentTransactions.length, 0);
  }
  await recordPaymentObservation(TestOrder, declinedOrders[0].orderId, observation(declinedOrders[0], "paid", "HOSTED_RETRY001"));
  const hostedRetry = await TestOrder.findById(declinedOrders[0]._id).lean();
  assert.equal(hostedRetry.paymentReview, false); assert.equal(hostedRetry.captureVerified, true);
  assert.equal(hostedRetry.paymentTransactions.length, 1); assert.equal(hostedRetry.emailEvents.length, 2);
  console.log("PASS: zero-reference declines do not conflict across orders; hosted retry success confirms payment");

  const missing = await opened();
  assert.throws(() => nextPaymentAttempt(missing));
  const body = { orderId: missing.orderId, outcome: "completed", attemptReference: missing.paymentAttempts[0].reference, paymentId: "MANUAL001", amount: "3000.00", currency: "LKR", environment: "sandbox", transactionAt: new Date().toISOString(), evidence: "Direct merchant dashboard verification: captured, amount and all attempts matched.", confirmation: missing.orderReference, updatedAt: missing.updatedAt.toISOString(), requestId: randomUUID(), checks: { merchant: true, amount: true, allAttempts: true, captured: true } };
  const verification = reconciliationInput(body, { ...missing, paymentMerchant: "TEST_MERCHANT" }, { id: "TEST_ADMIN", name: "Database test" });
  await recordPaymentObservation(TestOrder, missing.orderId, verification.observation, verification.audit);
  await recordPaymentObservation(TestOrder, missing.orderId, observation(missing, "paid", "MANUAL001"));
  saved = await TestOrder.findById(missing._id).lean();
  assert.equal(saved.paymentStatus, "paid"); assert.equal(saved.captureVerified, true); assert.equal(saved.emailEvents.length, 2); assert.equal(saved.reconciliations.length, 1);
  console.log("PASS: missing notification manually reconciles; late matching notification corroborates without duplicates");
  const fulfilmentUpdates = await Promise.all(Array.from({ length: 3 }, () => TestOrder.updateOne({ _id: missing._id, status: "pending", paymentStatus: "paid", captureVerified: true, paymentReview: false }, { $set: { status: "confirmed" }, $push: { statusEvents: { from: "pending", to: "confirmed", admin: "TEST_ADMIN", at: new Date() } } })));
  assert.equal(fulfilmentUpdates.reduce((sum, result) => sum + result.modifiedCount, 0), 1);
  assert.equal((await TestOrder.findById(missing._id).lean()).statusEvents.length, 1);
  console.log("PASS: simultaneous fulfilment confirmations apply once");

  const late = await opened();
  await recordPaymentObservation(TestOrder, late.orderId, observation(late, "failed", "FAILED001"));
  let retryOrder = await TestOrder.findById(late._id).lean();
  const next = nextPaymentAttempt({ ...retryOrder, paymentStatus: "unpaid" });
  await TestOrder.updateOne({ _id: late._id }, { $push: { paymentAttempts: next }, $set: { paymentStatus: "pending" } });
  await recordPaymentObservation(TestOrder, late.orderId, observation(late, "paid", "FAILED001"));
  saved = await TestOrder.findById(late._id).lean();
  assert.equal(saved.paymentReview, true); assert.equal(saved.emailEvents.filter((event) => event.kind === "admin_review").length, 1);
  assert.equal(saved.emailEvents.filter((event) => event.kind === "paid").length, 0);
  console.log("PASS: success from an older failed attempt holds the order and alerts admin");

  const reused = await opened();
  const collision = await recordPaymentObservation(TestOrder, reused.orderId, observation(reused, "paid", "PAY001"));
  assert.equal(collision.mismatch, true);
  assert.equal((await TestOrder.findById(reused._id).lean()).paymentStatus, "pending");
  console.log("PASS: the same PayHere reference cannot pay another order");
  console.log("All database tests passed. No gateway calls or emails were sent.");
} finally {
  if (mongoose.connection.readyState === 1) {
    for (const name of names) {
      assert.match(name, /^checkout_test_[a-f0-9]{32}_(orders|counters)$/);
      try { await mongoose.connection.db.collection(name).drop(); } catch (error) { if (error.code !== 26) throw error; }
    }
  }
  await mongoose.disconnect();
}
