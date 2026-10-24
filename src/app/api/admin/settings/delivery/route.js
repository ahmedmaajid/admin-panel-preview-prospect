import { NextResponse } from "next/server";
import { requireActiveAdmin, isSameOrigin } from "@/lib/admin-request";
import { boundedText, requireBrowserOrigin } from "@/lib/checkout-security";
import connectDB from "@/lib/mongodb";
import DeliverySettings from "@/models/DeliverySettings";
import { DEFAULT_DELIVERY_SETTINGS, getDeliverySettings } from "@/lib/delivery-estimate";
import { calculateDeliveryEstimate } from "@/lib/delivery-dates";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const validDays = (value) => Number.isInteger(value) && value >= 1 && value <= 60;

function clean(body) {
  const normalMinWorkingDays = Number(body.normalMinWorkingDays);
  const normalMaxWorkingDays = Number(body.normalMaxWorkingDays);
  const temporaryOverride = {
    enabled: body.temporaryOverride?.enabled === true,
    minWorkingDays: Number(body.temporaryOverride?.minWorkingDays),
    maxWorkingDays: Number(body.temporaryOverride?.maxWorkingDays),
    startsOn: String(body.temporaryOverride?.startsOn || ""),
    endsOn: String(body.temporaryOverride?.endsOn || ""),
  };
  const nonWorkingDays = Array.isArray(body.nonWorkingDays) ? body.nonWorkingDays.map((row) => ({
    date: String(row?.date || ""), name: String(row?.name || "").trim().slice(0, 80), excluded: true,
  })) : [];
  if (!validDays(normalMinWorkingDays) || !validDays(normalMaxWorkingDays) || normalMinWorkingDays > normalMaxWorkingDays) throw new Error("Enter a normal range from 1 to 60 working days.");
  if (!validDays(temporaryOverride.minWorkingDays) || !validDays(temporaryOverride.maxWorkingDays) || temporaryOverride.minWorkingDays > temporaryOverride.maxWorkingDays) throw new Error("Enter a valid temporary range.");
  if (temporaryOverride.enabled && (!datePattern.test(temporaryOverride.startsOn) || !datePattern.test(temporaryOverride.endsOn) || temporaryOverride.startsOn > temporaryOverride.endsOn)) throw new Error("Choose a valid start and end date for the temporary range.");
  if (nonWorkingDays.some((row) => !datePattern.test(row.date) || !row.name)) throw new Error("Each non-working day needs a date and name.");
  if (new Set(nonWorkingDays.map((row) => row.date)).size !== nonWorkingDays.length) throw new Error("Each non-working date can be added once.");
  return { normalMinWorkingDays, normalMaxWorkingDays, temporaryOverride, nonWorkingDays };
}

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
    const update = clean(body);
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
