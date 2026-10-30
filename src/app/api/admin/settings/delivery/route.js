import { NextResponse } from "next/server";
import { requireActiveAdmin, isSameOrigin } from "@/lib/admin-request";
import { boundedText, requireBrowserOrigin } from "@/lib/checkout-security";
import connectDB from "@/lib/mongodb";
import DeliverySettings from "@/models/DeliverySettings";
import { DEFAULT_DELIVERY_SETTINGS, getDeliverySettings } from "@/lib/delivery-estimate";
import { calculateDeliveryEstimate } from "@/lib/delivery-dates";
import { cleanDeliverySettings } from "@/lib/delivery-settings";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
  try {
    const settings = await getDeliverySettings();
    return json({ settings, preview: calculateDeliveryEstimate(settings) });
  } catch { return json({ message: "Delivery settings are unavailable." }, 503); }
}

export async function PUT(request) {
  try { requireBrowserOrigin(request); } catch { return json({ message: "Request not allowed." }, 403); }
  const actor = await requireActiveAdmin(request);
  if (!actor || !isSameOrigin(request)) return json({ message: "Please sign in again." }, 401);
  try {
    const body = JSON.parse(await boundedText(request, 20000));
    const update = cleanDeliverySettings(body);
    await connectDB();
    const settings = await DeliverySettings.findOneAndUpdate(
      { key: "delivery" },
      { $set: { ...update, updatedBy: String(actor.admin._id) }, $setOnInsert: { key: DEFAULT_DELIVERY_SETTINGS.key } },
      { upsert: true, returnDocument: "after", runValidators: true }
    ).lean();
    return json({ settings, preview: calculateDeliveryEstimate(settings), message: "Delivery settings saved. New orders will use this schedule." });
  } catch (error) {
    return json({ message: error instanceof SyntaxError ? "Invalid request." : error.message || "Could not save delivery settings." }, 400);
  }
}
