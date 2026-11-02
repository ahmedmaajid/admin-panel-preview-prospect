// Shared with the admin UI; do not import server-only payment/crypto modules here.
export function attemptsFor(order) {
  if (order.paymentAttempts?.length) return order.paymentAttempts.map((attempt) => ({ ...attempt }));
  // Old orders and outstanding callbacks keep their original gateway reference.
  return order.paymentStartedAt ? [{ reference: order.orderId, sequence: 1, state: order.paymentStatus, amountMinor: order.totalMinor, currency: order.currency, startedAt: order.paymentStartedAt }] : [];
}
