import TrackOrder from "@/components/tracking/TrackOrder";
import { supportMetadata } from "@/lib/support-seo";

export const metadata = supportMetadata("/track-order", "Track your order", "Enter your Colour Press tracking ID to check your personalised stationery order from confirmation through preparation and delivery.", false);

export default function TrackOrderPage() {
  return <TrackOrder />;
}
