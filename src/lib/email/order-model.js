import { formatDeliveryWindow } from "../delivery-dates.js";
import { site } from "../site.js";

export function emailSiteUrl() {
  try {
    const url = new URL(process.env.SITE_URL || site.url);
    if (url.protocol === "https:" && !url.username && !url.password) return url.origin;
  } catch { /* Use the production site if configuration is absent or invalid. */ }
  return site.url;
}

export function emailImageUrl(value, base = emailSiteUrl()) {
  if (typeof value !== "string" || !value) return "";
  try {
    if (value.startsWith("//") || /[\u0000-\u0020]/.test(value)) return "";
    const url = new URL(value, base);
    const origin = new URL(base);
    const allowed = [origin.hostname, "colourpress.lk", "www.colourpress.lk", "res.cloudinary.com", "images.pexels.com"];
    if (!allowed.includes(url.hostname) || url.username || url.password || (url.protocol !== "https:" && !(url.origin === origin.origin && ["localhost", "127.0.0.1"].includes(url.hostname)))) return "";
    if (url.hostname === "res.cloudinary.com") {
      if (!url.pathname.includes("/image/upload/")) return "";
      // Request a predictable raster format rather than browser-negotiated AVIF.
      url.pathname = url.pathname.replace("/image/upload/", "/image/upload/e_trim/f_jpg,w_320,c_limit/");
    }
    if (/\.pdf$/i.test(url.pathname)) return "";
    return url.href;
  } catch { return ""; }
}

const money = minor => `LKR ${(Number.isFinite(minor) ? minor / 100 : 0).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const minor = (cents, rupees) => Number.isFinite(cents) ? cents : Math.round((Number(rupees) || 0) * 100);
const names = { spiral: "Spiral bound", perfectbound: "Perfect bound", hardbound: "Hardbound", hardcover: "Hardcover", softcover: "Softcover" };

export function customerEmailModel(order, event, { title, message, assetsBase } = {}) {
  const siteUrl = emailSiteUrl();
  const trackingId = order.trackingId || "";
  const reference = order.orderReference || order.orderId;
  const paymentLabel = order.paymentStatus === "paid" ? "Payment received" : order.paymentStatus === "refunded" ? "Refunded" : order.paymentStatus === "unpaid" || !order.paymentStatus ? "Payment pending" : `Payment ${order.paymentStatus}`;
  let placedOn = "";
  if (order.createdAt && Number.isFinite(new Date(order.createdAt).getTime())) placedOn = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Colombo" }).format(new Date(order.createdAt));
  const customer = order.customer || {};
  const pickup = order.fulfilment?.type === "pickup";
  return {
    title, message, reference, paymentLabel, placedOn, customerName: customer.name || "", siteUrl,
    cancelled: event.kind === "cancelled",
    sandbox: order.paymentMode === "sandbox", preorder: Boolean(order.deliveryEstimate?.preorder), pickup,
    arrival: event.kind === "cancelled" ? "" : formatDeliveryWindow(order.deliveryEstimate), reason: event.reason || "", trackingId,
    trackingUrl: trackingId ? `${siteUrl}/track-order?id=${encodeURIComponent(trackingId)}` : "",
    whatsappUrl: `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(`Hi Colour Press, I have a question about order ${reference}.`)}`,
    items: (order.items || []).map(item => ({
      name: item.name, coverName: item.cover?.name,
      image: emailImageUrl(item.cover?.thumbnail, assetsBase || siteUrl) || emailImageUrl(item.image, assetsBase || siteUrl),
      quantity: item.quantity, unit: money(minor(item.unitMinor, item.unitPrice)), total: money(minor(item.lineMinor, item.lineTotal)),
      details: [
        ["Cover", item.cover?.name], ["Layout", item.layout?.label && item.layout.label.toLowerCase() !== item.name?.toLowerCase() ? item.layout.label : ""],
        ["Binding", [names[item.coverType], names[item.binding] || item.binding, item.spiralColour ? `${item.spiralColour} spiral` : ""].filter(Boolean).join(" · ")],
        ["Colour", item.colour?.name], ["Paper", item.paper], ["Finish", item.finish], ["Pages", item.innerPages?.label],
        ...(item.optionSelections || []).map((group) => [group.groupName, (group.choices || []).map((choice) => choice.name).join(", ")]),
        ["Personalisation", item.personalisation?.text], ["Text style", [item.personalisation?.font, item.personalisation?.letteringMethod === "debossing" ? "Debossing" : item.personalisation?.letteringMethod === "gold-foil" ? "Gold Foil" : item.personalisation?.foil ? `${item.personalisation.foil}${["Gold", "Silver", "Rose", "Rose gold"].includes(item.personalisation.foil) ? " foil" : " lettering"}` : "", item.personalisation?.placement ? `${item.personalisation.placement} placement` : ""].filter(Boolean).join(" · ")],
        ["Your artwork", item.designFileName], ["Item note", item.note],
      ].filter(([, value]) => Boolean(value)),
      addOns: (item.addOns || []).map(addon => ({ name: addon.name, price: money(minor(null, addon.price)) })),
    })),
    subtotal: money(minor(order.subtotalMinor, order.subtotal)), fee: order.feeMinor === 0 || order.fulfilment?.fee === 0 ? "Free" : money(minor(order.feeMinor, order.fulfilment?.fee)), total: money(minor(order.totalMinor, order.total)),
    coupon: order.coupon ? { code: order.coupon.code, discount: money(order.discountMinor ?? order.coupon.discountAmountMinor) } : null,
    bulkDiscount: order.bulkDiscountMinor ? money(order.bulkDiscountMinor) : "",
    orderAddOns: (order.orderAddOns || []).map(addon => ({ name: addon.name, price: money(minor(null, addon.price)) })),
    customerLines: [customer.name, customer.email, customer.phone, customer.company],
    addressLines: pickup ? ["Pickup arranged with Colour Press", "Our team will contact you when your order is ready."] : [customer.name, customer.address, [customer.city, customer.district].filter(Boolean).join(", "), customer.postalCode, "Sri Lanka"],
    billingLines: order.billingAddress ? [order.billingAddress.line1, [order.billingAddress.city, order.billingAddress.district].filter(Boolean).join(", "), order.billingAddress.postalCode, "Sri Lanka"].filter(Boolean) : [],
    gift: order.isGift ? order.giftMessage || "This is a gift order." : "", note: customer.note || "",
  };
}
