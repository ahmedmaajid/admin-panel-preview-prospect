export function couponStatus(coupon, now = new Date()) {
  if (!coupon || !["active", "reserved", "redeemed", "expired", "cancelled"].includes(coupon.status)) {
    return "legacy";
  }
  if (coupon.status === "active" && coupon.expiresAt && new Date(coupon.expiresAt) <= now) {
    return "expired";
  }
  return coupon.status;
}
