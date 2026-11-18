import { NextResponse } from "next/server";
import Order from "@/models/Order";
import { privateOrder } from "@/lib/order-access";
import { requireBrowserOrigin, requireOwner, readCheckoutJson, limitCheckout } from "@/lib/checkout-security";
import { CheckoutError, paymentConfig, formatAmount, paymentHash } from "@/lib/payment-core";
import { attemptsFor, nextPaymentAttempt, gatewayItems, quoteMatches, paymentStartCondition } from "@/lib/payment-attempts";
import { requirePaymentStorage } from "@/lib/payment-storage";
import Coupon from "@/models/Coupon";

export async function POST(request) {
  try {
    requireBrowserOrigin(request);
    const config = paymentConfig();
    if (request.headers.get("origin") !== config.base) throw new CheckoutError(`Open checkout at ${config.base} to continue securely.`);
    await limitCheckout(`start:${requireOwner(request)}`, 10, 600);
    const body = await readCheckoutJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !["orderId", "acceptedTotalMinor", "quoteVersion", "retryOf", "acceptDuplicateRisk"].includes(key)) || !Number.isSafeInteger(body.acceptedTotalMinor) || !Number.isInteger(body.quoteVersion)) throw new CheckoutError("Confirm the current order price before paying.");
    const order = await privateOrder(request, body.orderId);
    if (order.channel === "whatsapp") throw new CheckoutError("This order uses payment arranged through WhatsApp.", 409);
    await requirePaymentStorage(Order, true);
    if (order.coupon?.couponId && !await Coupon.exists({ _id: order.coupon.couponId, status: "reserved", reservedOrderId: order.orderId, reservationExpiresAt: { $gt: new Date() } })) throw new CheckoutError("This coupon reservation has expired. Reopen checkout to refresh the order before paying.", 409);
    if (order.paymentMode !== config.mode || order.paymentMerchant !== config.merchantId || order.totalMinor > config.maxMinor) throw new CheckoutError("This checkout is unavailable. Contact Colour Press.", 409);
    if (!quoteMatches(order, body)) return NextResponse.json({ message: "The order price changed. Please review it before paying.", code: "QUOTE_CHANGED" }, { status: 409, headers: { "Cache-Control": "no-store" } });
    const attempt = nextPaymentAttempt(order, new Date(), body);
    const amount = formatAmount(attempt.amountMinor);
    const [firstName, ...last] = order.customer.name.split(" ");
    const fields = {
      merchant_id: config.merchantId, order_id: attempt.reference, amount, currency: attempt.currency,
      return_url: `${config.base}/checkout/confirmed?order=${order.orderId}`, cancel_url: `${config.base}/checkout/confirmed?order=${order.orderId}`, notify_url: `${config.base}/api/payments/payhere/notify`,
      first_name: firstName, last_name: last.join(" ") || firstName, email: order.customer.email, phone: order.customer.phone,
      address: order.customer.address || order.billingAddress?.line1 || "Collection", city: order.customer.city || order.billingAddress?.city || "Collection", country: "Sri Lanka",
      ...gatewayItems(order), custom_2: attempt.reference,
      hash: paymentHash(config.merchantId, attempt.reference, amount, attempt.currency, config.secret), sandbox: config.mode === "sandbox",
    };
    const started = await Order.findOneAndUpdate(paymentStartCondition(order),
      { $set: { paymentStartedAt: attempt.startedAt, paymentStatus: "pending", paymentAttempts: [...attemptsFor(order), attempt] }, $unset: { paymentOwnerKey: 1 }, $inc: { paymentRevision: 1 }, ...(body.acceptDuplicateRisk === true ? { $push: { paymentEvents: { key: `retry-ack:${attempt.reference}`, code: "unknown_retry_acknowledged", source: "customer", attemptReference: body.retryOf, receivedAt: attempt.startedAt } } } : {}) });
    if (!started) return NextResponse.json({ message: "The payment changed. Check its status before trying again.", code: "PAYMENT_ALREADY_STARTED" }, { status: 409, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ action: config.action, fields }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error.code === 11000) return NextResponse.json({ message: "This payment attempt already exists. Refresh this order's payment status.", code: "PAYMENT_ALREADY_STARTED" }, { status: 409, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ message: error instanceof CheckoutError ? error.message : "Unable to open payment. Check your order before retrying." }, { status: error.status || 503, headers: { "Cache-Control": "no-store" } });
  }
}
