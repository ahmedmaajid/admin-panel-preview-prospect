"use client";

import { useState } from "react";
import { addToBag } from "./bag";

// "Add to cart" text + icon. Shows a short "Added" state after clicking.
export default function AddToCartButton({ item, className = "" }) {
  const [added, setAdded] = useState(false);

  const add = () => {
    addToBag(item);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <button
      type="button"
      onClick={add}
      aria-label={`Add to cart: ${item.title}`}
      className={`inline-flex items-center gap-2 font-glacial text-[13.5px] font-normal text-black transition-opacity hover:opacity-60 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-[17px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {added ? (
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        ) : (
          <>
            <circle cx="9" cy="20" r="1.2" />
            <circle cx="18" cy="20" r="1.2" />
            <path d="M2.5 3.5h2.6l2.3 11.2a1.6 1.6 0 0 0 1.6 1.3h8.3a1.6 1.6 0 0 0 1.6-1.2l1.6-7H6" />
          </>
        )}
      </svg>
      <span aria-live="polite">{added ? "Added" : "Add to cart"}</span>
    </button>
  );
}
