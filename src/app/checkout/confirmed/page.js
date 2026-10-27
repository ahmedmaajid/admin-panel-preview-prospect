import { Suspense } from "react";
import PaymentStatus from "@/components/checkout/PaymentStatus";

export const metadata = { title: "Order status | Colour Press", robots: { index: false, follow: false, googleBot: { index: false, follow: false } }, referrer: "no-referrer" };
export default function ConfirmedPage() {
  return <Suspense fallback={<div className="min-h-screen animate-pulse bg-[#f4f3f0]" />}><PaymentStatus /></Suspense>;
}
