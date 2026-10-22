import { createHash, timingSafeEqual } from "node:crypto";

export class CheckoutError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

// Catalogue values may have up to two decimal places. Reject extra precision
// instead of silently rounding a price. All arithmetic thereafter uses cents.
export function minorUnits(value) {
  const text = String(value);
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(text)) throw new CheckoutError("A catalogue price needs attention.", 503);
  const [whole, fraction = ""] = text.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(result)) throw new CheckoutError("Invalid amount.", 400);
  return result;
}
export function formatAmount(minor) {
  if (!Number.isSafeInteger(minor) || minor <= 0) throw new CheckoutError("Invalid payment amount.");
  return `${Math.floor(minor / 100)}.${String(minor % 100).padStart(2, "0")}`;
}
export const digest = (value) => createHash("sha256").update(value).digest("hex");
const md5 = (value) => createHash("md5").update(value).digest("hex").toUpperCase();
export const paymentHash = (merchant, order, amount, currency, secret) => md5(merchant + order + amount + currency + md5(secret));
export const notificationHash = (fields, secret) => md5(fields.merchant_id + fields.order_id + fields.payhere_amount + fields.payhere_currency + fields.status_code + md5(secret));
export function verifyNotification(fields, config) {
  if (fields.merchant_id !== config.merchantId || !/^[A-Fa-f0-9]{32}$/.test(fields.md5sig || "")) return false;
  return timingSafeEqual(Buffer.from(fields.md5sig.toUpperCase()), Buffer.from(notificationHash(fields, config.secret)));
}
export function paymentConfig({ forNotification = false } = {}) {
  if (!forNotification && process.env.CHECKOUT_MAINTENANCE === "true") throw new CheckoutError("Checkout is temporarily unavailable. Please try again shortly.", 503);
  const { PAYHERE_MERCHANT_ID: merchantId, PAYHERE_MERCHANT_SECRET: secret, PAYHERE_MODE: mode, PAYHERE_BASE_URL: configured } = process.env;
  if (!merchantId || !secret || !["sandbox", "live"].includes(mode)) throw new CheckoutError("Payments are not configured.", 503);
  let base;
  try { base = new URL(configured); } catch { throw new CheckoutError("Payment return address is not configured.", 503); }
  if (base.protocol !== "https:" || base.username || base.password || base.pathname !== "/" || base.search || base.hash) throw new CheckoutError("Payment return address must be an HTTPS origin.", 503);
  // Enabling live requires an explicit launch decision and merchant-specific cap.
  if (!forNotification && mode === "live" && (process.env.PAYHERE_LIVE_ENABLED !== "true" || !process.env.PAYHERE_MAX_AMOUNT_LKR)) throw new CheckoutError("Live payments have not been enabled.", 503);
  const maxMinor = minorUnits(process.env.PAYHERE_MAX_AMOUNT_LKR || "100000");
  return { merchantId, secret, mode, base: base.origin, maxMinor, action: mode === "sandbox" ? "https://sandbox.payhere.lk/pay/checkout" : "https://www.payhere.lk/pay/checkout" };
}
