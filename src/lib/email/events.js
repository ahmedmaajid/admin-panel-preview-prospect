export function emailEvent(order, kind, reason = "", suffix = "") {
  const recipient = kind.startsWith("admin_") ? (process.env.ORDER_NOTIFICATION_EMAIL || "") : (order.customer?.email || "");
  return { key: `${order.orderId}/${kind}${suffix ? `/${suffix}` : ""}`, kind, recipient, reason, state: "pending", createdAt: new Date() };
}
