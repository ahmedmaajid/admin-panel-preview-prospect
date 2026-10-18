"use client";

import { useEffect, useRef, useState } from "react";
import { addToBag } from "./bag";

// "Add to cart" text + icon. Shows a short "Added" state after clicking.
export default function AddToCartButton({ item, className = "" }) {
  const [added, setAdded] = useState(false);
  const resetTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const add = () => {
    addToBag(item);
    setAdded(true);
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <button
      type="button"
      onClick={add}
      aria-label={`Add to cart: ${item.title}`}
      className={`inline-flex items-center gap-2 whitespace-nowrap font-glacial text-[13.5px] font-normal text-black transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-teal-dark ${className}`}
    >
      <span className={`relative grid size-5 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-300 motion-reduce:transition-none ${added ? "scale-110 bg-brand-teal/15 text-brand-teal-dark" : "scale-100 bg-transparent"}`} aria-hidden="true">
        {added && <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-brand-teal/25 [animation-duration:650ms] [animation-iteration-count:1] motion-reduce:hidden" />}
      <svg viewBox="0 0 24 24" className="relative size-[17px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
      </span>
      <span aria-live="polite" className={`transition-colors duration-300 motion-reduce:transition-none ${added ? "text-brand-teal-dark" : ""}`}>{added ? "Added" : "Add to cart"}</span>
    </button>
  );
}
