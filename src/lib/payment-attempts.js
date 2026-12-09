import { CheckoutError, formatAmount, minorUnits } from "./payment-core.js";
import { paymentRevisionFilter } from "./payment-storage.js";
import { attemptsFor } from "./payment-attempt-history.js";
import { calculateBulkDiscountAllocations, stockVariationKey } from "./bulk-discount.js";
export { attemptsFor } from "./payment-attempt-history.js";

export const MAX_PAYMENT_ATTEMPTS = 10;
// Receipt of money is separate from the administrator's permission to fulfil.
export const hasVerifiedPayment = (order) => order.paymentStatus === "paid" && (order.paymentTransactions || []).some((transaction) =>
  transaction.state === "paid" && transaction.paymentId && transaction.paymentId !== "0"
  && transaction.amountMinor === order.totalMinor && transaction.currency === order.currency
  && ["payhere_notify", "manual_dashboard"].includes(transaction.source));
export const validGatewayReference = (value) => typeof value === "string" && /^(?:CP[A-F0-9]{32}(?:-A\d{2})?|CP-\d{4}-\d{6,12}-A\d{2})$/.test(value);
export const quoteMatches = (order, acceptance) => Number.isSafeInteger(acceptance.acceptedTotalMinor) && acceptance.acceptedTotalMinor > 0 && acceptance.acceptedTotalMinor === order.totalMinor && acceptance.quoteVersion === (order.quoteVersion || 1);
export const paymentStartCondition = (order) => ({ _id: order._id, updatedAt: order.updatedAt, ...paymentRevisionFilter(order), paymentStatus: order.paymentStatus, paymentReview: false, totalMinor: order.totalMinor, status: "pending" });
export function notificationStatus(fields) {
  const token = (value) => value && value !== "null" && value !== "undefined";
  if (fields.status_code === "2" && (token(fields.authorization_token) || token(fields.customer_token) || /AUTHORI[ZS]ATION|PREAPPROVAL/i.test(fields.status_message || ""))) return "authorized";
  return ({ "2": "paid", "0": "pending", "-1": "cancelled", "-2": "failed", "-3": "chargeback" })[fields.status_code];
}

export function canPreparePayment(order) {
  return order.status === "pending" && !order.paymentReview && !["paid", "refunded", "chargeback"].includes(order.paymentStatus)
    && attemptsFor(order).every((attempt) => ["failed", "cancelled"].includes(attempt.state));
}

export function canRetryUnknown(order, acknowledgement = {}) {
  const attempts = attemptsFor(order);
  return order.status === "pending" && !order.paymentReview && order.paymentStatus === "pending"
    && attempts.at(-1)?.state === "pending" && attempts.at(-1)?.reference === acknowledgement.retryOf
    && acknowledgement.acceptDuplicateRisk === true
    && attempts.every((attempt) => ["failed", "cancelled", "pending"].includes(attempt.state));
}

export function nextPaymentAttempt(order, now = new Date(), acknowledgement = {}) {
  const attempts = attemptsFor(order);
  if ((acknowledgement.retryOf !== undefined || acknowledgement.acceptDuplicateRisk !== undefined) && !canRetryUnknown(order, acknowledgement)) throw new CheckoutError("The payment changed. Check its latest status before retrying.", 409);
  if (!(canPreparePayment(order) && order.paymentStatus === "unpaid") && !canRetryUnknown(order, acknowledgement)) throw new CheckoutError("Check this order’s payment status before paying again.", 409);
  if (new Date(order.paymentExpiresAt) <= now) throw new CheckoutError("Refresh the order price before paying.", 409);
  if (attempts.length >= MAX_PAYMENT_ATTEMPTS) throw new CheckoutError("Please contact Colour Press before trying another payment.", 409);
  const sequence = attempts.length + 1;
  return { reference: `${order.orderReference || order.orderId}-A${String(sequence).padStart(2, "0")}`, sequence, state: "pending", amountMinor: order.totalMinor, currency: order.currency, startedAt: now, quoteSnapshot: { totalMinor: order.totalMinor, subtotalMinor: order.subtotalMinor, feeMinor: order.feeMinor, discountMinor: order.discountMinor || 0, bulkDiscountMinor: order.bulkDiscountMinor || 0, coupon: order.coupon || null, items: order.items || [], orderAddOns: order.orderAddOns || [] } };
}

// Metadata only. Card details, private cover text, notes and upload URLs are excluded.
export function gatewayItems(order) {
  const clean = (value, max) => String(value || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, max);
  const fields = { items: clean([order.items.map((item) => `${item.name} x ${item.quantity}`).join(", "), order.coupon?.code ? `Promo ${order.coupon.code}` : ""].filter(Boolean).join(", "), 180), custom_1: order.orderReference || order.orderId };
  const merchandise = order.items.map((item) => ({ name: item.name, code: item.productCode || String(item.product || "product"), quantity: item.quantity, unitMinor: item.unitMinor }));
  const merchandiseMinor = merchandise.reduce((sum, row) => sum + row.unitMinor * row.quantity, 0);
  const bulkDiscountMinor = order.bulkDiscountMinor || 0;
  const discountMinor = (order.discountMinor || 0) + bulkDiscountMinor;
  if (!Number.isSafeInteger(discountMinor) || discountMinor < 0 || discountMinor > merchandiseMinor) throw new CheckoutError("The saved order discount needs investigation.", 409);
  // Keep quantity savings on the qualifying stock variation. Coupon discounts
  // retain the existing proportional allocation across merchandise rows.
  const allocations = bulkDiscountMinor > 0
    ? calculateBulkDiscountAllocations(order.items.map((item) => ({
      variationKey: stockVariationKey(item.productCode, item.optionSelections || []),
      quantity: item.quantity,
      unitMinor: item.unitMinor,
    })))
    : merchandise.map(row => merchandiseMinor ? Number(BigInt(discountMinor) * BigInt(row.unitMinor) * BigInt(row.quantity) / BigInt(merchandiseMinor)) : 0);
  let remainder = bulkDiscountMinor > 0 ? 0 : discountMinor - allocations.reduce((sum, amount) => sum + amount, 0);
  for (let i = 0; remainder > 0 && i < allocations.length; i = (i + 1) % allocations.length) { allocations[i]++; remainder--; }
  const rows = merchandise.flatMap((row, index) => {
    const lineTotal = row.unitMinor * row.quantity - allocations[index];
    const low = Math.floor(lineTotal / row.quantity);
    const highCount = lineTotal % row.quantity;
    const result = [];
    if (row.quantity - highCount > 0) result.push({ ...row, quantity: row.quantity - highCount, unitMinor: low });
    if (highCount > 0) result.push({ ...row, quantity: highCount, unitMinor: low + 1 });
    return result;
  });
  if (order.feeMinor) rows.push({ name: "Delivery", code: "delivery", quantity: 1, unitMinor: order.feeMinor });
  for (const addon of order.orderAddOns || []) rows.push({ name: addon.name, code: "order-addon", quantity: 1, unitMinor: minorUnits(addon.price) });
  if (rows.reduce((sum, row) => sum + row.unitMinor * row.quantity, 0) !== order.totalMinor) throw new CheckoutError("The saved order breakdown needs investigation.", 409);
  rows.forEach((row, index) => {
    const n = index + 1;
    fields[`item_name_${n}`] = clean(row.name, 100);
    fields[`item_number_${n}`] = clean(row.code, 80);
    fields[`quantity_${n}`] = String(row.quantity);
    fields[`amount_${n}`] = row.unitMinor === 0 ? "0.00" : formatAmount(row.unitMinor);
  });
  return fields;
}
