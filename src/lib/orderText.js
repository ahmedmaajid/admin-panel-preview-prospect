const money = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function rupees(amount) {
  return `LKR ${money.format(amount || 0)}`;
}

// One order message for the product page, the customiser and the bag.
export function orderText({ name, sku, qty = 1, cover, binding, colour, pages, personalisation, addons, total }) {
  return [
    `Hi Colour Press, I'd like to order ${qty} x ${name}.`,
    sku ? `SKU: ${sku}` : null,
    `Quantity: ${qty}`,
    cover ? `Cover: ${cover}` : null,
    colour ? `Colour: ${colour}` : null,
    binding ? `Binding: ${binding}` : null,
    pages ? `Pages: ${pages}` : null,
    personalisation ? `Personalisation: ${personalisation}` : "Personalisation: None",
    `Add-ons: ${addons || "None"}`,
    `Total: ${rupees(total)}`,
  ]
    .filter(Boolean)
    .join("\n");
}
