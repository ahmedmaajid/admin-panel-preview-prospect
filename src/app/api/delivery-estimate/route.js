import { NextResponse } from "next/server";
import { currentDeliveryEstimate } from "@/lib/delivery-estimate";

export async function GET() {
  try {
    const estimate = await currentDeliveryEstimate();
    return NextResponse.json({ estimate }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ message: "Delivery dates are unavailable right now." }, { status: 503 });
  }
}
