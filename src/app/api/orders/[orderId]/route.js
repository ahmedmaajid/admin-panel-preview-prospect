import { NextResponse } from "next/server";
import { privateOrder, receiptFor } from "@/lib/order-access";
import { requireOwner, limitCheckout } from "@/lib/checkout-security";
import { CheckoutError } from "@/lib/payment-core";

export async function GET(request, { params }) {
  try {
    await limitCheckout(`status:${requireOwner(request)}`, 120, 600);
    const order = await privateOrder(request, (await params).orderId);
    return NextResponse.json({ order: receiptFor(order) }, { headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
  } catch (error) {
    return NextResponse.json({ message: error instanceof CheckoutError ? error.message : "Order details are temporarily unavailable." }, { status: error.status || 503, headers: { "Cache-Control": "no-store" } });
  }
}
