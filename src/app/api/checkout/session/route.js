import { NextResponse } from "next/server";
import { attachOwner, requireBrowserOrigin, limitCheckout, requestNetwork } from "@/lib/checkout-security";
import { CheckoutError } from "@/lib/payment-core";

export async function POST(request) {
  try {
    requireBrowserOrigin(request);
    await limitCheckout(`session:${requestNetwork(request)}`, 120, 600);
    return attachOwner(NextResponse.json({ ready: true }, { headers: { "Cache-Control": "no-store" } }), request);
  } catch (error) {
    return NextResponse.json({ message: error instanceof CheckoutError ? error.message : "Checkout unavailable." }, { status: error.status || 503 });
  }
}
