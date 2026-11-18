import { NextResponse } from "next/server";
import { requireActiveAdmin } from "@/lib/admin-request";
import { loginIsLimited, passwordMatches, recordFailedLogin, validPassword } from "@/lib/admin-auth";
import { requireBrowserOrigin, readCheckoutJson, limitCheckout } from "@/lib/checkout-security";
import { CheckoutError } from "@/lib/payment-core";
import Admin from "@/models/Admin";
import Order from "@/models/Order";
import Coupon from "@/models/Coupon";
import { reconciliationInput } from "@/lib/payment-reconciliation";
import { recordPaymentObservation } from "@/lib/payment-recording";
import { scheduleOrderEmails } from "@/lib/email/after-response";
import { requirePaymentStorage } from "@/lib/payment-storage";
import { finalizeCouponAfterPayment, releaseTerminalCouponReservation } from "@/lib/coupon-lifecycle";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  try {
    requireBrowserOrigin(request);
    const actor = await requireActiveAdmin(request);
    if (!actor) return json({ message: "Please sign in again." }, 401);
    await limitCheckout(`reconcile:${actor.admin._id}`, 8, 600);
    const body = await readCheckoutJson(request);
    if (!body || typeof body.orderId !== "string" || !/^CP[A-F0-9]{32}$/.test(body.orderId) || !validPassword(body.password)) throw new CheckoutError("Enter your current password and select a valid order.");
    const limited = await loginIsLimited(request);
    if (limited.limited) throw new CheckoutError("Too many password attempts. Try again later.", 429);
    const admin = await Admin.findOne({ _id: actor.admin._id, active: true }).select("+passwordHash").lean();
    if (!admin || !await passwordMatches(body.password, admin.passwordHash)) {
      await recordFailedLogin(request);
      throw new CheckoutError("Current admin password is incorrect.", 403);
    }
    await requirePaymentStorage(Order, true);
    const order = await Order.findOne({ orderId: body.orderId, checkoutVersion: 2 }).select("+paymentMerchant").lean();
    if (order?.channel === "whatsapp") throw new CheckoutError("Use the WhatsApp payment confirmation action for this order.", 409);
    if (!order) throw new CheckoutError("Order not found.", 404);
    const { observation, audit } = reconciliationInput(body, order, { id: String(admin._id), name: admin.displayName || admin.username });
    const result = await recordPaymentObservation(Order, order.orderId, observation, audit);
    if (result.order.paymentStatus === "paid") await finalizeCouponAfterPayment(Coupon, Order, result.order);
    if (["failed", "cancelled"].includes(result.order.paymentStatus)) await releaseTerminalCouponReservation(Coupon, Order, order.orderId);
    scheduleOrderEmails(order.orderId, result.emailKeys);
    const refreshed = await Order.findById(order._id).lean();
    return json({ order: refreshed });
  } catch (error) {
    if (!(error instanceof CheckoutError)) console.error("payment.manual_reconciliation.failed", { name: error.name });
    return json({ message: error instanceof CheckoutError ? error.message : "Unable to save the investigation. Refresh the order before retrying." }, error.status || 503);
  }
}
