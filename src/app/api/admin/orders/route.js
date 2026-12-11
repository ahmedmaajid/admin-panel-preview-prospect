import { NextResponse } from "next/server";
import { requireActiveAdmin, isSameOrigin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import Coupon from "@/models/Coupon";
import { emailEvent } from "@/lib/email/events";
import { scheduleOrderEmails } from "@/lib/email/after-response";
import { ORDER_STATUSES, canTransitionOrder } from "@/lib/order-status";
import { readCheckoutJson, requireBrowserOrigin } from "@/lib/checkout-security";
import { financialAggregationStages, orderBalanceSettled, orderFinancials } from "@/lib/order-financials";
import { releaseCouponForOrder } from "@/lib/coupon-lifecycle";
import { deductPaidOrderStock } from "@/lib/inventory";

const STATUSES = ORDER_STATUSES;
// Sandbox fulfilment is only a local test and must never be enabled on a deployment.
const sandboxTesting = () => process.env.NODE_ENV === "development" && process.env.PAYHERE_MODE === "sandbox";
const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
  try {
    await connectDB();
    const params = request.nextUrl.searchParams;
    const query = String(params.get("q") || "").trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const status = String(params.get("status") || "");
    const filter = {};
    if (status && STATUSES.includes(status)) filter.status = status;
    if (query) filter.$or = [{ orderId: { $regex: query, $options: "i" } }, { orderReference: { $regex: query, $options: "i" } }, { trackingId: query.toUpperCase() }, { paymentId: query }, { "paymentTransactions.paymentId": query }, { "paymentAttempts.reference": query }, { "customer.name": { $regex: query, $options: "i" } }, { "customer.phone": { $regex: query, $options: "i" } }, { "customer.email": { $regex: query, $options: "i" } }];
    const payment = params.get("payment");
    if (["unpaid", "pending", "authorized", "paid", "failed", "cancelled", "refunded", "chargeback"].includes(payment)) filter.paymentStatus = payment;
    if (params.get("attention") === "review") filter.paymentReview = true;
    if (params.get("attention") === "capture") { filter.paymentStatus = "paid"; filter.captureVerified = { $ne: true }; }
    if (params.get("attention") === "stale") { filter.paymentStatus = { $in: ["pending", "authorized"] }; filter.paymentStartedAt = { $lte: new Date(Date.now() - 15 * 60 * 1000) }; }
    const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), 10000);
    const pageSize = 20;
    const [orders, count, [summary = { totalValue: 0, paidValue: 0, pendingValue: 0 }]] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
      Order.countDocuments(filter),
      Order.aggregate([
        { $match: filter },
        ...financialAggregationStages(),
      ]),
    ]);
    return json({ orders, count, summary, page, pageSize, statuses: STATUSES, sandboxTesting: sandboxTesting() });
  } catch { return json({ message: "Orders are unavailable right now." }, 503); }
}

