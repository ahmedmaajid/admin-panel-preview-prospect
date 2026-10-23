import TrackOrder from "@/components/tracking/TrackOrder";

export const metadata = {
  title: "Track your order",
  description: "Follow your Colour Press order from confirmation through preparation and delivery.",
  robots: { index: false, follow: false },
};

export default function TrackOrderPage() {
  return <TrackOrder />;
}
