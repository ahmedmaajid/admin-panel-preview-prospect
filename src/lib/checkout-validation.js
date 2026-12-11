import { CheckoutError } from "./payment-core.js";
import { validateCheckoutForm } from "./checkout-inputs.js";
import { COMBINED_NOTE_LIMIT } from "./order-notes.js";

function object(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((key) => !keys.includes(key))) throw new CheckoutError("Unexpected checkout fields.");
}
function text(value, max = 240, required = false, multiline = false) {
  const controls = multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/ : /[\u0000-\u001f\u007f]/;
  if (typeof value !== "string" || value.length > max || (required && !value.trim()) || controls.test(value)) throw new CheckoutError("Invalid checkout text.");
}
function list(value, max = 20) {
  if (!Array.isArray(value) || value.length > max) throw new CheckoutError("Invalid options.");
  for (const item of value) text(item, 100, true);
  if (new Set(value).size !== value.length) throw new CheckoutError("Duplicate options are not allowed.");
}
function address(value) {
  object(value, ["line1", "city", "district", "postalCode", "country"]);
  for (const key of ["line1", "city", "district", "postalCode", "country"]) text(value[key], 240, true);
  if (value.country !== "LK" || !/^\d{5}$/.test(value.postalCode)) throw new CheckoutError("Check your Sri Lankan address and postal code.");
}
export function validateOrderInput(body) {
  object(body, ["currency", "paymentMethod", "customer", "fulfilment", "billingAddress", "gift", "note", "items", "orderAddOnSlugs", "acceptedTotalMinor", "couponCode"]);
  if (body.currency !== "LKR" || !["payhere", "whatsapp"].includes(body.paymentMethod)) throw new CheckoutError("Unsupported payment method or currency.");
  if (body.couponCode !== undefined) {
    if (typeof body.couponCode !== "string" || body.couponCode.length > 80 || (body.couponCode && !/^[A-Za-z0-9][A-Za-z0-9_-]{1,39}$/.test(body.couponCode.trim()))) throw new CheckoutError("Enter a valid promo code.");
    body.couponCode = body.couponCode.trim().toUpperCase();
  }
  if (body.paymentMethod === "whatsapp" && (!Number.isSafeInteger(body.acceptedTotalMinor) || body.acceptedTotalMinor <= 0)) throw new CheckoutError("Review your order total before confirming.");
  object(body.customer, ["firstName", "lastName", "email", "phone", "company"]);
  for (const key of ["firstName", "lastName", "email", "phone", "company"]) text(body.customer[key], key === "email" ? 254 : 120, key !== "company");
  object(body.fulfilment, ["method", "areaId", "address"]);
  if (!["pickup", "delivery"].includes(body.fulfilment.method) || body.fulfilment.areaId !== body.fulfilment.method) throw new CheckoutError("Choose a valid delivery method.");
  if (body.fulfilment.method === "delivery") address(body.fulfilment.address);
  else if (body.fulfilment.address !== null) throw new CheckoutError("Unexpected pickup address.");
  if (body.billingAddress !== null) address(body.billingAddress);
  object(body.gift, ["isGift", "message"]);
  if (typeof body.gift.isGift !== "boolean") throw new CheckoutError("Invalid gift option.");
  text(body.gift.message, 180, false, true); text(body.note, COMBINED_NOTE_LIMIT, false, true);
  list(body.orderAddOnSlugs);
  const errors = validateCheckoutForm({
    ...body.customer, showCompany: true, area: body.fulfilment.method,
    address: body.fulfilment.address?.line1, city: body.fulfilment.address?.city,
    district: body.fulfilment.address?.district, postal: body.fulfilment.address?.postalCode,
  });
  if (Object.keys(errors).length) throw new CheckoutError(Object.values(errors)[0]);
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 50) throw new CheckoutError("Your bag must contain 1 to 50 items.");
  for (const item of body.items) {
    object(item, ["productSlug", "quantity", "selection", "personalisation", "addOnSlugs", "designFileName", "designFileUrl", "note"]);
    text(item.productSlug, 120, true);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.productSlug) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) throw new CheckoutError("Invalid product or quantity.");
    object(item.selection, ["layout", "coverType", "cover", "colour", "solidColour", "binding", "spiralColour", "bandColour", "ribbonColour", "pages", "paper", "finish", "optionsConfirmed", "optionSelections"]);
    if (typeof item.selection.optionsConfirmed !== "boolean") throw new CheckoutError("Please confirm the product choices before checkout.");
    for (const key of ["paper", "finish"]) if (item.selection[key] !== undefined) text(item.selection[key], 100);
    object(item.personalisation, ["name", "initials", "font", "fontId", "placement", "foil", "letteringMethod"]);
    for (const key of ["layout", "coverType", "cover", "colour", "binding", "spiralColour", "pages"]) text(item.selection[key]);
    for (const key of ["bandColour", "ribbonColour"]) if (item.selection[key] !== undefined) text(item.selection[key], 100);
    if (item.selection.optionSelections !== undefined) {
      object(item.selection.optionSelections, Object.keys(item.selection.optionSelections));
      if (Object.keys(item.selection.optionSelections).length > 20) throw new CheckoutError("Invalid product choices.");
      for (const values of Object.values(item.selection.optionSelections)) list(values, 50);
    }
    if (item.selection.solidColour !== undefined) text(item.selection.solidColour, 120);
    for (const key of ["name", "initials", "font", "placement", "foil"]) text(item.personalisation[key]);
    if (item.personalisation.letteringMethod !== undefined) text(item.personalisation.letteringMethod);
    if (item.personalisation.fontId !== undefined) text(item.personalisation.fontId, 100);
    list(item.addOnSlugs);
    text(item.designFileName, 240); text(item.designFileUrl, 1000); text(item.note, 500, false, true);
  }
  return body;
}

// Coupon previews need the same strict cart contract as order creation, but do
// not require customer details because no order or customer record is created.
export function validateCouponQuoteInput(body) {
  object(body, ["currency", "paymentMethod", "customer", "fulfilment", "billingAddress", "gift", "note", "items", "orderAddOnSlugs", "acceptedTotalMinor", "couponCode"]);
  if (body.currency !== "LKR" || !body.fulfilment || !["pickup", "delivery"].includes(body.fulfilment.method) || body.fulfilment.areaId !== body.fulfilment.method) throw new CheckoutError("Choose a valid delivery method.");
  if (body.customer !== undefined && (!body.customer || typeof body.customer !== "object" || Array.isArray(body.customer) || (body.customer.email !== undefined && (typeof body.customer.email !== "string" || body.customer.email.length > 254)))) throw new CheckoutError("Invalid checkout customer details.");
  object(body.fulfilment, ["method", "areaId", "address"]);
  const quoteBody = {
    ...body,
    paymentMethod: "payhere",
    customer: { firstName: "Checkout", lastName: "Customer", email: body.customer?.email || "coupon-preview@example.com", phone: "+94771234567", company: "" },
    fulfilment: { method: body.fulfilment.method, areaId: body.fulfilment.method, address: body.fulfilment.method === "pickup" ? null : { line1: "Checkout quote", city: "Colombo", district: "Colombo", postalCode: "00100", country: "LK" } },
    billingAddress: null,
    gift: { isGift: false, message: "" },
    note: "",
  };
  delete quoteBody.acceptedTotalMinor;
  return validateOrderInput(quoteBody);
}
