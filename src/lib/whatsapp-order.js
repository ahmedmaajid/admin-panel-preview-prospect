import { formatDeliveryWindow } from "./delivery-dates.js";

export function whatsappOrderHref(order, { phone, base }) {
  const money = (minor) => `LKR ${(minor / 100).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;
  const lines = [
    `Confirmed order: ${order.orderReference || order.orderId}`,
    "Payment pending — please send me payment details.",
    `Customer: ${order.customer.name}\nPhone: ${order.customer.phone}\nEmail: ${order.customer.email}`,
    order.fulfilment.type === "pickup" ? "Collection: pickup" : `Delivery: ${[order.customer.address, order.customer.city, order.customer.district, order.customer.postalCode].filter(Boolean).join(", ")}`,
    ...order.items.map((item, index) => [
      `${index + 1}. ${item.name} × ${item.quantity}`,
      [item.layout?.label, item.cover?.name, item.colour?.name, item.coverType, item.binding, item.spiralColour, item.innerPages?.label, item.paper, item.finish].filter(Boolean).join(" · "),
      ...(item.optionSelections || []).map((group) => `${group.groupName}: ${(group.choices || []).map((choice) => choice.name).join(", ")}`),
      item.personalisation?.text ? `Personalisation: ${item.personalisation.text} · ${[item.personalisation.font, item.personalisation.placement, item.personalisation.letteringMethod === "debossing" ? "Debossing" : item.personalisation.letteringMethod === "gold-foil" ? "Gold Foil" : item.personalisation.foil].filter(Boolean).join(" · ")}` : "",
      item.designFileName ? `Uploaded design: ${item.designFileName}` : "",
      item.addOns?.length ? `Extras: ${item.addOns.map(a => a.name).join(", ")}` : "",
      item.note ? `Item note: ${item.note}` : "",
      money(item.lineMinor),
    ].filter(Boolean).join("\n")),
    order.orderAddOns?.length ? `Order extras: ${order.orderAddOns.map(a => a.name).join(", ")}` : "",
    order.coupon ? `Promo code (${order.coupon.code}): -${money(order.discountMinor || order.coupon.discountAmountMinor)}` : "",
    order.bulkDiscountMinor > 0 ? `10% quantity discount: -${money(order.bulkDiscountMinor)}` : "",
    `Delivery fee: ${money(order.feeMinor)}\nTotal: ${money(order.totalMinor)}`,
    order.isGift ? `Gift message:\n${order.giftMessage || "Gift order"}` : "",
    order.customer.note ? `Order / delivery notes:\n${order.customer.note}` : "",
    formatDeliveryWindow(order.deliveryEstimate),
    `Track: ${base.replace(/\/$/, "")}/track-order?id=${encodeURIComponent(order.trackingId)}`,
  ].filter(Boolean);
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(lines.join("\n\n"))}`;
}
