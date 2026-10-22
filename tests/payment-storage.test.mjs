import test from "node:test";
import assert from "node:assert/strict";
import { requirePaymentStorage, paymentRevisionFilter } from "../src/lib/payment-storage.js";

test("stale development schemas cannot silently discard financial history", async () => {
  await assert.rejects(requirePaymentStorage({ schema: { path: () => null } }), /server restart/);
});
test("payment start requires attempt and transaction indexes, not a browser-wide lock", async () => {
  const model = { schema: { path: () => ({}) }, collection: { indexes: async () => [] } };
  await assert.rejects(requirePaymentStorage(model, true), /database setup/);
  model.collection.indexes = async () => ["paymentTransactions.paymentId", "paymentAttempts.reference"].map((key) => ({ key: { [key]: 1 }, unique: true }));
  await requirePaymentStorage(model, true);
});
test("legacy revision guards explicitly require an absent revision rather than omitting the lock", () => {
  assert.deepEqual(paymentRevisionFilter({}), { paymentRevision: { $exists: false } });
  assert.deepEqual(paymentRevisionFilter({ paymentRevision: 0 }), { paymentRevision: 0 });
});
