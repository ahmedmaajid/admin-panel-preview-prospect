import test from "node:test";
import assert from "node:assert/strict";
import { reserveCoupon, redeemCouponForOrder, releaseCouponForOrder, releaseTerminalCouponReservation } from "../src/lib/coupon-lifecycle.js";

function repositories(extraOrder = {}) {
  const state = { coupon: { _id: "coupon-a", code: "SARAH10", normalizedCode: "SARAH10", normalizedEmail: "sarah@example.com", isActive: true, status: "active", expiresAt: null, startsAt: null }, order: { orderId: "order-a", _id: "mongo-order-a", paymentStatus: "unpaid", status: "pending", ...extraOrder } };
  const matches = (query) => {
    const coupon = state.coupon;
    if (!coupon || (query._id && query._id !== coupon._id) || (query.status && query.status !== coupon.status) || (query.redeemedOrderId && query.redeemedOrderId !== coupon.redeemedOrderId)) return false;
    if (query.normalizedCode && query.normalizedCode !== coupon.normalizedCode) return false;
    if (query.normalizedEmail && query.normalizedEmail !== coupon.normalizedEmail) return false;
    if (query.isActive !== undefined && query.isActive !== coupon.isActive) return false;
    if (query.reservedOrderId && query.reservedOrderId !== coupon.reservedOrderId) return false;
    if (query.reservationExpiresAt instanceof Date && +query.reservationExpiresAt !== +coupon.reservationExpiresAt) return false;
    if (query.$or && !query.$or.some(option => option.status === coupon.status && (!option.reservedOrderId || option.reservedOrderId === coupon.reservedOrderId))) return false;
    if (coupon.startsAt && new Date(coupon.startsAt) > new Date("2030-01-01T00:00:00Z")) return false;
    if (coupon.expiresAt && new Date(coupon.expiresAt) <= new Date("2030-01-01T00:00:00Z")) return false;
    return true;
  };
  const chain = query => ({ select() { return this; }, lean: async () => matches(query) ? { ...state.coupon } : null });
  const Coupon = {
    findOne: query => chain(query),
    findOneAndUpdate: (query, update) => ({ lean: async () => { if (!matches(query)) return null; Object.assign(state.coupon, update.$set || {}); for (const key of Object.keys(update.$unset || {})) delete state.coupon[key]; return { ...state.coupon }; } }),
    updateOne: async (query, update) => { if (!matches(query)) return { modifiedCount: 0 }; Object.assign(state.coupon, update.$set || {}); for (const key of Object.keys(update.$unset || {})) delete state.coupon[key]; return { modifiedCount: 1 }; },
    exists: async query => matches(query),
  };
  const Order = { findOne: query => ({ select() { return this; }, lean: async () => query.orderId === state.order.orderId ? { ...state.order } : null }) };
  return { state, Coupon, Order };
}

const couponSnapshot = { couponId: "coupon-a", code: "SARAH10" };
const expiration = new Date("2030-01-01T00:30:00Z");

test("one coupon is atomically reserved for only one order, while separate coupons remain independent", async () => {
  const a = repositories();
  const results = await Promise.allSettled([
    reserveCoupon(a.Coupon, couponSnapshot, { orderId: "order-a", email: "SARAH@example.com", expiresAt: expiration, now: new Date("2030-01-01T00:00:00Z"), OrderModel: a.Order }),
    reserveCoupon(a.Coupon, couponSnapshot, { orderId: "order-b", email: "sarah@example.com", expiresAt: expiration, now: new Date("2030-01-01T00:00:00Z"), OrderModel: a.Order }),
  ]);
  assert.equal(results.filter(item => item.status === "fulfilled").length, 1);
  assert.equal(a.state.coupon.status, "reserved");

  const b = repositories(); b.state.coupon._id = "coupon-b"; b.state.coupon.code = "SARAH500"; b.state.coupon.normalizedCode = "SARAH500";
  await reserveCoupon(a.Coupon, couponSnapshot, { orderId: "order-a", email: "sarah@example.com", expiresAt: expiration, now: new Date("2030-01-01T00:00:00Z"), OrderModel: a.Order });
  await reserveCoupon(b.Coupon, { couponId: "coupon-b", code: "SARAH500" }, { orderId: "order-c", email: "sarah@example.com", expiresAt: expiration, now: new Date("2030-01-01T00:00:00Z"), OrderModel: b.Order });
  assert.equal(b.state.coupon.status, "reserved");
});

test("redemption is idempotent and links the individual coupon to the order", async () => {
  const { state, Coupon, Order } = repositories();
  await reserveCoupon(Coupon, couponSnapshot, { orderId: "order-a", email: "sarah@example.com", expiresAt: expiration, now: new Date("2030-01-01T00:00:00Z"), OrderModel: Order });
  const order = { ...state.order, coupon: { couponId: "coupon-a" } };
  assert.equal(await redeemCouponForOrder(Coupon, order, new Date("2030-01-01T00:05:00Z")), true);
  assert.equal(await redeemCouponForOrder(Coupon, order, new Date("2030-01-01T00:06:00Z")), true);
  assert.equal(state.coupon.status, "redeemed");
  assert.equal(state.coupon.redeemedOrderId, "mongo-order-a");
});

test("expired reservations release only after their order is terminal or safely abandoned", async () => {
  const failed = repositories({ paymentStatus: "failed", paymentExpiresAt: expiration });
  failed.state.coupon.status = "reserved"; failed.state.coupon.reservedOrderId = "order-a"; failed.state.coupon.reservationExpiresAt = expiration;
  assert.equal(await releaseTerminalCouponReservation(failed.Coupon, failed.Order, "order-a", new Date("2030-01-01T00:05:00Z")), true);
  assert.equal(failed.state.coupon.status, "active");

  const pending = repositories({ paymentStatus: "pending", paymentStartedAt: new Date("2030-01-01T00:01:00Z"), paymentExpiresAt: expiration });
  pending.state.coupon.status = "reserved"; pending.state.coupon.reservedOrderId = "order-a"; pending.state.coupon.reservationExpiresAt = expiration;
  assert.equal(await releaseTerminalCouponReservation(pending.Coupon, pending.Order, "order-a", new Date("2030-01-01T01:00:00Z")), false);
  assert.equal(pending.state.coupon.status, "reserved");

  const cancelled = repositories();
  cancelled.state.coupon.status = "reserved"; cancelled.state.coupon.reservedOrderId = "order-a"; cancelled.state.coupon.reservationExpiresAt = expiration;
  assert.equal(await releaseCouponForOrder(cancelled.Coupon, { orderId: "order-a", coupon: { couponId: "coupon-a" } }, { allowBeforeExpiry: true }), true);
  assert.equal(cancelled.state.coupon.status, "active");
});
