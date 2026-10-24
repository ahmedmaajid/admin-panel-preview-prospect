import { formatDeliveryWindow } from "../delivery-dates.js";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const messages = {
  paid: ["Payment received", "Thank you for your order. We have received your payment."],
  admin_paid: ["A paid order has been received", "A customer has completed payment. Please review the order in the admin panel."],
  admin_review: ["A payment needs investigation", "Check this payment in the PayHere dashboard before fulfilling the order or allowing another payment."],
  processing: ["Your order is being processed", "Your order has been accepted and is being prepared."],
  shipped: ["Your order has been shipped", "Your order is on its way."],
  delivered: ["Your order has been delivered", "Your order has been marked as delivered. Thank you for shopping with us."],
  cancelled: ["Your order has been cancelled", "Your order has been cancelled. Please contact us if you have questions about your payment or refund."],
};

export function orderEmail(order, event) {
  const [title, message] = messages[event.kind] || [];
  if (!title) throw new Error("Unknown email event");
  const test = order.paymentMode === "sandbox";
  const reference = order.orderReference || order.orderId;
  const subject = `${test ? "[Sandbox] " : ""}${title} · ${reference}`;
  const tracking = !event.kind.startsWith("admin_") && order.trackingId ? order.trackingId : "";
  const base = process.env.PAYHERE_BASE_URL?.replace(/\/$/, "");
  const trackingUrl = tracking && base ? `${base}/track-order?id=${encodeURIComponent(tracking)}` : "";
  const arrival = order.deliveryEstimate ? formatDeliveryWindow(order.deliveryEstimate) : "";
  const lines = [title, message, `Order: ${reference}`, arrival ? `Estimated arrival: ${arrival}` : "", tracking ? `Tracking ID: ${tracking}` : "", trackingUrl ? `Track your order: ${trackingUrl}` : "", event.reason ? `Reason: ${event.reason}` : "", test ? "This is a sandbox test order." : ""].filter(Boolean);
  const html = `<div style="font-family:Arial,sans-serif;color:#222;line-height:1.6;max-width:560px;margin:auto;padding:32px 20px"><p style="font-size:13px;color:#777">COLOUR PRESS</p><h1 style="font-size:24px;font-weight:500">${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><p>Order: <strong>${escapeHtml(reference)}</strong></p>${arrival ? `<p>Estimated arrival: <strong>${escapeHtml(arrival)}</strong></p>` : ""}${tracking ? `<p>Tracking ID: <strong>${escapeHtml(tracking)}</strong></p>` : ""}${trackingUrl ? `<p><a href="${escapeHtml(trackingUrl)}">Track your order</a></p>` : ""}${event.reason ? `<p>Reason: ${escapeHtml(event.reason).replace(/\n/g, "<br>")}</p>` : ""}${test ? "<p>This is a sandbox test order.</p>" : ""}<p style="color:#777">Colour Press Stationery</p></div>`;
  return { subject, text: lines.join("\n\n"), html };
}
