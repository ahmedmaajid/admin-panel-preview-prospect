import { CheckoutError, digest } from "./payment-core.js";
import { paymentTransition } from "./payment-transition.js";
import { emailEvent } from "./email/events.js";
import { requirePaymentStorage, paymentRevisionFilter } from "./payment-storage.js";
import { randomBytes } from "node:crypto";

// The model is injected so the same persistence/concurrency algorithm is exercised
// in isolated tests without sending charges or writing to the shop database.
export async function recordPaymentObservation(Model, orderId, observation, audit = null) {
  await requirePaymentStorage(Model);
  const key = observation.key || digest([observation.source, observation.attemptReference, observation.paymentId, observation.status, observation.amountMinor, observation.currency].join("|"));
  let forcedReview = "";
  for (let retry = 0; retry < 6; retry++) {
    const order = await Model.findOne({ orderId, checkoutVersion: 2 }).select("+paymentMerchant").lean();
    if (!order) throw new CheckoutError("Order not found.", 404);
    if (order.channel === "whatsapp") throw new CheckoutError("WhatsApp orders cannot be updated by PayHere.", 409);
    if (order.paymentEvents?.some((event) => event.key === key)) return { order, emailKeys: [], duplicate: true };
    if (audit && new Date(order.updatedAt).getTime() !== new Date(audit.updatedAt).getTime()) throw new CheckoutError("The order changed. Refresh before reconciling it.", 409);
    let transition;
    let mismatch = false;
    try {
      if (observation.mode !== order.paymentMode || observation.merchantId !== order.paymentMerchant) throw new CheckoutError("Payment environment or merchant does not match.", 409);
      if (forcedReview) throw new CheckoutError(forcedReview, 409);
      if (observation.paymentId && observation.paymentId !== "0") {
        const reused = await Model.findOne({ _id: { $ne: order._id }, paymentMode: order.paymentMode, $or: [{ paymentId: observation.paymentId }, { "paymentTransactions.paymentId": observation.paymentId }] }).select("_id").lean();
        if (reused) throw new CheckoutError("PayHere reference is already assigned to another order.", 409);
      }
      transition = paymentTransition(order, observation);
    } catch (error) {
      if (!(error instanceof CheckoutError) || audit) throw error;
      mismatch = true;
      transition = { set: { paymentReview: true, paymentReviewReasons: [...new Set([...(order.paymentReviewReasons || []), error.message])] }, emailKinds: [], needsAlert: true };
    }
    const emails = transition.emailKinds.map((kind) => emailEvent(order, kind));
    if (transition.set.paymentStatus === "paid" && transition.set.captureVerified && !transition.set.paymentReview && !order.trackingId) {
      transition.set.trackingId = `CPTRK-${randomBytes(16).toString("hex").toUpperCase()}`;
      transition.set.trackingActivatedAt = observation.at;
    }
    if (transition.needsAlert) emails.push(emailEvent(order, "admin_review", transition.set.paymentReviewReasons.join("; "), key.slice(0, 20)));
    const freshEmails = emails.filter((email) => !order.emailEvents?.some((item) => item.key === email.key));
    const event = { key, code: observation.status, paymentId: observation.paymentId, attemptReference: observation.attemptReference, amountMinor: observation.amountMinor, currency: observation.currency, source: observation.source, receivedAt: observation.at };
    const push = { paymentEvents: event, ...(freshEmails.length ? { emailEvents: { $each: freshEmails } } : {}), ...(audit ? { reconciliations: { ...audit, key, at: observation.at, from: order.paymentStatus, to: transition.set.paymentStatus || order.paymentStatus } } : {}) };
    try {
      const releaseOwner = !transition.set.paymentReview && !["pending", "authorized"].includes(transition.set.paymentStatus);
      const result = await Model.updateOne({ _id: order._id, updatedAt: order.updatedAt, ...paymentRevisionFilter(order), "paymentEvents.key": { $ne: key } }, { $set: transition.set, $inc: { paymentRevision: 1 }, $push: push, ...(releaseOwner ? { $unset: { paymentOwnerKey: 1 } } : {}) });
      if (result.modifiedCount) return { order: { ...order, ...transition.set }, emailKeys: freshEmails.map((email) => email.key), mismatch };
    } catch (error) {
      if (error.code !== 11000) throw error;
      if (audit) throw new CheckoutError("That payment reference is already recorded. Refresh and investigate the existing transaction.", 409);
      forcedReview = "PayHere reference is already assigned to another order";
    }
  }
  throw new CheckoutError("The payment record changed concurrently. Please retry.", 503);
}
