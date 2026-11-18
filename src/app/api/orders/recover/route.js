import { NextResponse } from "next/server";
import Order from "@/models/Order";
import Coupon from "@/models/Coupon";
import { privateOrder, receiptFor } from "@/lib/order-access";
import { requireBrowserOrigin, requireOwner, readCheckoutJson, limitCheckout } from "@/lib/checkout-security";
import { CheckoutError, paymentConfig } from "@/lib/payment-core";
import { canPreparePayment, canRetryUnknown, attemptsFor } from "@/lib/payment-attempts";
import { priceCheckout } from "@/lib/checkout-pricing";
import { requirePaymentStorage, paymentRevisionFilter } from "@/lib/payment-storage";
import { reserveCoupon, releaseCouponForOrder } from "@/lib/coupon-lifecycle";

const reply = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  try {
    requireBrowserOrigin(request);
    await limitCheckout(`recover:${requireOwner(request)}`, 8, 600);
    const body = await readCheckoutJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !["orderId", "action", "retryOf", "acceptDuplicateRisk"].includes(key)) || !["prepare", "new-purchase"].includes(body.action)) throw new CheckoutError("Invalid recovery request.");
    const owned = await privateOrder(request, body.orderId);
    if (owned.channel === "whatsapp") {
      if (body.action !== "new-purchase") throw new CheckoutError("This order is already confirmed. Contact Colour Press about payment or changes.", 409);
      await Order.updateOne({ _id: owned._id, channel: "whatsapp" }, { $unset: { activeCheckoutKey: 1 } });
      return reply({ ready: true });
    }
    await requirePaymentStorage(Order, true);
    const order = await Order.findById(owned._id).select("+checkoutInput").lean();
    const finalPaid = ["paid", "refunded"].includes(order.paymentStatus) && !order.paymentReview;
    const terminal = ["failed", "cancelled"].includes(order.paymentStatus) && canPreparePayment(order);
    const expiredUnstarted = order.paymentStatus === "unpaid" && !order.paymentStartedAt && new Date(order.paymentExpiresAt) <= new Date();
    if (body.action === "new-purchase") {
      if (!finalPaid && !terminal && !expiredUnstarted) throw new CheckoutError("Resolve this payment before creating another purchase.", 409);
      const result = await Order.updateOne({ _id: order._id, updatedAt: order.updatedAt, paymentStatus: order.paymentStatus, paymentReview: false }, { $unset: { activeCheckoutKey: 1 } });
      if (!result.matchedCount) throw new CheckoutError("The payment changed. Refresh its status.", 409);
      if (order.status === "cancelled" || terminal || expiredUnstarted) await releaseCouponForOrder(Coupon, order, { allowBeforeExpiry: true });
      return reply({ ready: true });
    }
    const unknownRetry = canRetryUnknown(order, body);
    if (!canPreparePayment(order) && !unknownRetry) throw new CheckoutError("Check the latest payment status and acknowledge an uncertain payment before retrying. Payments under investigation require support.", 409);
    const config = paymentConfig();
    if (order.paymentMode !== config.mode) throw new CheckoutError("This checkout belongs to a different payment environment.", 409);
    const quote = order.checkoutInput ? await priceCheckout(order.checkoutInput, requireOwner(request), { couponOrderId: order.orderId }) : null;
    if (!quote && new Date(order.paymentExpiresAt) <= new Date()) throw new CheckoutError("This older checkout needs a fresh order. Your checkout form remains saved.", 409);
    if ((quote?.totalMinor || order.totalMinor) > config.maxMinor) throw new CheckoutError("This order exceeds the online payment limit.");
    const paymentExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    if (quote?.coupon) await reserveCoupon(Coupon, quote.coupon, { orderId: order.orderId, email: order.customer.email, expiresAt: paymentExpiresAt });
    const changes = {
      ...(quote ? { ...quote, subtotal: quote.subtotalMinor / 100, total: quote.totalMinor / 100, "fulfilment.fee": quote.feeMinor / 100 } : {}),
      paymentStatus: unknownRetry ? "pending" : "unpaid", paymentAttempts: attemptsFor(order), paymentExpiresAt, quoteVersion: (order.quoteVersion || 1) + 1,
    };
    const updated = await Order.findOneAndUpdate({ _id: order._id, updatedAt: order.updatedAt, ...paymentRevisionFilter(order), paymentStatus: order.paymentStatus, paymentReview: false }, { $set: changes, $inc: { paymentRevision: 1 } }, { returnDocument: "after" }).lean();
    if (!updated) throw new CheckoutError("The payment changed. Refresh before trying again.", 409);
    return reply({ order: receiptFor(updated) });
  } catch (error) {
    return reply({ message: error instanceof CheckoutError ? error.message : "Unable to prepare payment. Please check this order." }, error.status || 503);
  }
}
