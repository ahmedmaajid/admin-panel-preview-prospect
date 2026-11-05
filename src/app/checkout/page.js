import { Suspense } from "react";
import { connection } from "next/server";
import CheckoutView from "@/components/checkout/CheckoutView";
import connectDB from "@/lib/mongodb";
import AddOn from "@/models/AddOn";
import { ORDER_ADDON_SLUGS } from "@/lib/checkout-addons";

export const metadata = { title: "Checkout", robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };

async function CheckoutContent() {
  await connection();
  let checkoutAddons = [];
  let addonsUnavailable = false;
  try {
    await connectDB();
    const rows = await AddOn.find({ slug: { $in: ORDER_ADDON_SLUGS }, isActive: true, showAtCheckout: true })
      .select("slug name price isActive showAtCheckout -_id").sort({ order: 1, name: 1 }).lean();
    checkoutAddons = rows.map(({ slug, name, price, isActive, showAtCheckout }) => ({ slug, name, price, isActive, showAtCheckout }));
  } catch {
    addonsUnavailable = true;
  }
  return <CheckoutView checkoutAddons={checkoutAddons} addonsUnavailable={addonsUnavailable} />;
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <CheckoutContent />
    </Suspense>
  );
}
