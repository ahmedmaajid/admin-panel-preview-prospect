import connectDB from "@/lib/mongodb";
import DeliverySettings from "@/models/DeliverySettings";
import { calculateDeliveryEstimate } from "@/lib/delivery-dates";

export const DEFAULT_DELIVERY_SETTINGS = Object.freeze({
  key: "delivery",
  normalMinWorkingDays: 7,
  normalMaxWorkingDays: 10,
  temporaryOverride: { enabled: false, minWorkingDays: 7, maxWorkingDays: 10, startsOn: "", endsOn: "" },
  nonWorkingDays: [],
});

export async function getDeliverySettings() {
  await connectDB();
  const saved = await DeliverySettings.findOne({ key: "delivery" }).lean();
  return saved || DEFAULT_DELIVERY_SETTINGS;
}

export async function currentDeliveryEstimate(at = new Date()) {
  return calculateDeliveryEstimate(await getDeliverySettings(), at);
}
