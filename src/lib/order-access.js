import Order from "@/models/Order";
import connectDB from "@/lib/mongodb";
import { requireOwner } from "./checkout-security.js";
import { CheckoutError } from "./payment-core.js";
import { attemptsFor, hasVerifiedPayment } from "./payment-attempts.js";

export async function privateOrder(request, orderId) {
  const ownerHash = requireOwner(request);
  if (!/^CP[A-F0-9]{32}$/.test(orderId || "")) throw new CheckoutError("Order not found.", 404);
  await connectDB();
  const order = await Order.findOne({ orderId, ownerHash, checkoutVersion: 2 }).select("+paymentMerchant").lean();
  if (!order) throw new CheckoutError("Order not found in this browser session.", 404);
  return order;
}
export function receiptFor(order) {
  return {
    orderId: order.orderId, orderReference: order.orderReference || order.orderId, trackingId: order.trackingId || null, placedAt: order.createdAt, status: order.status, paymentStatus: order.paymentStatus,
    totalMinor: order.totalMinor, quoteVersion: order.quoteVersion || 1,
    paymentAttempts: attemptsFor(order).map(({ reference, state }) => ({ reference, state })),
    paymentMode: order.paymentMode, paymentReview: order.paymentReview,
    paymentReceived: hasVerifiedPayment(order),
    paymentExpiresAt: order.paymentExpiresAt, paymentStartedAt: order.paymentStartedAt, recoveryStartedAt: order.recoveryStartedAt,
    total: order.totalMinor / 100, subtotal: order.subtotalMinor / 100, fulfilmentFee: order.feeMinor / 100,
    items: order.items.map(({ ownDesignUrl: _privateAsset, ...item }) => item),
    orderAddons: order.orderAddOns, customer: { name: order.customer.name, email: order.customer.email, phone: order.customer.phone },
    fulfilment: { method: order.fulfilment.type, label: order.fulfilment.type === "pickup" ? "Collection" : "Delivery",
      address: [order.customer.address, order.customer.city, order.customer.district, order.customer.postalCode].filter(Boolean).join(", ") },
    billingAddress: order.billingAddress ? [order.billingAddress.line1, order.billingAddress.city, order.billingAddress.district, order.billingAddress.postalCode].filter(Boolean).join(", ") : "",
    gift: order.isGift, giftMessage: order.giftMessage, note: order.customer.note,
    deliveryEstimate: order.deliveryEstimate || null,
  };
}
