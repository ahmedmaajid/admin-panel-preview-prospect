import { financialEditReason, orderFinancials } from "./order-financials.js";

export class AdjustmentError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
const fail = (message, status) => { throw new AdjustmentError(message, status); };
const MAX_MINOR = 100000000; // Same LKR 1,000,000 ceiling as WhatsApp checkout.

export function adjustmentAmount(value) {
  if (typeof value !== "string" || !/^\d{1,7}(\.\d{1,2})?$/.test(value)) fail("Enter a positive LKR amount with up to two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(minor) || minor <= 0 || minor > MAX_MINOR) fail("Enter an amount between LKR 0.01 and LKR 1,000,000.");
  return minor;
}

export function validateAdjustmentRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some(key => !["action", "orderId", "updatedAt", "requestId", "note", "amount", "reverses"].includes(key)) ||
      !["charge", "discount", "reverse", "receive", "refund", "reverse-refund"].includes(body.action) ||
      typeof body.orderId !== "string" || body.orderId.length > 100 || !body.orderId ||
      typeof body.updatedAt !== "string" || Number.isNaN(Date.parse(body.updatedAt)) ||
      typeof body.requestId !== "string" || !/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId) ||
      typeof body.note !== "string" || !body.note.trim() || body.note.length > 500) fail("Add a description and reload the order before saving.");
  if (["reverse", "reverse-refund"].includes(body.action)) {
    if (typeof body.reverses !== "string" || !body.reverses || body.amount !== undefined) fail("Choose the adjustment to reverse.");
  } else {
    if (body.reverses !== undefined) fail("Invalid adjustment request.");
    adjustmentAmount(body.amount);
  }
}

export function adjustmentUpdate(order, body, admin, at = new Date()) {
  const cancelledReceipt = body.action === "receive" && order.status === "cancelled" && order.channel === "whatsapp";
  const reason = financialEditReason(order, { allowCancelled: cancelledReceipt || ["refund", "reverse-refund"].includes(body.action) });
  if (reason) fail(reason, 409);
  const financials = orderFinancials(order);
  const audit = { key: body.requestId, admin: String(admin._id), adminName: admin.displayName || admin.username || String(admin._id), at, note: body.note.trim() };
  if (["refund", "reverse-refund"].includes(body.action)) {
    const refunds = order.manualRefundEvents || [];
    let amountMinor;
    let valueReductionMinor;
    if (body.action === "refund") {
      amountMinor = adjustmentAmount(body.amount);
      if (amountMinor > financials.receivedMinor) fail("The refund cannot exceed the net payment still held for this order. Reload and check the amount actually received.", 409);
      // Settle existing overpayment first, then reduce only the remaining order value.
      valueReductionMinor = Math.max(0, amountMinor - financials.creditMinor);
      if (refunds.filter(entry => entry.kind === "refund").length >= 100) fail("This order has reached its refund record limit.", 409);
    } else {
      const original = refunds.find(entry => entry.key === body.reverses && entry.kind === "refund");
      if (!original || refunds.some(entry => entry.reverses === body.reverses)) fail("This refund record is missing or already reversed.", 409);
      amountMinor = -original.amountMinor;
      valueReductionMinor = -(original.valueReductionMinor || 0);
      if (financials.totalMinor - valueReductionMinor > MAX_MINOR) fail("Reversing this refund would exceed the order value limit. Review later extra charges first.", 409);
    }
    return { $push: { manualRefundEvents: { ...audit, kind: body.action === "refund" ? "refund" : "reverse", amountMinor, valueReductionMinor,
      ...(body.action === "reverse-refund" ? { reverses: body.reverses } : {}) } }, $inc: { paymentRevision: 1 } };
  }
  if (body.action === "receive") {
    if (!cancelledReceipt && !order.orderAdjustments?.length) fail("Use the original payment confirmation for an order without adjustments.", 409);
    const amountMinor = adjustmentAmount(body.amount);
    if (financials.dueMinor <= 0 || amountMinor > financials.dueMinor || (!cancelledReceipt && amountMinor !== financials.dueMinor)) fail("The balance changed. Reload and confirm only the remaining balance actually received.", 409);
    const receivedMinor = (order.channel === "whatsapp" ? financials.grossReceivedMinor : (order.adminReceivedMinor || 0)) + amountMinor;
    const paymentStatus = amountMinor === financials.dueMinor ? "paid" : order.paymentStatus;
    return { $set: { adminReceivedMinor: receivedMinor, ...(order.channel === "whatsapp" ? { paymentStatus, ...(paymentStatus === "paid" ? { paidAt: order.paidAt || at } : {}) } : {}) },
      $push: { manualPaymentEvents: { ...audit, from: order.paymentStatus, to: paymentStatus, amountMinor } }, $inc: { paymentRevision: 1 } };
  }
  if (body.action !== "reverse" && (order.orderAdjustments || []).filter(entry => entry.kind !== "reverse").length >= 100) fail("This order has reached its adjustment limit. Existing entries can still be reversed.", 409);
  let deltaMinor;
  if (body.action === "reverse") {
    const original = (order.orderAdjustments || []).find(entry => entry.key === body.reverses && entry.kind !== "reverse");
    if (!original || order.orderAdjustments.some(entry => entry.reverses === body.reverses)) fail("This adjustment is missing or already reversed.", 409);
    deltaMinor = -original.deltaMinor;
  } else {
    deltaMinor = adjustmentAmount(body.amount) * (body.action === "discount" ? -1 : 1);
  }
  const revised = financials.totalMinor + deltaMinor;
  if (!Number.isSafeInteger(revised) || revised < 0 || revised > MAX_MINOR) fail("The revised total must be between LKR 0 and LKR 1,000,000.");
  return { $push: { orderAdjustments: { ...audit, kind: body.action, deltaMinor, ...(body.action === "reverse" ? { reverses: body.reverses } : {}) } }, $inc: { paymentRevision: 1 } };
}

