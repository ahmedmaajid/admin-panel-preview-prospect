import { digest } from "./payment-core.js";

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
  return value;
}

export function checkoutIdentity(body, ownerHash, mode, key, afterOrderId = "") {
  const requestHash = digest(JSON.stringify(canonical(body)));
  const suffix = afterOrderId ? `:after:${afterOrderId}` : "";
  return { requestHash, idempotencyHash: digest(`${ownerHash}:${key}${suffix}`), activeCheckoutKey: digest(`${ownerHash}:${mode}:${requestHash}${suffix}`) };
}

export function resemblesPurchase(body, order, requestHash) {
  if (order.requestHash === requestHash) return true;
  const products = (items, field) => [...new Set((items || []).map((item) => item[field]).filter(Boolean))].sort().join("|");
  const previous = order.checkoutInput ? products(order.checkoutInput.items, "productSlug") : products(order.items, "productCode");
  return Boolean(previous && products(body.items, "productSlug") === previous);
}
