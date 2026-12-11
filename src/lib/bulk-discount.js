export const BULK_DISCOUNT_MIN_QUANTITY = 10;
export const BULK_DISCOUNT_PERCENT = 10;

export function stockVariationKey(productKey, optionGroups = [], selections = {}) {
  const tracked = [];
  for (const group of optionGroups) {
    const groupKey = group.key || group.groupKey;
    if (Array.isArray(group.choices)) {
      for (const choice of group.choices) if (choice.tracksStock) tracked.push(`${groupKey}:${choice.key}`);
      continue;
    }
    const selectedKeys = Array.isArray(selections[groupKey]) ? selections[groupKey] : [];
    for (const key of selectedKeys) {
      const choice = (group.options || []).find((option) => option.key === key);
      if (choice?.tracksStock) tracked.push(`${groupKey}:${choice.key}`);
    }
  }
  if (!tracked.length) return "";
  tracked.sort();
  return `${productKey}|${tracked.join("|")}`;
}

export function calculateBulkDiscountAllocations(lines) {
  const groups = new Map();
  for (const [index, line] of lines.entries()) {
    if (!line.variationKey || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || !Number.isSafeInteger(line.unitMinor) || line.unitMinor < 0) continue;
    const rows = groups.get(line.variationKey) || [];
    rows.push({ ...line, index });
    groups.set(line.variationKey, rows);
  }

  const allocations = lines.map(() => 0);
  for (const rows of groups.values()) {
    if (rows.reduce((sum, line) => sum + line.quantity, 0) < BULK_DISCOUNT_MIN_QUANTITY) continue;
    for (const line of rows) allocations[line.index] = Math.round(line.unitMinor * line.quantity * BULK_DISCOUNT_PERCENT / 100);
  }
  return allocations;
}

export function calculateBulkDiscountMinor(lines) {
  return calculateBulkDiscountAllocations(lines).reduce((sum, amount) => sum + amount, 0);
}

export function cartBulkDiscountMinor(items, getLineTotal = (item) => item.price ?? item.unitPrice ?? 0) {
  const lines = [];
  for (const item of items || []) {
    const product = item?.checkoutProduct;
    const config = item?.config || {};
    const variationKey = stockVariationKey(product?.slug || config.sku || "", product?.optionGroups || [], config.optionSelections || {});
    if (!variationKey || !Number.isInteger(item.qty) || item.qty < 1) continue;
    const lineMinor = Math.round(Number(getLineTotal(item)) * 100);
    lines.push({ variationKey, quantity: item.qty, unitMinor: Math.round(lineMinor / item.qty) });
  }
  return calculateBulkDiscountMinor(lines);
}
