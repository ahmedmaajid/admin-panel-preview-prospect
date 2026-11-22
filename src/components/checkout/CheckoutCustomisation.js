"use client";

import { useState } from "react";
import CustomisePanel from "@/components/product/CustomisePanel";
import { savedSelection } from "@/lib/cart-customisation";

export default function CheckoutCustomisation({ item, product, bandColourOptions, ribbonColourOptions, solidCoverColours, printedLetteringColours, onSave, onCancel }) {
  const checkoutProduct = { ...product, bandColourOptions, ribbonColourOptions, solidCoverColours, printedLetteringColours };
  const [selection, setSelection] = useState(() => savedSelection(checkoutProduct, item));
  return <CustomisePanel
    product={checkoutProduct}
    qty={item.qty}
    editItem={item}
    selection={{ ...selection, price: checkoutProduct.prices[selection.cover] }}
    onSelect={(patch) => setSelection((current) => ({ ...current, ...patch }))}
    onPageChange={(innerPage) => setSelection((current) => ({ ...current, innerPage }))}
    onSave={onSave}
    onCancel={onCancel}
  />;
}
