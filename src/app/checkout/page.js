import { Suspense } from "react";
import { connection } from "next/server";
import CheckoutView from "@/components/checkout/CheckoutView";
import connectDB from "@/lib/mongodb";
import AddOn from "@/models/AddOn";
import { ORDER_ADDON_SLUGS } from "@/lib/checkout-addons";
import BindingPricingSettings from "@/models/BindingPricingSettings";
import { BINDING_PRICING_KEY, bindingPricingFor } from "@/lib/binding-pricing";

export const metadata = { title: "Checkout", robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };

async function CheckoutContent() {
  await connection();
  let checkoutAddons = [];
  let addonsUnavailable = false;
  let accessoryColours = { bandColourOptions: [], ribbonColourOptions: [], solidCoverColours: [], printedLetteringColours: [] };
  try {
    await connectDB();
    const rows = await AddOn.find({ slug: { $in: ORDER_ADDON_SLUGS }, isActive: true, showAtCheckout: true })
      .select("slug name price isActive showAtCheckout -_id").sort({ order: 1, name: 1 }).lean();
    checkoutAddons = rows.map(({ slug, name, price, isActive, showAtCheckout }) => ({ slug, name, price, isActive, showAtCheckout }));
    const pricing = bindingPricingFor(await BindingPricingSettings.findOne({ key: BINDING_PRICING_KEY }).lean());
    accessoryColours = {
      bandColourOptions: pricing.bandColours.filter((row) => row.active),
      ribbonColourOptions: pricing.ribbonColours.filter((row) => row.active),
      solidCoverColours: pricing.solidCoverColours.filter((row) => row.active),
      printedLetteringColours: pricing.printedLetteringColours.filter((row) => row.active),
    };
  } catch {
    addonsUnavailable = true;
  }
  return <CheckoutView checkoutAddons={checkoutAddons} addonsUnavailable={addonsUnavailable} {...accessoryColours} />;
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <CheckoutContent />
    </Suspense>
  );
}
