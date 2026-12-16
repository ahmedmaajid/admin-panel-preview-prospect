import { NextResponse } from "next/server";
import { requireActiveAdmin, isSameOrigin } from "@/lib/admin-request";
import { boundedText, requireBrowserOrigin } from "@/lib/checkout-security";
import connectDB from "@/lib/mongodb";
import BindingPricingSettings from "@/models/BindingPricingSettings";
import { BINDING_PRICING_KEY, bindingPricingFor, cleanBindingPricing } from "@/lib/binding-pricing";
import { PRICING_TAGS, refreshCatalogueCache } from "@/lib/catalogue-cache";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
  try {
    await connectDB();
    const saved = await BindingPricingSettings.findOne({ key: BINDING_PRICING_KEY }).lean();
    const isSaved = ["bandColours", "ribbonColours", "solidCoverColours", "printedLetteringColours"].every((key) => Array.isArray(saved?.[key]));
    return json({ settings: bindingPricingFor(saved), isSaved });
  } catch {
    return json({ message: "Binding pricing is unavailable." }, 503);
  }
}

export async function PUT(request) {
  try { requireBrowserOrigin(request); } catch { return json({ message: "Request not allowed." }, 403); }
  const actor = await requireActiveAdmin(request);
  if (!actor || !isSameOrigin(request)) return json({ message: "Please sign in again." }, 401);
  try {
    const body = cleanBindingPricing(JSON.parse(await boundedText(request, 48 * 1024)));
    await connectDB();
    const settings = await BindingPricingSettings.findOneAndUpdate(
      { key: BINDING_PRICING_KEY },
      { $set: { ...body, updatedBy: String(actor.admin._id) }, $setOnInsert: { key: BINDING_PRICING_KEY } },
      { upsert: true, returnDocument: "after", runValidators: true },
    ).lean();
    const cacheInvalidation = await refreshCatalogueCache({ operation: "binding-pricing.update", tags: PRICING_TAGS });
    return json({ settings: bindingPricingFor(settings), isSaved: true, message: "Price and colour options saved. Product customisation and new orders now use the updated choices.", cacheInvalidation });
  } catch (error) {
    return json({ message: error instanceof SyntaxError ? "Invalid request." : error.message || "Could not save binding pricing." }, 400);
  }
}
