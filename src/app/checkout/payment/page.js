import { Suspense } from "react";
import PaymentStatus from "@/components/checkout/PaymentStatus";

export const metadata = { title: "Review payment | Colour Press", robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };
export default function PaymentPage() {
  return <Suspense fallback={<div className="min-h-screen animate-pulse bg-[#f4f3f0]" />}><PaymentStatus review /></Suspense>;
}
