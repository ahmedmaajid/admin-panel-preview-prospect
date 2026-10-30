import connectDB from "@/lib/mongodb";
import DeliverySettings from "@/models/DeliverySettings";
import { calculateDeliveryEstimate } from "@/lib/delivery-dates";
import { deliverySettingsFor } from "./delivery-settings.js";
export { DEFAULT_DELIVERY_SETTINGS } from "./delivery-settings.js";

export async function getDeliverySettings() {
  await connectDB();
  const saved = await DeliverySettings.findOne({ key: "delivery" }).lean();
  return deliverySettingsFor(saved);
}

export async function currentDeliveryEstimate(at = new Date()) {
  return calculateDeliveryEstimate(await getDeliverySettings(), at);
}
