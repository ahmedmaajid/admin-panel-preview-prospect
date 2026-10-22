// Browser callbacks never change payment truth. An awaiting payment can only be
// retried with a separate, explicit acknowledgement and a fresh server quote.
export function paymentRecovery(order, now = Date.now()) {
  if (!order) return "loading";
  if (order.paymentStatus === "paid" && order.paymentReceived === true) return "complete";
  if (order.paymentReview || order.paymentStatus === "chargeback") return "review";
  if (["paid", "refunded"].includes(order.paymentStatus)) return "complete";
  if (["failed", "cancelled"].includes(order.paymentStatus)) return "retry";
  if (order.paymentStatus === "unpaid") {
    if (order.paymentStartedAt && (!order.paymentAttempts?.length || !order.paymentAttempts.every((attempt) => ["failed", "cancelled"].includes(attempt.state)))) return "awaiting";
    return new Date(order.paymentExpiresAt).getTime() > now ? "ready" : "retry";
  }
  return "awaiting";
}
