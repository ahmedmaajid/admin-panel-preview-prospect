import { CheckoutError } from "./payment-core.js";
import { attemptsFor } from "./payment-attempts.js";

// Shared by signed PayHere callbacks and explicitly attested admin resolutions.
// No browser lifecycle event is a payment observation.
export function paymentTransition(order, observation) {
  const attempts = attemptsFor(order);
  const attempt = attempts.find((item) => item.reference === observation.attemptReference);
  if (!attempt) throw new CheckoutError("Unknown payment attempt.", 409);
  if (observation.amountMinor !== attempt.amountMinor || observation.currency !== attempt.currency) throw new CheckoutError("Payment amount or currency does not match this attempt.", 409);
  const manual = observation.source === "manual_dashboard";
  // PayHere can report a decline with payment_id=0, then allow Try Again in
  // the same hosted window. Zero is not a unique transaction reference.
  const hasPaymentReference = Boolean(observation.paymentId && observation.paymentId !== "0");
  if (observation.status === "paid" && !hasPaymentReference) throw new CheckoutError("Successful payment is missing its transaction reference.", 409);
  const allowed = ["paid", "failed", "cancelled", "pending", "authorized", "refunded", "chargeback", "unknown"];
  if (!allowed.includes(observation.status) || (!manual && ["refunded", "unknown"].includes(observation.status))) throw new CheckoutError("Unsupported payment observation.");
  const transactions = (order.paymentTransactions || []).map((item) => ({ ...item }));
  if (order.paymentId && order.paymentId !== "0" && !transactions.some((item) => item.paymentId === order.paymentId)) {
    transactions.push({ paymentId: order.paymentId, attemptReference: attempts[0]?.reference, state: order.paymentStatus === "chargeback" ? "chargeback" : order.paymentStatus === "refunded" ? "refunded" : "paid", amountMinor: order.totalMinor, currency: order.currency, source: "legacy", verifiedAt: order.paidAt });
  }
  const reasons = new Set(order.paymentReviewReasons || []);
  let review = Boolean(order.paymentReview);
  let status = observation.status;
  const existing = hasPaymentReference ? transactions.find((item) => item.paymentId === observation.paymentId) : undefined;
  const related = transactions.filter((item) => item.attemptReference === attempt.reference);
  const hostedDeclineRetry = observation.source === "payhere_notify" && observation.status === "paid"
    && attempt.reference === attempts.at(-1)?.reference && order.status === "pending"
    && ["failed", "paid"].includes(attempt.state)
    && order.paymentEvents?.some((event) => event.source === "payhere_notify" && event.attemptReference === attempt.reference && event.code === "failed" && event.paymentId === "0")
    && related.every((item) => (item.paymentId === "0" && item.state === "failed") || (item.paymentId === observation.paymentId && item.state === "paid" && item.source === "payhere_notify"));
  if (existing && existing.attemptReference !== attempt.reference) throw new CheckoutError("This PayHere reference belongs to another attempt.", 409);
  const authorizationCorrection = status === "authorized" && order.captureVerified !== true;
  if (manual && ["failed", "cancelled", "authorized"].includes(status) && (existing?.state === "paid" || order.paymentStatus === "paid") && !authorizationCorrection) throw new CheckoutError("A captured payment cannot be changed to a failed or authorized payment.", 409);
  if (status === "authorized" && order.captureVerified === true) { review = true; reasons.add("Authorization result conflicts with a verified captured payment"); }
  if (status === "refunded" && (!existing || !["paid", "refunded"].includes(existing.state))) throw new CheckoutError("Record and verify the completed payment before recording its full refund.", 409);
  if (["refunded", "chargeback"].includes(existing?.state) && status !== existing.state) {
    status = existing.state; // Old success callbacks cannot undo a reversal.
  }
  if (hostedDeclineRetry && reasons.delete("Success received after a failed or cancelled attempt")) review = reasons.size > 0;
  if (observation.status === "paid" && ["failed", "cancelled"].includes(attempt.state) && !manual && !hostedDeclineRetry) {
    review = true; reasons.add("Success received after a failed or cancelled attempt");
  }
  if (observation.status === "unknown") { review = true; reasons.add("Administrator investigation is unresolved"); }
  if (status === "chargeback") { review = true; reasons.add("Payment charged back"); }
  if (status === "paid" && order.status === "cancelled") { review = true; reasons.add("Payment received for a cancelled order"); }
  if (status === "paid" && observation.amountMinor !== order.totalMinor) { review = true; reasons.add("Payment belongs to an earlier quote; reconcile the amount before fulfilment"); }

  // Ignore stale pending/failure events for an already successful attempt.
  const stalePending = status === "pending" && ["failed", "cancelled", "authorized"].includes(attempt.state);
  if (!stalePending && (authorizationCorrection || !["paid", "refunded", "chargeback"].includes(attempt.state) || ["paid", "refunded", "chargeback"].includes(status))) attempt.state = status === "unknown" ? attempt.state : status;
  if (hasPaymentReference && status !== "unknown") {
    if (existing) {
      if (!(status === "pending" && ["failed", "cancelled", "authorized"].includes(existing.state)) && (authorizationCorrection || !["paid", "refunded", "chargeback"].includes(existing.state) || ["paid", "refunded", "chargeback"].includes(status))) existing.state = status;
      existing.source = manual ? observation.source : existing.source;
      if (manual || existing.source !== "manual_dashboard") existing.verifiedAt = observation.at;
    } else transactions.push({ paymentId: observation.paymentId, attemptReference: attempt.reference, state: status, amountMinor: observation.amountMinor, currency: observation.currency, source: observation.source, verifiedAt: observation.at });
  }
  for (const savedAttempt of attempts) {
    const related = transactions.filter((item) => item.attemptReference === savedAttempt.reference);
    if (related.some((item) => item.state === "chargeback")) savedAttempt.state = "chargeback";
    else if (related.some((item) => item.state === "paid")) savedAttempt.state = "paid";
    else if (related.some((item) => item.state === "refunded")) savedAttempt.state = "refunded";
  }
  const successful = transactions.filter((item) => ["paid", "refunded", "chargeback"].includes(item.state));
  const captured = successful.filter((item) => item.state === "paid");
  if (captured.length > 1) { review = true; reasons.add("Multiple successful PayHere transactions require reconciliation"); }
  if (successful.length && attempts.some((item) => ["pending", "authorized"].includes(item.state))) { review = true; reasons.add("Another payment attempt is still uncertain"); }
  // A reauthenticated admin may resolve a single, exactly matched capture only
  // after checking every attempt. Multiple charges/reversals remain on hold.
  if (manual && observation.status === "paid" && captured.length === 1 && captured[0].amountMinor === order.totalMinor && !successful.some((item) => item.state === "chargeback") && order.status !== "cancelled" && !attempts.some((item) => ["pending", "authorized"].includes(item.state))) {
    review = false; reasons.clear();
  }
  if (manual && observation.status === "refunded" && successful.length && successful.every((item) => item.state === "refunded") && !attempts.some((item) => ["pending", "authorized"].includes(item.state))) { review = false; reasons.clear(); }
  const primary = captured[0] || successful[0];
  const current = attempts.at(-1);
  const paymentStatus = successful.some((item) => item.state === "chargeback") ? "chargeback"
    : captured.length ? "paid" : successful.length ? "refunded" : current?.state || order.paymentStatus;
  // Checkout success is the provider's payment confirmation. Authorize-only
  // observations remain separate; browser callbacks never enter this function.
  const verifiedCheckout = observation.source === "payhere_notify" && observation.status === "paid" && status === "paid" && !review;
  const captureVerified = captured.length > 0 && (order.captureVerified === true || (manual && observation.status === "paid") || verifiedCheckout);
  const set = { paymentAttempts: attempts, paymentTransactions: transactions, paymentStatus, paymentReview: review, paymentReviewReasons: [...reasons], captureVerified };
  if (primary) { set.paymentId = primary.paymentId; set.paidAt = order.paidAt || observation.transactionAt || observation.at; }
  if (observation.method && primary?.paymentId === observation.paymentId) set.paymentMethod = String(observation.method).slice(0, 30);
  const confirmedNow = paymentStatus === "paid" && !review && (order.paymentStatus !== "paid" || order.paymentReview);
  const needsAlert = review && (observation.status === "paid" || observation.status === "chargeback");
  return { set, emailKinds: confirmedNow ? ["paid", "admin_paid"] : [], needsAlert };
}
