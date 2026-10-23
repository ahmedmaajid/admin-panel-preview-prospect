import test from "node:test";
import assert from "node:assert/strict";
import { recordPaymentObservation } from "../src/lib/payment-recording.js";
import { reconciliationInput } from "../src/lib/payment-reconciliation.js";

const now = new Date("2030-01-01T00:00:00Z");
function fixture() {
  return { _id: "1", orderId: `CP${"A".repeat(32)}`, orderReference: "CP-2030-000001", checkoutVersion: 2, createdAt: now, updatedAt: now, paymentRevision: 0, customer: { email: "customer@example.test" }, status: "pending", paymentStatus: "pending", totalMinor: 300000, currency: "LKR", paymentMode: "sandbox", paymentMerchant: "merchant", paymentReview: false, paymentEvents: [], emailEvents: [], paymentAttempts: [{ reference: "CP-2030-000001-A01", sequence: 1, state: "pending", amountMinor: 300000, currency: "LKR", startedAt: now }] };
}
function repository(initial, fail = false) {
  let saved = structuredClone(initial);
  return {
    value: () => saved,
    findOne(query) { return { select() { return this; }, async lean() { if (fail) throw new Error("Database unavailable"); return query.orderId ? structuredClone(saved) : null; } }; },
    async updateOne(filter, update) {
      if (fail) throw new Error("Database unavailable");
      if (filter.paymentRevision !== saved.paymentRevision || new Date(filter.updatedAt).getTime() !== new Date(saved.updatedAt).getTime() || saved.paymentEvents.some((event) => event.key === filter["paymentEvents.key"].$ne)) return { modifiedCount: 0 };
      saved = { ...saved, ...structuredClone(update.$set), paymentRevision: saved.paymentRevision + 1, updatedAt: new Date(new Date(saved.updatedAt).getTime() + 1) };
      for (const [key, value] of Object.entries(update.$push)) saved[key] = [...(saved[key] || []), ...structuredClone(value.$each || [value])];
      return { modifiedCount: 1 };
    },
  };
}
const observation = (status = "paid", extra = {}) => ({ attemptReference: "CP-2030-000001-A01", paymentId: "PAY001", amountMinor: 300000, currency: "LKR", mode: "sandbox", merchantId: "merchant", status, source: "payhere_notify", at: now, ...extra });

test("concurrent callbacks commit one financial event and one pair of email events", async () => {
  const model = repository(fixture());
  const results = await Promise.all(Array.from({ length: 4 }, () => recordPaymentObservation(model, fixture().orderId, observation())));
  assert.equal(model.value().paymentEvents.length, 1); assert.equal(model.value().emailEvents.length, 2);
  assert.match(model.value().trackingId, /^CPTRK-[A-F0-9]{32}$/);
  assert.equal(new Date(model.value().trackingActivatedAt).toISOString(), now.toISOString());
  assert.equal(results.filter((result) => !result.duplicate).length, 1);
});
test("database failure leaves no fabricated payment or notification", async () => {
  const model = repository(fixture(), true);
  await assert.rejects(recordPaymentObservation(model, fixture().orderId, observation()), /Database unavailable/);
  assert.equal(model.value().paymentStatus, "pending"); assert.equal(model.value().paymentEvents.length, 0);
});

test("PayHere hosted Try Again accepts a zero-reference decline followed by one real success", async () => {
  const model = repository(fixture());
  await recordPaymentObservation(model, fixture().orderId, observation("failed", { paymentId: "0" }));
  assert.equal(model.value().paymentStatus, "failed");
  assert.equal(model.value().paymentTransactions.length, 0);
  assert.equal(model.value().paymentEvents[0].paymentId, "0");
  await recordPaymentObservation(model, fixture().orderId, observation("paid"));
  assert.equal(model.value().paymentStatus, "paid");
  assert.equal(model.value().captureVerified, true);
  assert.equal(model.value().paymentReview, false);
  assert.equal(model.value().paymentTransactions.length, 1);
  assert.deepEqual(model.value().emailEvents.map((event) => event.kind), ["paid", "admin_paid"]);
  await recordPaymentObservation(model, fixture().orderId, observation("paid"));
  assert.equal(model.value().emailEvents.length, 2);
});

test("a successful second issued attempt does not inherit suspicion from a failed first attempt", async () => {
  const order = fixture();
  order.paymentAttempts[0].state = "failed";
  order.paymentAttempts.push({ ...order.paymentAttempts[0], reference: "CP-2030-000001-A02", sequence: 2, state: "pending" });
  order.paymentTransactions = [{ paymentId: "FAILED001", attemptReference: order.paymentAttempts[0].reference, state: "failed", amountMinor: 300000, currency: "LKR", source: "payhere_notify" }];
  const model = repository(order);
  await recordPaymentObservation(model, order.orderId, observation("paid", { attemptReference: order.paymentAttempts[1].reference }));
  assert.equal(model.value().paymentReview, false);
  assert.equal(model.value().captureVerified, true);
  assert.equal(model.value().paymentAttempts[0].state, "failed");
  assert.equal(model.value().paymentAttempts[1].state, "paid");
});

