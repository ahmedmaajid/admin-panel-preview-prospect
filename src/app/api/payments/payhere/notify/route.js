import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Coupon from "@/models/Coupon";
import { boundedText } from "@/lib/checkout-security";
import { CheckoutError, paymentConfig, verifyNotification, minorUnits } from "@/lib/payment-core";
import { validGatewayReference, notificationStatus } from "@/lib/payment-attempts";
import { recordPaymentObservation } from "@/lib/payment-recording";
import { scheduleOrderEmails } from "@/lib/email/after-response";
import { finalizeCouponAfterPayment, releaseTerminalCouponReservation } from "@/lib/coupon-lifecycle";
import { deductPaidOrderStock } from "@/lib/inventory";

const reply = (message, status = 200) => NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });

// Signed server callback: no browser Origin or owner-cookie requirement.
export async function POST(request) {
  try {
    if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return reply("Form data required.", 415);
    const params = new URLSearchParams(await boundedText(request, 16 * 1024));
    if ([...params.keys()].some((key) => params.getAll(key).length !== 1)) return reply("Duplicate fields.", 400);
    const fields = Object.fromEntries(params);
    const config = paymentConfig({ forNotification: true });
    if (!verifyNotification(fields, config)) return reply("Invalid signature.", 401);
    if (!validGatewayReference(fields.order_id) || !/^[a-zA-Z0-9_-]{1,100}$/.test(fields.payment_id || "") ||
      !["2", "0", "-1", "-2", "-3"].includes(fields.status_code) || !/^\d{1,9}\.\d{2}$/.test(fields.payhere_amount || "")) return reply("Invalid notification.", 400);
    await connectDB();
    const order = await Order.findOne({ checkoutVersion: 2, $or: [{ orderId: fields.order_id }, { "paymentAttempts.reference": fields.order_id }] }).select("orderId").lean();
    if (!order) return reply("Unknown order.", 404);
    const result = await recordPaymentObservation(Order, order.orderId, {
      attemptReference: fields.order_id, paymentId: fields.payment_id, amountMinor: minorUnits(fields.payhere_amount), currency: fields.payhere_currency,
      mode: config.mode, merchantId: fields.merchant_id, status: notificationStatus(fields),
      source: "payhere_notify", at: new Date(), method: fields.method,
    });
    const couponFinalized = result.order.paymentStatus !== "paid" || await finalizeCouponAfterPayment(Coupon, Order, result.order);
    let inventory = { ok: true };
    if (result.order.paymentStatus === "paid" && result.order.captureVerified && !result.order.paymentReview) {
      try { inventory = await deductPaidOrderStock(order.orderId); }
      catch {
        await Order.updateOne({ orderId: order.orderId }, { $set: { inventoryReview: true, inventoryReviewReason: "Stock deduction could not be completed automatically." } });
        inventory = { ok: false };
      }
    }
    if (["failed", "cancelled"].includes(result.order.paymentStatus)) await releaseTerminalCouponReservation(Coupon, Order, order.orderId);
    // Commit payment and email events before acknowledging PayHere. An interrupted
    // after-response send remains visible for an admin retry; no queue or cron.
    scheduleOrderEmails(order.orderId, result.emailKeys);
    return reply(result.mismatch || !couponFinalized ? "Payment requires investigation." : !inventory.ok ? "Payment recorded; stock needs checking before fulfilment." : "Recorded.", result.mismatch || !couponFinalized ? 400 : 200);
  } catch (error) {
    if (!(error instanceof CheckoutError)) console.error("payment.notification.failed", { name: error.name, code: error.code });
    return reply("Notification not recorded.", error.status || 503);
  }
}
