import { CheckoutError } from "./payment-core.js";

export const paymentRevisionFilter = (order) => ({ paymentRevision: Number.isInteger(order.paymentRevision) ? order.paymentRevision : { $exists: false } });

export async function requirePaymentStorage(Model, checkIndexes = false) {
  // Next dev can retain a previously compiled Mongoose model after a source edit.
  // Never let strict-mode casting silently discard the new financial records.
  if (Model.schema && ["paymentAttempts", "paymentTransactions", "captureVerified", "paymentOwnerKey", "reconciliations"].some((path) => !Model.schema.path(path))) {
    throw new CheckoutError("Checkout is awaiting a server restart to load the payment update.", 503);
  }
  if (checkIndexes) {
    const indexes = await Model.collection.indexes();
    if (["paymentTransactions.paymentId", "paymentAttempts.reference"].some((key) => !indexes.some((index) => index.unique && index.key[key] === 1))) throw new CheckoutError("Checkout is awaiting the payment database setup.", 503);
  }
}