test("a real failed transaction later succeeding, or an older declined attempt succeeding, still requires review", async () => {
  const same = repository(fixture());
  await recordPaymentObservation(same, fixture().orderId, observation("failed"));
  await recordPaymentObservation(same, fixture().orderId, observation("paid"));
  assert.equal(same.value().paymentReview, true);
  const older = fixture();
  older.paymentAttempts[0].state = "failed";
  older.paymentEvents = [{ source: "payhere_notify", code: "failed", paymentId: "0", attemptReference: older.paymentAttempts[0].reference }];
  older.paymentAttempts.push({ ...older.paymentAttempts[0], reference: "CP-2030-000001-A02", sequence: 2, state: "pending" });
  const model = repository(older);
  await recordPaymentObservation(model, older.orderId, observation("paid"));
  assert.equal(model.value().paymentReview, true);
});

test("the narrow hosted-retry correction preserves every unrelated investigation reason", async () => {
  const order = fixture();
  order.paymentStatus = "paid"; order.paymentReview = true;
  order.paymentReviewReasons = ["Success received after a failed or cancelled attempt", "An unrelated payment conflict"];
  order.paymentAttempts[0].state = "paid";
  order.paymentEvents = [{ source: "payhere_notify", code: "failed", paymentId: "0", attemptReference: order.paymentAttempts[0].reference }];
  order.paymentTransactions = [{ paymentId: "0", attemptReference: order.paymentAttempts[0].reference, state: "failed", source: "payhere_notify" }, { paymentId: "PAY001", attemptReference: order.paymentAttempts[0].reference, state: "paid", amountMinor: 300000, currency: "LKR", source: "payhere_notify" }];
  const model = repository(order);
  await recordPaymentObservation(model, order.orderId, observation());
  assert.equal(model.value().paymentReview, true);
  assert.deepEqual(model.value().paymentReviewReasons, ["An unrelated payment conflict"]);
});

test("stored hosted-retry evidence can clear only its false positive without duplicating payment", async () => {
  const order = fixture();
  order.paymentStatus = "paid"; order.paymentReview = true;
  order.paymentReviewReasons = ["Success received after a failed or cancelled attempt"];
  order.paymentAttempts[0].state = "paid";
  order.paymentEvents = [{ source: "payhere_notify", code: "failed", paymentId: "0", attemptReference: order.paymentAttempts[0].reference }];
  order.paymentTransactions = [{ paymentId: "0", attemptReference: order.paymentAttempts[0].reference, state: "failed", source: "payhere_notify" }, { paymentId: "PAY001", attemptReference: order.paymentAttempts[0].reference, state: "paid", amountMinor: 300000, currency: "LKR", source: "payhere_notify" }];
  const model = repository(order);
  await recordPaymentObservation(model, order.orderId, observation());
  assert.equal(model.value().paymentReview, false);
  assert.equal(model.value().captureVerified, true);
  assert.equal(model.value().paymentTransactions.length, 2);
  assert.equal(model.value().paymentTransactions.filter((item) => item.state === "paid").length, 1);
  assert.deepEqual(model.value().emailEvents.map((event) => event.kind), ["paid", "admin_paid"]);
});
test("mismatched signed amounts require review and produce only an admin review email", async () => {
  const model = repository(fixture());
  const result = await recordPaymentObservation(model, fixture().orderId, observation("paid", { amountMinor: 1 }));
  assert.equal(result.mismatch, true); assert.equal(model.value().paymentStatus, "pending");
  assert.deepEqual(model.value().emailEvents.map((event) => event.kind), ["admin_review"]);
});
test("manual evidence is strict and a later webhook cannot duplicate the confirmation", async () => {
  const order = fixture();
  const body = { orderId: order.orderId, outcome: "completed", attemptReference: order.paymentAttempts[0].reference, paymentId: "PAY001", amount: "3000.00", currency: "LKR", environment: "sandbox", transactionAt: now.toISOString(), evidence: "Checked captured status, gross amount and all attempts directly in PayHere.", confirmation: order.orderReference, updatedAt: now.toISOString(), requestId: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", checks: { merchant: true, amount: true, allAttempts: true, captured: true }, password: "unused-by-validator" };
  assert.throws(() => reconciliationInput({ ...body, checks: { ...body.checks, captured: false } }, order, { id: "admin" }, now));
  assert.throws(() => reconciliationInput({ ...body, outcome: "authorized", amount: "1.00" }, order, { id: "admin" }, now));
  const verified = reconciliationInput(body, order, { id: "admin", name: "Admin" }, now);
  assert.equal(JSON.stringify(verified).includes("unused-by-validator"), false);
  const model = repository(order);
  await recordPaymentObservation(model, order.orderId, verified.observation, verified.audit);
  await recordPaymentObservation(model, order.orderId, observation());
  assert.equal(model.value().paymentStatus, "paid"); assert.equal(model.value().paymentReview, false);
  assert.equal(model.value().reconciliations.length, 1); assert.equal(model.value().emailEvents.length, 2);
});
