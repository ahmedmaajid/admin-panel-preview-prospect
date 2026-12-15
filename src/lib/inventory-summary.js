function stockStatus(remaining) {
  if (remaining < 1) return { key: "sold-out", label: "Sold out" };
  if (remaining <= 3) return { key: "critical", label: `Only ${remaining} left` };
  if (remaining < 7) return { key: "low", label: "Low stock" };
  return { key: "in-stock", label: "In stock" };
}

function movementKey(productId, groupKey, choiceKey) {
  return `${String(productId)}:${groupKey}:${choiceKey}`;
}

// Turns the catalogue choices and applied sale totals into the shape used by
// the admin page. This stays database-agnostic so the page does not need to
// make a request for each product or variant.
export function buildInventorySummary(products = [], movements = []) {
  const purchasedByChoice = new Map(
    movements.map((movement) => [
      movementKey(movement._id?.productId, movement._id?.groupKey, movement._id?.choiceKey),
      Number(movement.purchased) || 0,
    ]),
  );

  return products.map((product) => ({
    id: String(product._id),
    name: product.name,
    slug: product.slug,
    isActive: product.isActive !== false,
    acceptingOrders: product.acceptingOrders !== false,
    groups: (product.optionGroups || []).map((group) => ({
      key: group.key,
      name: group.name,
      options: (group.options || []).filter((option) => option.tracksStock).map((option) => {
        const remaining = Math.max(0, Number(option.stockQuantity) || 0);
        const purchased = purchasedByChoice.get(movementKey(product._id, group.key, option.key)) || 0;
        return {
          key: option.key,
          name: option.name,
          hex: option.hex || "",
          remaining,
          purchased,
          status: stockStatus(remaining),
        };
      }),
    })).filter((group) => group.options.length > 0),
  })).filter((product) => product.groups.length > 0);
}

