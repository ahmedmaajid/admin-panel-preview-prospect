import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import { limitCheckout, requestNetwork } from "@/lib/checkout-security";

const response = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  try {
    await limitCheckout(`track:${requestNetwork(request)}`, 30, 600);
    const token = request.nextUrl.searchParams.get("id")?.trim().toUpperCase();
    if (!/^CPTRK-[A-F0-9]{32}$/.test(token || "")) return response({ message: "We couldn't find an order for that tracking ID." }, 404);
    await connectDB();
    // The ID is issued only after a verified capture. Keep it usable if the
    // order is later cancelled or refunded, so customers can still see updates.
    const order = await Order.findOne({ trackingId: token })
      .select("orderReference orderId trackingId trackingActivatedAt status statusEvents createdAt fulfilment.type items.name items.quantity paymentMode")
      .lean();
    if (!order) return response({ message: "We couldn't find an order for that tracking ID." }, 404);
    return response({ order: {
      reference: order.orderReference || order.orderId,
      trackingId: order.trackingId,
      status: order.status,
      placedAt: order.createdAt,
      confirmedAt: order.trackingActivatedAt,
      fulfilment: order.fulfilment?.type,
      items: order.items.map(({ name, quantity }) => ({ name, quantity })),
      history: (order.statusEvents || []).map(({ to, at }) => ({ status: to, at })),
      sandbox: order.paymentMode === "sandbox",
    } });
  } catch (error) {
    return response({ message: error.status === 429 ? "Too many searches. Please try again later." : "Tracking is temporarily unavailable." }, error.status || 503);
  }
}
