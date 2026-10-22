"use client";

import { useEffect, useState } from "react";

// Any button can open the bag drawer. The drawer broadcasts the item count
// so the navbar badge and the hero "Bag (n)" label stay in step.
export const OPEN_BAG_EVENT = "bag:open";
export const BAG_COUNT_EVENT = "bag:count";
export const ADD_BAG_EVENT = "bag:add";
export const BUY_NOW_EVENT = "bag:buy";

export function openBag() {
  window.dispatchEvent(new Event(OPEN_BAG_EVENT));
}

export function addToBag(item) {
  window.dispatchEvent(new CustomEvent(ADD_BAG_EVENT, { detail: item }));
}

// Check out this item on its own. The saved bag is left as it is.
export function buyNow(item) {
  const line = { ...item, qty: item.qty > 0 ? item.qty : 1 };
  sessionStorage.setItem("cp-buy-now", JSON.stringify([line]));
  window.location.href = "/checkout?buy=1";
}

function readSavedCount() {
  if (typeof window === "undefined") return 0;
  try {
    const saved = JSON.parse(localStorage.getItem("cp-bag") || "[]");
    return Array.isArray(saved) ? saved.reduce((total, item) => total + (Number.isInteger(item?.qty) && item.qty > 0 ? item.qty : 0), 0) : 0;
  } catch {
    return 0;
  }
}

export function BagCount({ className = "" }) {
  const [count, setCount] = useState(readSavedCount);

  useEffect(() => {
    const onCount = (event) => setCount(event.detail ?? 0);
    const onStorage = (event) => {
      if (event.key === "cp-bag") setCount(readSavedCount());
    };
    window.addEventListener(BAG_COUNT_EVENT, onCount);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(BAG_COUNT_EVENT, onCount);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return <span className={className}>{count}</span>;
}

// Returns a number that goes up every time something is added.
// Use it as a React `key` to replay a CSS animation (e.g. the navbar bag pop).
export function useBagBump() {
  const [bump, setBump] = useState(0);
  useEffect(() => {
    const onAdd = () => setBump((n) => n + 1);
    window.addEventListener(ADD_BAG_EVENT, onAdd);
    return () => window.removeEventListener(ADD_BAG_EVENT, onAdd);
  }, []);
  return bump;
}
