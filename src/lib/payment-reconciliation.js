import { CheckoutError, minorUnits, digest } from "./payment-core.js";
import { attemptsFor } from "./payment-attempts.js";

export function reconciliationInput(body, order, actor, now = new Date()) {
  const keys = ["orderId", "outcome", "attemptReference", "paymentId", "amount", "currency", "environment", "transactionAt", "evidence", "confirmation", "updatedAt", "requestId", "checks", "password"];
  const invalid = (message) => { throw new CheckoutError(message); };
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !keys.includes(key))) invalid("Invalid reconciliation fields.");
  if (!["completed", "failed", "cancelled", "authorized", "refunded", "unknown"].includes(body.outcome)) invalid("Choose a supported dashboard result.");
  if (body.confirmation !== (order.orderReference || order.orderId) || body.orderId !== order.orderId) invalid("Type the exact Colour Press order reference to confirm.");
  if (typeof body.updatedAt !== "string" || Number.isNaN(Date.parse(body.updatedAt)) || !/^[a-f0-9-]{36}$/i.test(body.requestId || "")) invalid("Refresh the order before reconciling it.");
  if (body.currency !== order.currency || body.environment !== order.paymentMode) invalid("The currency or payment environment does not match.");
  const checks = body.checks;
  if (!checks || typeof checks !== "object" || Array.isArray(checks) || Object.keys(checks).some((key) => !["merchant", "amount", "allAttempts", "captured"].includes(key)) || checks.merchant !== true || checks.amount !== true || checks.allAttempts !== true || (body.outcome === "completed" && checks.captured !== true)) invalid("Verify the merchant, amount and every attempt in PayHere before confirming.");
  const attempt = attemptsFor(order).find((item) => item.reference === body.attemptReference);
  if (!attempt) invalid("Select a payment attempt belonging to this order.");
  if (typeof body.amount !== "string" || minorUnits(body.amount) !== attempt.amountMinor) invalid("Enter the exact gross amount for this payment attempt.");
  if (typeof body.paymentId !== "string" || (body.outcome !== "unknown" && !/^[a-zA-Z0-9_-]{1,100}$/.test(body.paymentId)) || (body.paymentId && !/^[a-zA-Z0-9_-]{1,100}$/.test(body.paymentId))) invalid("Enter the PayHere payment number shown in the dashboard.");
  if (typeof body.evidence !== "string" || body.evidence.trim().length < 20 || body.evidence.length > 1500 || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(body.evidence)) invalid("Record verification evidence in 20–1,500 characters. Do not include card details.");
  const transactionAt = new Date(body.transactionAt);
  if (!Number.isFinite(transactionAt.getTime()) || transactionAt > new Date(now.getTime() + 300000) || transactionAt < new Date(new Date(order.createdAt).getTime() - 86400000)) invalid("Check the dashboard transaction date and time.");
  const status = body.outcome === "completed" ? "paid" : body.outcome;
  return {
    observation: { key: digest(`manual:${actor.id}:${body.requestId}`), attemptReference: attempt.reference, paymentId: body.paymentId, amountMinor: attempt.amountMinor, currency: body.currency, mode: order.paymentMode, merchantId: order.paymentMerchant, status, source: "manual_dashboard", at: now, transactionAt },
    audit: { outcome: body.outcome, adminId: actor.id, adminName: actor.name, updatedAt: body.updatedAt, attemptReference: attempt.reference, paymentId: body.paymentId, amountMinor: attempt.amountMinor, currency: body.currency, transactionAt, evidence: body.evidence.trim(), checks: { merchant: true, amount: true, allAttempts: true, captured: body.outcome === "completed" } },
  };
}
