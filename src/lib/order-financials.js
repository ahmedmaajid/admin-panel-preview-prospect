// Original checkout amounts remain immutable: PayHere verifies against totalMinor.
export function orderFinancials(order) {
  const originalMinor = Number.isSafeInteger(order.totalMinor) ? order.totalMinor : Math.round(Number(order.total || 0) * 100);
  const adjustments = order.orderAdjustments || [];
  const adjustmentMinor = adjustments.reduce((sum, entry) => sum + entry.deltaMinor, 0);
  const totalMinor = originalMinor + adjustmentMinor;
  const originalReceived = order.paymentStatus === "paid" ? originalMinor : 0;
  const receivedMinor = order.channel === "whatsapp"
    ? (order.adminReceivedMinor ?? originalReceived)
    : originalReceived + (order.adminReceivedMinor || 0);
  return { originalMinor, adjustmentMinor, totalMinor, receivedMinor,
    dueMinor: Math.max(0, totalMinor - receivedMinor),
    creditMinor: Math.max(0, receivedMinor - totalMinor) };
}

export function financialEditReason(order) {
  if (order.status === "cancelled") return "Cancelled orders cannot be adjusted.";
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
  // Missing legacy totals must not turn an unpaid order into a free order.
  return financials.dueMinor === 0 && (order.paymentStatus === "paid" ||
    (order.channel === "whatsapp" && (order.orderAdjustments || []).length > 0 && financials.totalMinor === 0));
}

// Keep Mongo reporting in cents too, using the same legacy fallbacks as above.
export function financialAggregationStages() {
  return [
    { $set: { _originalMinor: { $ifNull: ["$totalMinor", { $round: [{ $multiply: [{ $ifNull: ["$total", 0] }, 100] }, 0] }] },
      _adjustmentMinor: { $sum: "$orderAdjustments.deltaMinor" } } },
    { $set: { _revisedMinor: { $add: ["$_originalMinor", "$_adjustmentMinor"] },
      _receivedMinor: { $cond: [{ $eq: ["$channel", "whatsapp"] },
        { $ifNull: ["$adminReceivedMinor", { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$_originalMinor", 0] }] },
        { $add: [{ $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$_originalMinor", 0] }, { $ifNull: ["$adminReceivedMinor", 0] }] }] } } },
    { $group: { _id: null,
      totalValue: { $sum: { $divide: ["$_revisedMinor", 100] } },
      paidValue: { $sum: { $divide: [{ $min: ["$_receivedMinor", "$_revisedMinor"] }, 100] } },
      pendingValue: { $sum: { $divide: [{ $max: [0, { $subtract: ["$_revisedMinor", "$_receivedMinor"] }] }, 100] } },
      creditValue: { $sum: { $divide: [{ $max: [0, { $subtract: ["$_receivedMinor", "$_revisedMinor"] }] }, 100] } },
    } },
    { $project: { _id: 0, totalValue: 1, paidValue: 1, pendingValue: 1, creditValue: 1 } },
  ];
}
