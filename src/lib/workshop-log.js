import { orderFinancials } from "./order-financials.js";

export const WORKSHOP_COLUMNS = ["Date", "Reference", "Channel", "Customer", "Phone", "Email", "Status", "Payment", "Product", "Layout", "Cover", "Cover type", "Binding", "Spiral colour", "Cover colour", "Product variants", "Paper", "Finish", "Pages", "Personalisation", "Font", "Font file URL", "Lettering finish", "Quantity", "Line total (LKR)", "Order total (LKR)", "Delivery", "Notes", "Artwork URL"];

export function workshopRows(orders, manual) {
  const rows = orders.flatMap(order => (order.items || []).map(item => ({
    date: order.createdAt?.toISOString?.() || String(order.createdAt || ""), reference: order.orderReference || order.orderId,
    channel: order.channel || "payhere", customer: order.customer?.name || "", phone: order.customer?.phone || "", email: order.customer?.email || "",
    status: order.status, payment: `${order.paymentStatus || "unpaid"}${order.orderAdjustments?.length ? ` — revised balance LKR ${(orderFinancials(order).dueMinor / 100).toFixed(2)}` : ""}${order.paymentMode === "sandbox" ? " (sandbox test)" : ""}${order.paymentReview ? " — review required" : ""}`,
    product: item.name, layout: item.layout?.label || "", cover: item.cover?.name || "", coverType: item.coverType || "", binding: item.binding || "", spiral: item.spiralColour || "",
    colour: item.colour?.name || "", variants: (item.optionSelections || []).map((group) => `${group.groupName}: ${(group.choices || []).map((choice) => choice.name).join(", ")}`).filter(Boolean).join("; "), paper: item.paper || "", finish: item.finish || "", pages: item.innerPages?.label || "",
    personalisation: [item.personalisation?.text, item.personalisation?.placement].filter(Boolean).join(" · "), font: item.personalisation?.font || "", fontUrl: item.personalisation?.fontUrl || "", foil: item.personalisation?.foil || "",
    quantity: item.quantity, lineTotal: item.lineTotal, total: orderFinancials(order).totalMinor / 100,
    delivery: [order.fulfilment?.type, order.customer?.address, order.customer?.city, order.customer?.district, order.customer?.postalCode].filter(Boolean).join(", "),
    notes: [...(order.orderAdjustments || []).map(entry => `Order ${entry.kind}${(order.orderAdjustments || []).some(other => other.reverses === entry.key) ? " (REVERSED — do not apply)" : ""}: ${entry.note} (LKR ${(entry.deltaMinor / 100).toFixed(2)})${entry.reverses ? " — reverses an earlier entry" : ""}`), order.customer?.note, item.note, ...(item.addOns || []).map(addon => addon.name), ...(order.orderAddOns || []).map(addon => `Order extra: ${addon.name}`), order.isGift ? `Gift: ${order.giftMessage || "Yes"}` : ""].filter(Boolean).join(" · "), artwork: item.ownDesignUrl || "",
  })));
  rows.push(...manual.map(order => ({
    date: order.createdAt?.toISOString?.() || String(order.createdAt || ""), reference: order.reference, channel: "WhatsApp (manual)", customer: order.customer, phone: order.phone, email: "",
    status: "Recorded offline", payment: order.paymentNote || "Verify offline payment separately", product: order.product, layout: order.layout || "", cover: order.cover || "", coverType: "", binding: order.binding || "", spiral: "", colour: "", variants: "", paper: order.paper || "", finish: order.finish || "", pages: "", personalisation: order.personalisation || "", font: "", fontUrl: "", foil: "", quantity: order.quantity, lineTotal: order.total, total: order.total, delivery: order.delivery || "", notes: order.notes || "", artwork: "",
  })));
  return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

const KEYS = ["date", "reference", "channel", "customer", "phone", "email", "status", "payment", "product", "layout", "cover", "coverType", "binding", "spiral", "colour", "variants", "paper", "finish", "pages", "personalisation", "font", "fontUrl", "foil", "quantity", "lineTotal", "total", "delivery", "notes", "artwork"];
function cell(value) {
  let text = String(value ?? "");
  // Prevent spreadsheet formulas from being evaluated in customer-supplied text.
  if (/^[\s]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
export function workshopCsv(rows) {
  return "\uFEFF" + [WORKSHOP_COLUMNS.map(cell).join(","), ...rows.map(row => KEYS.map(key => cell(row[key])).join(","))].join("\r\n");
}
