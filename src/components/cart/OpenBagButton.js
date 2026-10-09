"use client";

import { BagCount, openBag } from "./bag";

export default function OpenBagButton({ className = "" }) {
  return (
    <button
      type="button"
      onClick={openBag}
      aria-controls="cart"
      className={className}
    >
      Bag (<BagCount />)
    </button>
  );
}
