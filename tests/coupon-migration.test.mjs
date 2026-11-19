import test from "node:test";
import assert from "node:assert/strict";
import { planCouponMigration } from "../src/lib/coupon-migration.js";

const oldCoupon = (patch = {}) => ({
  _id: "coupon-old-1",
  code: "CP-208474",
  discountType: "fixed",
  discountValue: 1000,
  minimumOrderAmount: 0,
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  ...patch,
});
const now = new Date("2026-11-19T00:00:00Z");

test("migrates available old coupons without changing their code, discount, or creation date", () => {
  const coupon = oldCoupon({ code: " welcome-10 " });
  const plan = planCouponMigration([coupon], [], now);
  assert.equal(plan.updates.length, 1);
  assert.equal(plan.updates[0].set.normalizedCode, "WELCOME-10");
  assert.equal(plan.updates[0].set.code, undefined);
  assert.equal(plan.updates[0].set.status, "active");
  assert.equal(plan.updates[0].set.isActive, true);
  assert.equal(plan.updates[0].set.discountValue, undefined);
  assert.equal(plan.updates[0].set.minimumOrderAmount, undefined);
  assert.equal(plan.updates[0].set.redeemedAt, null);
  assert.equal(coupon.code, " welcome-10 ");
  assert.equal(coupon.createdAt.toISOString(), "2026-01-01T00:00:00.000Z");
});

test("marks coupon redeemed when one reliable historical order used the code", () => {
  const coupon = oldCoupon();
  const order = { _id: "order-mongo-1", orderId: "CP-ORDER-1", channel: "payhere", paymentStatus: "paid", createdAt: new Date("2026-02-01T00:00:00Z"), coupon: { code: "cp-208474" } };
  const plan = planCouponMigration([coupon], [order], now);
  assert.equal(plan.updates[0].set.status, "redeemed");
  assert.equal(plan.updates[0].set.isActive, false);
  assert.equal(plan.updates[0].set.redeemedOrderId, order._id);
  assert.equal(plan.updates[0].set.redeemedAt.toISOString(), order.createdAt.toISOString());
});

test("uses verified capture for current PayHere orders and reports unverified history", () => {
  const coupon = oldCoupon();
  const order = { _id: "order-2", checkoutVersion: 2, channel: "payhere", paymentStatus: "paid", captureVerified: false, coupon: { code: coupon.code } };
  const plan = planCouponMigration([coupon], [order], now);
  assert.equal(plan.updates[0].set.status, "active");
  assert.equal(plan.review.length, 0);
  order.paymentReview = true;
  const reviewed = planCouponMigration([coupon], [order], now);
  assert.equal(reviewed.updates.length, 0);
  assert.match(reviewed.review[0].reason, /unresolved payment or review state/i);
});

test("keeps expired legacy coupons expired and reactivates unused manually disabled coupons", () => {
  const expired = oldCoupon({ _id: "expired", code: "EXPIRED", expiresAt: new Date("2026-01-01T00:00:00Z") });
  const disabled = oldCoupon({ _id: "disabled", code: "DISABLED", isActive: false });
  const plan = planCouponMigration([expired, disabled], [], now);
  assert.deepEqual(plan.updates.map(item => item.set.status), ["expired", "active"]);
  assert.deepEqual(plan.updates.map(item => item.set.isActive), [false, true]);
});

test("leaves coupons with unresolved PayHere attempts untouched for manual review", () => {
  const coupon = oldCoupon();
  const order = { _id: "pending-order", channel: "payhere", paymentStatus: "pending", paymentStartedAt: now, coupon: { code: coupon.code } };
  const plan = planCouponMigration([coupon], [order], now);
  assert.equal(plan.updates.length, 0);
  assert.match(plan.review[0].reason, /unresolved payment/i);
});

test("skips normalized code collisions and preserves existing valid coupons", () => {
  const first = oldCoupon({ _id: "first", code: "save10" });
  const second = oldCoupon({ _id: "second", code: "SAVE10" });
  const current = { _id: "new", code: "READY", normalizedCode: "READY", customerName: "", customerPhone: "", discountType: "fixed", discountValue: 500, minimumOrderAmount: null, startsAt: null, expiresAt: null, isActive: true, status: "active", redeemedAt: null, redeemedOrderId: null, reservedOrderId: null, reservationExpiresAt: null };
  const plan = planCouponMigration([first, second, current], [], now);
  assert.equal(plan.updates.length, 0);
  assert.equal(plan.review.length, 2);
  assert.equal(plan.counts.unchanged, 1);
});

test("keeps reservation data intact and repairs the isActive mirror from status", () => {
  const reserved = {
    _id: "reserved",
    code: "HELD10",
    normalizedCode: "HELD10",
    discountType: "fixed",
    discountValue: 100,
    status: "reserved",
    isActive: false,
    reservedOrderId: "order-held",
    reservationExpiresAt: new Date("2026-11-20T00:00:00Z"),
  };
  const plan = planCouponMigration([reserved], [], now);
  assert.equal(plan.updates.length, 1);
  assert.equal(plan.updates[0].set.status, undefined);
  assert.equal(plan.updates[0].set.isActive, true);
  assert.equal(plan.updates[0].set.reservedOrderId, undefined);
});

test("migration plan is idempotent after applying its updates", () => {
  const coupon = oldCoupon();
  const first = planCouponMigration([coupon], [], now);
  const migrated = { ...coupon, ...first.updates[0].set };
  const second = planCouponMigration([migrated], [], now);
  assert.equal(second.updates.length, 0);
  assert.equal(second.review.length, 0);
});
