"use client";

import { useState } from "react";
import CustomisePanel from "@/components/product/CustomisePanel";
import { savedSelection } from "@/lib/cart-customisation";

export default function CheckoutCustomisation({ item, product, onSave, onCancel }) {
  const [selection, setSelection] = useState(() => savedSelection(product, item));
  return <CustomisePanel
    product={product}
    qty={item.qty}
    editItem={item}
    selection={{ ...selection, price: product.prices[selection.cover] }}
    onSelect={(patch) => setSelection((current) => ({ ...current, ...patch }))}
    onPageChange={(innerPage) => setSelection((current) => ({ ...current, innerPage }))}
    onSave={onSave}
    onCancel={onCancel}
  />;
}