export async function PATCH(request) {
  try { requireBrowserOrigin(request); } catch { return json({ message: "Request not allowed." }, 403); }
  const actor = await requireActiveAdmin(request);
  if (!isSameOrigin(request) || !actor) return json({ message: "Please sign in again." }, 401);
  let body;
  try { body = await readCheckoutJson(request); } catch { return json({ message: "Invalid request." }, 400); }
  if (body?.action === "mark-paid") {
    if (Object.keys(body).some(key => !["action", "orderId", "updatedAt", "confirmation", "note"].includes(key)) || body.confirmation !== "paid" || typeof body.orderId !== "string" || typeof body.updatedAt !== "string" || Number.isNaN(Date.parse(body.updatedAt)) || typeof body.note !== "string" || !body.note.trim() || body.note.length > 500) return json({ message: "Confirm receipt of payment and add a payment reference or note." }, 400);
    try {
      await connectDB();
      const current = await Order.findOne({ orderId: body.orderId }).lean();
      if (!current || current.channel !== "whatsapp") return json({ message: "Manual payment confirmation is only available for WhatsApp orders. PayHere updates automatically." }, 409);
      if (current.paymentStatus !== "unpaid" || current.status === "cancelled") return json({ message: "This order cannot be marked paid. Refresh its current status." }, 409);
      if (current.orderAdjustments?.length || current.paymentReview) return json({ message: "Use the balance confirmation in Order adjustments, or resolve the payment review first." }, 409);
      const at = new Date();
      const events = [emailEvent(current, "paid"), emailEvent(current, "admin_paid")];
      const order = await Order.findOneAndUpdate({ _id: current._id, updatedAt: new Date(body.updatedAt), paymentRevision: current.paymentRevision === undefined ? { $exists: false } : current.paymentRevision, channel: "whatsapp", paymentStatus: "unpaid", status: current.status }, {
        $set: { paymentStatus: "paid", paidAt: at, adminReceivedMinor: orderFinancials(current).totalMinor },
        $push: { manualPaymentEvents: { from: "unpaid", to: "paid", admin: String(actor.admin._id), at, note: body.note.trim(), amountMinor: orderFinancials(current).totalMinor }, emailEvents: { $each: events } },
        $inc: { paymentRevision: 1 },
      }, { returnDocument: "after" }).lean();
      if (!order) return json({ message: "The order changed. Refresh before updating." }, 409);
      let inventory;
      try { inventory = await deductPaidOrderStock(order.orderId); }
      catch {
        await Order.updateOne({ _id: order._id }, { $set: { inventoryReview: true, inventoryReviewReason: "Stock deduction could not be completed automatically." } });
        inventory = { ok: false };
      }
      scheduleOrderEmails(order.orderId, events.map(e => e.key));
      return json({ order: inventory.ok ? order : { ...order, inventoryReview: true, inventoryReviewReason: "A tracked option needs a stock check before fulfilment." } });
    } catch { return json({ message: "Could not confirm payment." }, 503); }
  }
  if (!body || Object.keys(body).some((key) => !["orderId", "status", "confirmation", "updatedAt", "reason"].includes(key)) ||
    !STATUSES.includes(body.status) || body.confirmation !== body.status || typeof body.orderId !== "string" ||
    (body.status === "cancelled" && (typeof body.reason !== "string" || !body.reason.trim() || body.reason.length > 1000)) || typeof body.updatedAt !== "string" || Number.isNaN(Date.parse(body.updatedAt))) return json({ message: "Confirm the status and reload the order before updating." }, 400);
  try {
    await connectDB();
    const current = await Order.findOne({ orderId: body.orderId }).lean();
    if (!current) return json({ message: "Order not found." }, 404);
    if (!canTransitionOrder(current.status, body.status)) return json({ message: "Choose the next status in order: Pending → Confirmed → Processing → Shipped → Delivered." }, 409);
    if (body.status !== "cancelled" && (!orderBalanceSettled(current) || current.paymentReview || (current.paymentMode === "sandbox" && !sandboxTesting()))) return json({ message: "Settle the remaining balance and resolve payment reviews before fulfilling this order." }, 409);
    if (body.status !== "cancelled" && current.channel !== "whatsapp" && current.checkoutVersion === 2 && current.captureVerified !== true) return json({ message: "Verify the captured payment in PayHere before confirming or fulfilling this order." }, 409);
    if (body.status === "cancelled" && current.paymentStartedAt && ["pending", "paid"].includes(current.paymentStatus)) return json({ message: "Reconcile the payment or refund in PayHere before cancelling this order." }, 409);
    const reason = body.status === "cancelled" ? body.reason.trim() : "";
    const shouldNotify = ["processing", "shipped", "delivered", "cancelled"].includes(body.status);
    const order = await Order.findOneAndUpdate({ _id: current._id, updatedAt: new Date(body.updatedAt), paymentRevision: current.paymentRevision === undefined ? { $exists: false } : current.paymentRevision, status: current.status, paymentStatus: current.paymentStatus, paymentReview: current.paymentReview, ...(current.captureVerified === true ? { captureVerified: true } : {}) },
      { $set: { status: body.status }, $push: { statusEvents: { from: current.status, to: body.status, admin: String(actor.admin._id), at: new Date(), reason }, ...(shouldNotify ? { emailEvents: emailEvent(current, body.status, reason) } : {}) } }, { returnDocument: "after" }).lean();
    if (order && body.status === "cancelled") await releaseCouponForOrder(Coupon, order, { allowBeforeExpiry: true });
    if (order && shouldNotify) {
      scheduleOrderEmails(order.orderId, [`${order.orderId}/${body.status}`]);
      return json({ order });
    }
    return order ? json({ order }) : json({ message: "The order changed. Refresh before updating." }, 409);
  } catch { return json({ message: "Could not update the order." }, 503); }
}
