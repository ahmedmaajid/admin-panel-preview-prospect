import { createElement } from "react";
import { render, toPlainText } from "react-email";
import OrderEmailTemplate from "./order-template.js";
import AdminOrderTemplate from "./admin-order-template.js";
import { customerEmailModel } from "./order-model.js";

const messages = {
  placed: ["Your order is confirmed", "Your order is confirmed and your choices have been saved. Payment is pending. Our team will send payment details via WhatsApp."],
  admin_placed: ["A WhatsApp order has been received", "The customer has confirmed their order. Payment is pending. The original customer details and choices are saved in the admin panel."],
  paid: ["Payment received", "We have received your payment. Your order details are shown below."],
  admin_paid: ["A paid order has been received", "A customer has completed payment. Please review the order in the admin panel."],
  admin_review: ["A payment needs investigation", "Check this payment in the PayHere dashboard before fulfilling the order or allowing another payment."],
  processing: ["Your order is being processed", "Your order has been accepted and is being prepared."],
  shipped: ["Your order has been shipped", "Your order is on its way."],
  delivered: ["Your order has been delivered", "Your order has been marked as delivered. Thank you for shopping with us."],
  cancelled: ["Your order has been cancelled", "Your order has been cancelled. Please contact us if you have questions about your payment or refund."],
};

export async function orderEmail(order, event, options = {}) {
  const [title, message] = messages[event.kind] || [];
  if (!title) throw new Error("Unknown email event");
  const test = order.paymentMode === "sandbox";
  const reference = order.orderReference || order.orderId;
  const subject = `${test ? "[Sandbox] " : ""}${title} · ${reference}`;
  if (!event.kind.startsWith("admin_")) {
    const model = customerEmailModel(order, event, { title, message, ...options });
    const html = await render(createElement(OrderEmailTemplate, { model }));
    return { subject, html, text: toPlainText(html) };
  }
  const model = customerEmailModel(order, event, { title, message, ...options });
  const html = await render(createElement(AdminOrderTemplate, { model, kind: event.kind }));
  return { subject, html, text: toPlainText(html) };
}
