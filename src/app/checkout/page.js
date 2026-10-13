import { Suspense } from "react";
import CheckoutView from "@/components/checkout/CheckoutView";

export const metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <CheckoutView />
    </Suspense>
  );
}
