import { orderBalanceSettled } from "./order-financials.js";

export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

const transitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function canTransitionOrder(from, to) {
  return (transitions[from] || []).includes(to);
}

export function allowedOrderStatuses(order, sandboxTesting = false) {
  return (transitions[order.status] || []).filter((status) => {
    if (status === "cancelled") return !(order.paymentStartedAt && ["pending", "paid"].includes(order.paymentStatus));
    return orderBalanceSettled(order) && !order.paymentReview && (order.channel === "whatsapp" || order.checkoutVersion !== 2 || order.captureVerified === true) && (order.paymentMode !== "sandbox" || sandboxTesting);
  });
}
