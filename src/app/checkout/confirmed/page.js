"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useSyncExternalStore } from "react";
import { lkr } from "@/lib/checkout";
import { site } from "@/lib/site";

function Confirmed() {
  const params = useSearchParams();
  const number = params.get("order") || "";
  const raw = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("storage", onStoreChange);
      return () => window.removeEventListener("storage", onStoreChange);
    },
    () => localStorage.getItem("cp-orders") || "[]",
    () => null,
  );

  useEffect(() => {
    const buy = sessionStorage.getItem("cp-last-order-buy") === "1";
    if (buy) sessionStorage.removeItem("cp-buy-now");
    else {
      localStorage.setItem("cp-bag", "[]");
      window.dispatchEvent(new CustomEvent("bag:sync", { detail: [] }));
    }
  }, [number]);

  if (raw == null) return <div className="min-h-screen bg-white" />;
  let orders = [];
  try {
    orders = JSON.parse(raw);
  } catch {
    orders = [];
  }
  const order = Array.isArray(orders) ? orders.find((row) => row.number === number) : null;

  return (
    <main className="min-h-screen bg-white px-5 py-16 font-montreal text-[#111]">
      <div className="mx-auto max-w-[640px]">
        <p className="text-[22px] font-medium">Order confirmed. Thank you for shopping with Colour Press.</p>
        <p className="mt-3 text-[16px] font-normal">Your order #{number} has been received.</p>
        {order && (
          <div className="mt-8 space-y-3 text-[14px] font-normal">
            {order.items.map((item) => (
              <p key={item.key}>
                {item.qty} x {item.title}
                {item.options ? `, ${item.options}` : ""} {lkr(item.lineTotal)}
              </p>
            ))}
            <p>Total {lkr(order.total)}</p>
            {order.delivery?.method === "pickup" ? (
              <p>Pickup</p>
            ) : (
              <p>
                {order.delivery?.address}, {order.delivery?.city}, {order.delivery?.district} {order.delivery?.postal}
              </p>
            )}
            <p>{order.estimate}</p>
          </div>
        )}
        <p className="mt-8 text-[14px]">
          Colour Press {site.contact.phone}
        </p>
        <Link href="/shop" className="mt-6 inline-block text-[14px] underline">
          Back to shop
        </Link>
      </div>
    </main>
  );
}

export default function ConfirmedPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <Confirmed />
    </Suspense>
  );
}
