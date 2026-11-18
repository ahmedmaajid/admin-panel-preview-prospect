import { randomBytes } from "node:crypto";
import { CheckoutError, minorUnits } from "./payment-core.js";

export function normalizeCouponCode(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function normalizeCustomerEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function generateCouponCode() {
  return `CP${randomBytes(8).toString("hex").toUpperCase()}`;
}

export function parseCouponInput(body, { generatedCode = generateCouponCode() } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some(key => !["code", "assignedEmail", "discountType", "discountValue", "minimumOrderValue", "minimumOrderAmount", "expiresAt"].includes(key))) return { error: "Invalid coupon details." };
  const code = body.code ? normalizeCouponCode(body.code) : generatedCode;
  if (!/^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(code)) return { error: "Use 2–40 letters, numbers, hyphens or underscores for the code." };
  const normalizedEmail = normalizeCustomerEmail(body.assignedEmail);
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return { error: "Choose a customer with a valid email address." };
  if (!["fixed", "percentage"].includes(body.discountType)) return { error: "Choose a fixed amount or percentage discount." };
  const value = Number(body.discountValue);
  if (!Number.isFinite(value) || value <= 0 || (body.discountType === "fixed" && (!Number.isSafeInteger(value) || value > 10000000)) || (body.discountType === "percentage" && (value > 100 || Math.round(value * 100) !== value * 100))) return { error: body.discountType === "fixed" ? "Enter a fixed discount in whole rupees." : "Enter a percentage greater than 0 and at most 100, with up to two decimal places." };
  let minimumOrderAmount = null;
  const minimumValue = body.minimumOrderValue ?? body.minimumOrderAmount;
  if (minimumValue !== "" && minimumValue !== null && minimumValue !== undefined) {
    minimumOrderAmount = Number(minimumValue);
    if (!Number.isSafeInteger(minimumOrderAmount) || minimumOrderAmount < 0 || minimumOrderAmount > 100000000) return { error: "Minimum order amount must be a whole rupee amount." };
  }
  let expiresAt = null;
  if (body.expiresAt) {
    expiresAt = new Date(body.expiresAt);
    if (!Number.isFinite(expiresAt.getTime())) return { error: "Enter a valid expiry date." };
    if (expiresAt <= new Date()) return { error: "Expiry must be a future date." };
  }
  return { data: { code, normalizedCode: code, assignedEmail: body.assignedEmail.trim(), normalizedEmail, customerName: "", customerPhone: "", discountType: body.discountType, discountValue: value, minimumOrderAmount, expiresAt, isActive: true, status: "active" } };
}

export function calculateCouponDiscount(coupon, subtotalMinor, now = new Date(), { email, orderId } = {}) {
  const invalid = (message) => { throw new CheckoutError(message, 400); };
  if (!coupon) invalid("This coupon is invalid or unavailable.");
  if (!coupon.normalizedEmail) invalid("This coupon is invalid or unavailable.");
  if (!normalizeCustomerEmail(email) || normalizeCustomerEmail(email) !== coupon.normalizedEmail) invalid("This coupon is assigned to a different email address. Use the email entered for your order.");
  if (coupon.status === "reserved" && coupon.reservedOrderId !== orderId) invalid("This coupon is already being used for another order.");
  if (coupon.status !== "active" && !(coupon.status === "reserved" && coupon.reservedOrderId === orderId)) invalid(coupon.status === "redeemed" ? "This coupon has already been redeemed." : "This coupon is not available.");
  if (coupon.isActive === false || (coupon.startsAt && new Date(coupon.startsAt) > now)) invalid("This coupon is not active yet.");
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= now) invalid("This coupon has expired.");
  if (coupon.minimumOrderAmount != null && subtotalMinor < minorUnits(coupon.minimumOrderAmount)) invalid("Your merchandise subtotal does not meet this coupon’s minimum order amount.");
  let discountMinor;
  if (coupon.discountType === "fixed") discountMinor = Math.min(minorUnits(coupon.discountValue), subtotalMinor);
  else if (coupon.discountType === "percentage" && coupon.discountValue > 0 && coupon.discountValue <= 100) discountMinor = Math.min(subtotalMinor, Math.round(subtotalMinor * coupon.discountValue / 100));
  else invalid("This coupon has an invalid discount.");
  if (!Number.isSafeInteger(discountMinor) || discountMinor <= 0) invalid("This coupon cannot be applied to this order.");
  return { couponId: String(coupon._id), code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue, minimumOrderAmount: coupon.minimumOrderAmount ?? null, expiresAt: coupon.expiresAt || null, discountAmount: discountMinor / 100, discountAmountMinor: discountMinor };
}

export function validateCouponCode(value) {
  const code = normalizeCouponCode(value);
  if (value !== undefined && (typeof value !== "string" || value.length > 80)) throw new CheckoutError("Enter a valid coupon code.");
  if (code && !/^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(code)) throw new CheckoutError("Enter a valid coupon code.");
  return code;
}
