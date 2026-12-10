import { site } from "./site.js";
import { formatDeliveryWindow } from "./delivery-dates.js";

export const receiptReference = (order) => order.orderReference || order.orderId;

export const receiptMoney = (value) => `LKR ${Number(value || 0).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const receiptDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not recorded" : new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo",
  }).format(date);
};
export const receiptPayment = (order) => `${order?.paymentMode === "sandbox" ? "Sandbox · " : ""}${order?.paymentStatus === "paid" && order.paymentReceived === true ? "Paid" : order?.paymentReview ? "Payment review required" : ({ paid: "Paid", refunded: "Refunded", failed: "Payment failed", cancelled: "Payment cancelled", authorized: "Authorized — not captured", chargeback: "Payment reversed" })[order?.paymentStatus] || "Payment pending"}`;

export function receiptItemDetails(item) {
  return [item.layout?.label, item.coverType, item.binding, item.spiralColour && `${item.spiralColour} spiral`, item.innerPages?.label, item.paper, item.finish, item.cover?.name, item.colour?.name].filter(Boolean).join(" · ");
}

export function receiptShareText(order) {
  return [site.name, `Order receipt: ${receiptReference(order)}`, receiptDate(order.placedAt), receiptPayment(order),
    ...order.items.map((item) => `${item.quantity} × ${item.name} — ${receiptMoney(item.lineTotal)}`),
    order.bulkDiscountMinor > 0 ? `10% quantity discount: −${receiptMoney(order.bulkDiscountMinor / 100)}` : "",
    `Total: ${receiptMoney(order.total)}`, `Questions? ${site.contact.email} | ${site.contact.phone}`,
  ].filter(Boolean).join("\n");
}

// Loaded on the confirmation page only. Generate locally; receipt/customer details
// never need to be sent to a third-party PDF service.
export async function createReceiptPdf(order) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const margin = 48;
  const width = 499;
  const right = margin + width;
  let y = 44;
  pdf.setProperties({ title: `Colour Press - ${receiptReference(order)}`, subject: "Order receipt", author: site.name });

  const ensureSpace = (height) => {
    if (y + height <= 770) return;
    pdf.addPage();
    y = 52;
  };
  const text = (value, { size = 10, bold = false, muted = false, maxWidth = width, x = margin } = {}) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(muted ? "#686868" : "#1d1d1f");
    const lines = pdf.splitTextToSize(String(value || ""), maxWidth);
    for (const line of lines) {
      ensureSpace(size * 1.4);
      pdf.text(line, x, y);
      y += size * 1.4;
    }
  };
  const rule = () => {
    ensureSpace(22);
    y += 6;
    pdf.setDrawColor("#d9d7d2");
    pdf.setLineWidth(0.6);
    pdf.line(margin, y, right, y);
    y += 14;
  };
  const row = (label, amount, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(bold ? 13 : 10);
    const lines = pdf.splitTextToSize(label, width - 145);
    ensureSpace(lines.length * 17 + 8);
    pdf.setTextColor("#1d1d1f");
    pdf.text(lines, margin, y, { lineHeightFactor: 1.4 });
    const formattedAmount = receiptMoney(Math.abs(amount));
    pdf.text(amount < 0 ? `−${formattedAmount}` : formattedAmount, right, y, { align: "right" });
    y += Math.max(18, lines.length * 16 + 4);
  };

  text("COLOUR PRESS", { size: 12, bold: true });
  text("STATIONERY", { size: 8, muted: true });
  y += 14;
  text("Order receipt", { size: 26 });
  y += 6;
  text(`${receiptReference(order)}  |  ${receiptDate(order.placedAt)} (Sri Lanka)`, { muted: true });
  text(receiptPayment(order), { bold: true });
  if (order.paymentStatus !== "paid" && order.paymentStatus !== "refunded") {
    text(order.channel === "whatsapp" ? "Order confirmed. Payment pending. Colour Press will send payment details via WhatsApp." : "Payment is not confirmed. If your bank shows a charge, contact Colour Press before paying again.", { muted: true });
  }
  rule();
  text("CUSTOMER", { size: 8, bold: true, muted: true });
  text([order.customer.name, order.customer.email, order.customer.phone].filter(Boolean).join("\n"));
  y += 8;
  text(order.fulfilment.method === "pickup" ? "COLLECTION" : "DELIVERY", { size: 8, bold: true, muted: true });
  text([order.fulfilment.label, order.fulfilment.address].filter(Boolean).join("\n"));
  if (order.billingAddress) {
    y += 8;
    text("BILLING ADDRESS", { size: 8, bold: true, muted: true });
    text(order.billingAddress);
  }
  rule();
  for (const item of order.items) {
    ensureSpace(65);
    row(`${item.quantity} × ${item.name}`, item.lineTotal, true);
    text(receiptItemDetails(item), { size: 9, muted: true });
    if (item.personalisation?.text) text(`Personalisation: ${[item.personalisation.text, item.personalisation.font, item.personalisation.placement, item.personalisation.letteringMethod === "debossing" ? "Debossing" : item.personalisation.letteringMethod === "gold-foil" ? "Gold Foil" : item.personalisation.foil].filter(Boolean).join(" · ")}`, { size: 9, muted: true });
    if (item.addOns?.length) text(`Add-ons: ${item.addOns.map((addon) => addon.name).join(", ")}`, { size: 9, muted: true });
    if (item.designFileName) text(`Customer PDF: ${item.designFileName}`, { size: 9, muted: true });
    if (item.note) text(`Item note: ${item.note}`, { size: 9, muted: true });
    y += 8;
  }
  ensureSpace(135 + (order.orderAddons || []).length * 20);
  rule();
  row("Items subtotal", order.subtotal);
  if (order.bulkDiscountMinor > 0) row("10% quantity discount", -order.bulkDiscountMinor / 100);
  for (const addon of order.orderAddons || []) row(addon.name, addon.price);
  row(order.fulfilment.method === "pickup" ? "Collection" : "Delivery", order.fulfilmentFee);
  rule();
  row("Order total", order.total, true);
  if (order.paymentStatus === "unpaid") text(`Amount due: ${receiptMoney(order.total)}`, { muted: true });
  if (order.deliveryEstimate) { y += 10; text(`Estimated arrival: ${formatDeliveryWindow(order.deliveryEstimate)}`, { size: 9, muted: true }); }
  else if (order.estimate) { y += 10; text(`Estimated timeframe: ${order.estimate}`, { size: 9, muted: true }); }
  if (order.giftMessage) { y += 10; text(`Gift message: ${order.giftMessage}`, { size: 9 }); }
  if (order.note) { y += 10; text(`Order note: ${order.note}`, { size: 9 }); }
  ensureSpace(65);
  rule();
  text("Thank you for choosing Colour Press.", { bold: true });
  text(`Keep ${receiptReference(order)} for order enquiries.`, { size: 9, muted: true });
  text(`${site.contact.email}  |  ${site.contact.phone}`, { size: 9, muted: true });
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor("#888888");
    pdf.text(`${receiptReference(order)}  /  ${page} of ${pages}`, right, 810, { align: "right" });
  }
  return pdf.output("blob");
}
