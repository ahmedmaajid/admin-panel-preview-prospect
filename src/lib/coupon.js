import { CheckoutError, minorUnits } from "./payment-core.js";

export function normalizeCouponCode(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function parseCouponInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some(key => !["code", "discountType", "discountValue", "minimumOrderAmount", "startsAt", "expiresAt", "isActive"].includes(key))) return { error: "Invalid promo code details." };
  const code = normalizeCouponCode(body.code);
  if (!/^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(code)) return { error: "Use 2–40 letters, numbers, hyphens or underscores for the code." };
  if (!["fixed", "percentage"].includes(body.discountType)) return { error: "Choose a fixed amount or percentage discount." };
  const value = Number(body.discountValue);
  if (!Number.isFinite(value) || value <= 0 || (body.discountType === "fixed" && (!Number.isSafeInteger(value) || value > 10000000)) || (body.discountType === "percentage" && (value > 100 || Math.round(value * 100) !== value * 100))) return { error: body.discountType === "fixed" ? "Enter a fixed discount in whole rupees." : "Enter a percentage greater than 0 and at most 100, with up to two decimal places." };
  let minimumOrderAmount = null;
  if (body.minimumOrderAmount !== "" && body.minimumOrderAmount !== null && body.minimumOrderAmount !== undefined) {
    minimumOrderAmount = Number(body.minimumOrderAmount);
    if (!Number.isSafeInteger(minimumOrderAmount) || minimumOrderAmount < 0 || minimumOrderAmount > 100000000) return { error: "Minimum order amount must be a whole rupee amount." };
  }
  const parseDate = (value, name) => {
    if (!value) return { value: null };
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return { error: `Enter a valid ${name} date.` };
    return { value: date };
  };
  const starts = parseDate(body.startsAt, "start");
  const expires = parseDate(body.expiresAt, "expiry");
  if (starts.error || expires.error) return { error: starts.error || expires.error };
  if (starts.value && expires.value && starts.value >= expires.value) return { error: "Expiry must be after the start date." };
  if (typeof body.isActive !== "boolean") return { error: "Choose whether this promo code is active." };
  return { data: { code, discountType: body.discountType, discountValue: value, minimumOrderAmount, startsAt: starts.value, expiresAt: expires.value, isActive: body.isActive } };
}

export function calculateCouponDiscount(coupon, subtotalMinor, now = new Date()) {
  const invalid = (message) => { throw new CheckoutError(message, 400); };
  if (!coupon) invalid("This promo code is invalid.");
  if (!coupon || coupon.isActive !== true) invalid("This promo code is not active.");
  if (coupon.startsAt && new Date(coupon.startsAt) > now) invalid("This promo code is not active yet.");
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= now) invalid("This promo code has expired.");
  if (coupon.minimumOrderAmount != null && subtotalMinor < minorUnits(coupon.minimumOrderAmount)) invalid("Your merchandise subtotal does not meet this promo code’s minimum order amount.");
  let discountMinor;
  if (coupon.discountType === "fixed") discountMinor = Math.min(minorUnits(coupon.discountValue), subtotalMinor);
  else if (coupon.discountType === "percentage" && coupon.discountValue > 0 && coupon.discountValue <= 100) discountMinor = Math.min(subtotalMinor, Math.round(subtotalMinor * coupon.discountValue / 100));
  else invalid("This promo code has an invalid discount.");
  if (!Number.isSafeInteger(discountMinor) || discountMinor <= 0) invalid("This promo code cannot be applied to this order.");
  return { code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue, discountAmount: discountMinor / 100, discountAmountMinor: discountMinor };
}

export function validateCouponCode(value) {
  const code = normalizeCouponCode(value);
  if (value !== undefined && (typeof value !== "string" || value.length > 80)) throw new CheckoutError("Enter a valid promo code.");
  if (code && !/^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(code)) throw new CheckoutError("Enter a valid promo code.");
  return code;
}