// Compare-and-swap protects simultaneous edits/payments; the key protects retries.
export async function saveOrderAdjustment(Model, body, admin) {
  validateAdjustmentRequest(body);
  const current = await Model.findOne({ orderId: body.orderId }).lean();
  if (!current) fail("Order not found.", 404);
  const priorRefund = (current.manualRefundEvents || []).find(entry => entry.key === body.requestId);
  const prior = priorRefund || [...(current.orderAdjustments || []), ...(current.manualPaymentEvents || [])].find(entry => entry.key === body.requestId);
  if (prior) {
    const matches = prior.admin === String(admin._id) && prior.note === body.note.trim() &&
      (priorRefund ? (body.action === "refund" && prior.kind === "refund" && prior.amountMinor === adjustmentAmount(body.amount) || body.action === "reverse-refund" && prior.kind === "reverse" && prior.reverses === body.reverses) :
        body.action === "receive" ? prior.amountMinor === adjustmentAmount(body.amount) && !prior.kind :
        ["refund", "reverse-refund"].includes(body.action) ? false :
        prior.kind === body.action && (body.action === "reverse" ? prior.reverses === body.reverses : prior.deltaMinor === adjustmentAmount(body.amount) * (body.action === "discount" ? -1 : 1)));
    if (!matches) fail("This save reference was already used. Reload the order.", 409);
    return current;
  }
  const update = adjustmentUpdate(current, body, admin);
  const order = await Model.findOneAndUpdate({ _id: current._id, updatedAt: new Date(body.updatedAt),
    paymentRevision: current.paymentRevision === undefined ? { $exists: false } : current.paymentRevision,
    status: current.status, paymentStatus: current.paymentStatus,
    paymentReview: current.paymentReview === undefined ? { $exists: false } : current.paymentReview,
    ...(current.channel !== "whatsapp" ? { captureVerified: true } : {}),
    "orderAdjustments.key": { $ne: body.requestId }, "manualPaymentEvents.key": { $ne: body.requestId }, "manualRefundEvents.key": { $ne: body.requestId } }, update, { returnDocument: "after", runValidators: true }).lean();
  if (!order) fail("The order changed. Reload it before saving again.", 409);
  return order;
}
