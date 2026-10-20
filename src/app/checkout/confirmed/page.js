"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useSyncExternalStore } from "react";
import OrderReceipt from "@/components/checkout/OrderReceipt";

const subscribe = (callback) => {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
};
const readConfirmation = () => {
  try { return sessionStorage.getItem("cp-order-confirmation") || ""; }
  catch { return ""; }
};
const serverConfirmation = () => null;

function ConfirmationContent() {
  const orderId = useSearchParams().get("order") || "";
  const savedJson = useSyncExternalStore(subscribe, readConfirmation, serverConfirmation);
  const order = useMemo(() => {
    try {
      const saved = JSON.parse(savedJson || "null");
      return saved?.orderId === orderId ? saved : null;
    } catch { return null; }
  }, [savedJson, orderId]);

  useEffect(() => {
    if (!order) return;
    try {
      if (order.buyNow) sessionStorage.removeItem("cp-buy-now");
      else {
        localStorage.setItem("cp-bag", "[]");
        window.dispatchEvent(new CustomEvent("bag:sync", { detail: [] }));
      }
    } catch { /* A blocked storage write must not hide the receipt. */ }
  }, [order]);

  return <OrderReceipt key={orderId} order={order} orderId={orderId} ready={savedJson !== null} />;
}

export default function ConfirmedPage() {
  return <Suspense fallback={<div className="min-h-screen animate-pulse bg-[#f4f3f0]" />}><ConfirmationContent /></Suspense>;
}
