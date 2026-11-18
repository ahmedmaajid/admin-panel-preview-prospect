import Order from "../models/Order.js";
import { CheckoutError } from "./payment-core.js";
import { normalizeCustomerEmail } from "./coupon.js";

const activeWindow = (now) => ({
  $and: [
    { $or: [{ startsAt: null }, { startsAt: { $exists: false } }, { startsAt: { $lte: now } }] },
    { $or: [{ expiresAt: null }, { expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }] },
  ],
});

export async function reserveCoupon(CouponModel, coupon, { orderId, email, expiresAt, now = new Date(), OrderModel = Order }) {
  if (!coupon?.couponId || typeof orderId !== "string" || !orderId || !(expiresAt instanceof Date)) throw new CheckoutError("This coupon could not be reserved. Please retry.", 409);
  await releaseCouponIfStale(CouponModel, coupon.couponId, now, OrderModel);
  const emailNormalized = normalizeCustomerEmail(email);
  const reserved = await CouponModel.findOneAndUpdate({
    _id: coupon.couponId,
    normalizedCode: coupon.code,
    normalizedEmail: emailNormalized,
    isActive: true,
    ...activeWindow(now),
    $or: [{ status: "active" }, { status: "reserved", reservedOrderId: orderId }],
  }, { $set: { status: "reserved", reservedOrderId: orderId, reservationExpiresAt: expiresAt } }, { returnDocument: "after" }).lean();
  if (!reserved) throw new CheckoutError("This coupon is already being used or is no longer available. Please recheck it.", 409);
  return reserved;
}

export async function releaseCouponIfStale(CouponModel, couponId, now = new Date(), OrderModel = Order) {
  const coupon = await CouponModel.findOne({ _id: couponId, status: "reserved" }).select("reservedOrderId").lean();
  return coupon?.reservedOrderId ? releaseTerminalCouponReservation(CouponModel, OrderModel, coupon.reservedOrderId, now) : false;
}

export async function redeemCouponForOrder(CouponModel, order, at = new Date()) {
  if (!order?.coupon?.couponId) return true;
  const result = await CouponModel.updateOne({ _id: order.coupon.couponId, status: "reserved", reservedOrderId: order.orderId }, {
    $set: { status: "redeemed", redeemedAt: at, redeemedOrderId: order._id, isActive: false },
    $unset: { reservedOrderId: 1, reservationExpiresAt: 1 },
  });
  if (result.modifiedCount) return true;
  return Boolean(await CouponModel.exists({ _id: order.coupon.couponId, status: "redeemed", redeemedOrderId: order._id }));
}

export async function finalizeCouponAfterPayment(CouponModel, OrderModel, order) {
  if (!order?.coupon?.couponId) return true;
  const capture = (order.paymentTransactions || []).some(transaction => transaction.state === "paid" && transaction.paymentId && transaction.paymentId !== "0" && transaction.amountMinor === order.totalMinor && transaction.currency === order.currency && ["payhere_notify", "manual_dashboard"].includes(transaction.source));
  if (order.paymentStatus !== "paid" || order.captureVerified !== true || order.paymentReview || !capture) return false;
  if (await redeemCouponForOrder(CouponModel, order)) return true;
  await OrderModel.updateOne({ _id: order._id, paymentStatus: "paid" }, { $set: { paymentReview: true }, $addToSet: { paymentReviewReasons: "The assigned coupon reservation could not be finalized after payment. Verify the coupon and order before fulfilment." } });
  return false;
}

export async function releaseCouponForOrder(CouponModel, order, { allowBeforeExpiry = false, now = new Date() } = {}) {
  if (!order?.coupon?.couponId) return false;
  const filter = { _id: order.coupon.couponId, status: "reserved", reservedOrderId: order.orderId };
  if (!allowBeforeExpiry) filter.reservationExpiresAt = { $lte: now };
  const set = { status: "active", isActive: true };
  if (order.coupon?.expiresAt && new Date(order.coupon.expiresAt) <= now) { set.status = "expired"; set.isActive = false; }
  const result = await CouponModel.updateOne(filter, { $set: set, $unset: { reservedOrderId: 1, reservationExpiresAt: 1 } });
  return Boolean(result.modifiedCount);
}

// Expiration alone must never release a code while a PayHere attempt can still
// settle. First inspect the order, then use its quote expiry as a compare-and-set
// token so a concurrent payment retry cannot race the release.
export async function releaseTerminalCouponReservation(CouponModel, OrderModel, orderId, now = new Date()) {
  const coupon = await CouponModel.findOne({ status: "reserved", reservedOrderId: orderId }).lean();
  if (!coupon) return false;
  const order = await OrderModel.findOne({ orderId }).select("orderId status paymentStatus paymentStartedAt paymentExpiresAt coupon").lean();
  const cancelled = order?.status === "cancelled";
  const failed = order && ["failed", "cancelled"].includes(order.paymentStatus);
  const abandoned = order && order.paymentStatus === "unpaid" && !order.paymentStartedAt && order.paymentExpiresAt && new Date(order.paymentExpiresAt) <= now;
  const missingExpired = !order && coupon.reservationExpiresAt && new Date(coupon.reservationExpiresAt) <= now;
  if (!cancelled && !failed && !abandoned && !missingExpired) return false;
  // The reservation timestamp in this update is a compare-and-set token. If a
  // retry has renewed it since the order read, this release will match nothing.
  const set = coupon.expiresAt && new Date(coupon.expiresAt) <= now ? { status: "expired", isActive: false } : { status: "active", isActive: true };
  const result = await CouponModel.updateOne({ _id: coupon._id, status: "reserved", reservedOrderId: orderId, reservationExpiresAt: coupon.reservationExpiresAt }, { $set: set, $unset: { reservedOrderId: 1, reservationExpiresAt: 1 } });
  return Boolean(result.modifiedCount);
}

