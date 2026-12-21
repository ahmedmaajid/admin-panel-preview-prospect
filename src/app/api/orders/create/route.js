import { randomUUID, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Coupon from "@/models/Coupon";
import { validateOrderInput } from "@/lib/checkout-validation";
import { priceCheckout } from "@/lib/checkout-pricing";
import { CheckoutError, paymentConfig } from "@/lib/payment-core";
import { requireBrowserOrigin, requireOwner, readCheckoutJson, limitCheckout, requestNetwork } from "@/lib/checkout-security";
import { nextOrderReference } from "@/lib/order-reference";
import { checkoutIdentity, resemblesPurchase } from "@/lib/checkout-identity";
import { currentDeliveryEstimate } from "@/lib/delivery-estimate";
import { emailEvent } from "@/lib/email/events";
import { scheduleOrderEmails } from "@/lib/email/after-response";
import { whatsappOrderHref } from "@/lib/whatsapp-order";
import { site } from "@/lib/site";
import { reserveCoupon, redeemCouponForOrder, releaseCouponForOrder } from "@/lib/coupon-lifecycle";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request) {
  let couponReservation = null;
  try {
    requireBrowserOrigin(request);
    const ownerHash = requireOwner(request);
    const key = request.headers.get("idempotency-key");
    const afterOrderId = request.headers.get("new-purchase-after") || "";
    if (afterOrderId && !/^CP[A-F0-9]{32}$/.test(afterOrderId)) throw new CheckoutError("Invalid previous order reference.");
    if (!/^[a-f0-9-]{36}$/i.test(key || "")) throw new CheckoutError("A checkout retry key is required.");
    await limitCheckout(`create-owner:${ownerHash}`, 20, 600);
    await limitCheckout(`create-network:${requestNetwork(request)}`, 100, 600);
    const body = validateOrderInput(await readCheckoutJson(request));
    const whatsapp = body.paymentMethod === "whatsapp";
    if (process.env.CHECKOUT_MAINTENANCE === "true") throw new CheckoutError("Checkout is temporarily paused. Please try again in a little while, or contact Colour Press if you need help with your order.", 503);
    const config = whatsapp ? { mode: "live", maxMinor: 100000000, merchantId: undefined } : paymentConfig();
    const { requestHash, idempotencyHash, activeCheckoutKey } = checkoutIdentity(body, ownerHash, config.mode, key, afterOrderId);
    await connectDB();
    await Order.init();
    const indexes = await Order.collection.indexes();
    const requiredIndexes = [
      ["idempotencyHash", (index) => index.key.idempotencyHash === 1],
      ["activeCheckoutKey", (index) => index.key.activeCheckoutKey === 1],
    ];
    // PayHere is not involved in WhatsApp checkout. Keep its payment
    // uniqueness safeguards conditional so WhatsApp orders do not depend on
    // PayHere database setup, while retaining them when PayHere is enabled.
    if (!whatsapp) {
      requiredIndexes.push(
        ["paymentId", (index) => index.key.paymentMode === 1 && index.key.paymentId === 1],
        ["paymentTransactionId", (index) => index.key.paymentMode === 1 && index.key["paymentTransactions.paymentId"] === 1],
      );
    }
    if (requiredIndexes.some(([, matches]) => !indexes.some((index) => index.unique && matches(index)))) {
      throw new CheckoutError("We could not complete checkout right now. Your bag is still here; please wait a moment and try again.", 503);
    }
    if (afterOrderId && !await Order.exists({ orderId: afterOrderId, ownerHash, paymentMode: config.mode, checkoutVersion: 2 })) throw new CheckoutError("We could not find the previous order in this browser. Return to your bag and start checkout again, or contact Colour Press for help.", 404);
    const previous = await Order.findOne({ $or: [{ idempotencyHash }, { activeCheckoutKey }] }).select("+requestHash +idempotencyHash").lean();
    const choice = (order) => json({ code: "PREVIOUS_PURCHASE", previousOrder: { orderId: order.orderId, orderReference: order.orderReference || order.orderId, paymentStatus: order.paymentStatus } }, 409);
    const respond = async (order, resumeExisting = false) => {
      if (!resumeExisting && order.requestHash !== requestHash) throw new CheckoutError("Your bag changed during checkout. Return to your bag, review the items, and start checkout again.", 409);
      if (order.channel === "whatsapp" && order.coupon?.couponId && !await redeemCouponForOrder(Coupon, order)) throw new CheckoutError("The coupon reservation needs review. Please contact Colour Press before retrying.", 409);
      if (order.channel === "whatsapp") scheduleOrderEmails(order.orderId, (order.emailEvents || []).filter(e => e.state === "pending").map(e => e.key));
      return json({ orderId: order.orderId, orderReference: order.orderReference || order.orderId, totalMinor: order.totalMinor, quoteVersion: order.quoteVersion || 1, paymentStatus: order.paymentStatus, paymentStartedAt: order.paymentStartedAt || null, resumeExisting,
        ...(order.channel === "whatsapp" ? { channel: "whatsapp", trackingId: order.trackingId, whatsappUrl: whatsappOrderHref(order, { phone: site.contact.whatsapp, base: site.url }) } : {}) });
    };
    if (previous) return previous.paymentStartedAt && previous.idempotencyHash !== idempotencyHash ? choice(previous) : await respond(previous);
    if (!afterOrderId && !whatsapp) {
      const recent = await Order.find({ ownerHash, paymentMode: config.mode, checkoutVersion: 2, paymentStartedAt: { $exists: true } }).sort({ createdAt: -1 }).limit(30).select("+requestHash +checkoutInput").lean();
      const similar = recent.find((order) => resemblesPurchase(body, order, requestHash));
      if (similar) return choice(similar);
    }
    const orderId = `CP${randomUUID().replaceAll("-", "").toUpperCase()}`;
    const paymentExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    const quote = await priceCheckout(body, ownerHash, { couponOrderId: orderId });
    if (whatsapp && body.acceptedTotalMinor !== quote.totalMinor) return json({ code: "PRICE_CHANGED", message: "The catalogue prices have changed. Review the updated total before confirming your order.", quote: { totalMinor: quote.totalMinor, items: quote.items.map(item => ({ unitMinor: item.unitMinor })), orderAddOns: quote.orderAddOns } }, 409);
    const deliveryEstimate = await currentDeliveryEstimate();
    if (quote.totalMinor > config.maxMinor) throw new CheckoutError("This order is above the online payment limit. Please contact Colour Press and we can help you complete it.");
    const addr = body.fulfilment.address;
    let saved;
    try {
      if (quote.coupon) {
        try {
          await reserveCoupon(Coupon, quote.coupon, { orderId, expiresAt: paymentExpiresAt });
          couponReservation = { orderId, coupon: { couponId: quote.coupon.couponId } };
        } catch (error) {
          const concurrent = await Order.findOne({ $or: [{ idempotencyHash }, { activeCheckoutKey }] }).select("+requestHash +idempotencyHash +checkoutInput").lean();
          if (concurrent && concurrent.requestHash === requestHash) return await respond(concurrent);
          throw error;
        }
      }
      const notifications = whatsapp ? ["placed", "admin_placed"].map(kind => emailEvent({ orderId, customer: body.customer }, kind)) : [];
      saved = await Order.create({
        orderId, orderReference: await nextOrderReference(), checkoutVersion: 2,
        ownerHash, idempotencyHash, requestHash, activeCheckoutKey, checkoutInput: body, quoteVersion: 1, currency: "LKR", paymentMode: config.mode, paymentMerchant: config.merchantId,
        ...quote, subtotal: quote.subtotalMinor / 100, total: quote.totalMinor / 100,
        fulfilment: { type: body.fulfilment.method, fee: quote.feeMinor / 100 },
        deliveryEstimate,
        emailEvents: notifications,
        customer: { name: `${body.customer.firstName} ${body.customer.lastName}`, email: body.customer.email,
          phone: body.customer.phone, company: body.customer.company, address: addr?.line1 || "",
          city: addr?.city || "", district: addr?.district || "", postalCode: addr?.postalCode || "", country: "LK", note: body.note },
        billingAddress: body.billingAddress || undefined, isGift: body.gift.isGift, giftMessage: body.gift.isGift ? body.gift.message : "",
        channel: whatsapp ? "whatsapp" : "payhere", paymentStatus: "unpaid",
        ...(whatsapp ? { status: "confirmed", trackingId: `CPTRK-${randomBytes(16).toString("hex").toUpperCase()}`, trackingActivatedAt: new Date(), statusEvents: [{ from: "pending", to: "confirmed", at: new Date(), reason: "Submitted by customer via WhatsApp checkout" }] } : { paymentExpiresAt }),
      });
      couponReservation = null;
    } catch (error) {
      if (error.code !== 11000) throw error;
      if (couponReservation) {
        await releaseCouponForOrder(Coupon, { orderId, ...couponReservation }, { allowBeforeExpiry: true });
        couponReservation = null;
      }
      saved = await Order.findOne({ $or: [{ idempotencyHash }, { activeCheckoutKey }] }).select("+requestHash").lean();
      if (!saved) throw error;
    }
    return await respond(saved);
  } catch (error) {
    if (couponReservation) {
      try { await releaseCouponForOrder(Coupon, { orderId: couponReservation.orderId, coupon: couponReservation.coupon }, { allowBeforeExpiry: true }); } catch { /* Keep the reserved code for safe reconciliation if cleanup fails. */ }
    }
    if (!(error instanceof CheckoutError)) console.error("checkout.create.failed", { name: error.name, code: error.code });
    return json({ message: error instanceof CheckoutError ? error.message : "We could not save your order. Please retry with the same checkout." }, error.status || 503);
  }
}
