// Original checkout amounts remain immutable: PayHere verifies against totalMinor.
export function orderFinancials(order) {
  const originalMinor = Number.isSafeInteger(order.totalMinor) ? order.totalMinor : Math.round(Number(order.total || 0) * 100);
  const adjustments = order.orderAdjustments || [];
  const priceAdjustmentMinor = adjustments.reduce((sum, entry) => sum + entry.deltaMinor, 0);
  // Earlier refund records only settled credit; their missing reduction remains zero.
  const refundReductionMinor = (order.manualRefundEvents || []).reduce((sum, entry) => sum + (entry.valueReductionMinor || 0), 0);
  const adjustmentMinor = priceAdjustmentMinor - refundReductionMinor;
  const totalMinor = originalMinor + adjustmentMinor;
  const originalReceived = order.paymentStatus === "paid" ? originalMinor : 0;
  const grossReceivedMinor = order.channel === "whatsapp"
    ? (order.adminReceivedMinor ?? originalReceived)
    : originalReceived + (order.adminReceivedMinor || 0);
  const refundedMinor = (order.manualRefundEvents || []).reduce((sum, entry) => sum + entry.amountMinor, 0);
  const receivedMinor = grossReceivedMinor - refundedMinor;
  return { originalMinor, adjustmentMinor, priceAdjustmentMinor, refundReductionMinor, totalMinor, grossReceivedMinor, refundedMinor, receivedMinor,
    dueMinor: Math.max(0, totalMinor - receivedMinor),
    creditMinor: Math.max(0, receivedMinor - totalMinor) };
}

export function financialEditReason(order, { allowCancelled = false } = {}) {
  if (order.status === "cancelled" && !allowCancelled) return "Cancelled orders cannot be adjusted.";
  if (order.paymentReview) return "Resolve the payment review before adjusting this order.";
  if (order.channel === "whatsapp") {
    return ["unpaid", "paid"].includes(order.paymentStatus) ? "" : "Resolve the payment status before adjusting this order.";
  }
  if (order.paymentStatus !== "paid" || order.captureVerified !== true) {
    return "PayHere orders can be adjusted after the original payment is captured and verified. Pending payments must keep their original quote.";
  }
  return "";
}

export function orderBalanceSettled(order) {
  const financials = orderFinancials(order);
  if (financials.grossReceivedMinor > 0 && financials.refundedMinor >= financials.grossReceivedMinor) return false;
  // Missing legacy totals must not turn an unpaid order into a free order.
  return financials.dueMinor === 0 && (order.paymentStatus === "paid" ||
    (order.channel === "whatsapp" && (order.orderAdjustments || []).length > 0 && financials.totalMinor === 0));
}

// Keep Mongo reporting in cents too, using the same legacy fallbacks as above.
export function financialAggregationStages() {
  return [
    { $set: { _originalMinor: { $ifNull: ["$totalMinor", { $round: [{ $multiply: [{ $ifNull: ["$total", 0] }, 100] }, 0] }] },
      _adjustmentMinor: { $subtract: [{ $sum: "$orderAdjustments.deltaMinor" }, { $sum: "$manualRefundEvents.valueReductionMinor" }] },
      _refundedMinor: { $sum: "$manualRefundEvents.amountMinor" } } },
    { $set: { _revisedMinor: { $add: ["$_originalMinor", "$_adjustmentMinor"] },
      _receivedMinor: { $cond: [{ $eq: ["$channel", "whatsapp"] },
        { $ifNull: ["$adminReceivedMinor", { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$_originalMinor", 0] }] },
        { $add: [{ $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$_originalMinor", 0] }, { $ifNull: ["$adminReceivedMinor", 0] }] }] } } },
    { $set: { _receivedMinor: { $subtract: ["$_receivedMinor", "$_refundedMinor"] } } },
    { $group: { _id: null,
      refundValue: { $sum: { $divide: ["$_refundedMinor", 100] } },
      totalValue: { $sum: { $divide: ["$_revisedMinor", 100] } },
      paidValue: { $sum: { $divide: [{ $min: ["$_receivedMinor", "$_revisedMinor"] }, 100] } },
      pendingValue: { $sum: { $divide: [{ $max: [0, { $subtract: ["$_revisedMinor", "$_receivedMinor"] }] }, 100] } },
      creditValue: { $sum: { $divide: [{ $max: [0, { $subtract: ["$_receivedMinor", "$_revisedMinor"] }] }, 100] } },
    } },
    { $project: { _id: 0, totalValue: 1, paidValue: 1, pendingValue: 1, creditValue: 1, refundValue: 1 } },
  ];
}
