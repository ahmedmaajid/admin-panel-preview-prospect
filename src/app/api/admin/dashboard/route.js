import { NextResponse } from "next/server";
import { requireActiveAdmin } from "@/lib/admin-request";
import Order from "@/models/Order";


export async function GET(request) {
  try {
    if (!await requireActiveAdmin(request)) return NextResponse.json({ message: "Please sign in again." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const orders = await Order.find().sort({ createdAt: -1 }).limit(6).lean();
    const processing = await Order.countDocuments({ status: "processing" });
    return NextResponse.json({
      demo: false,
      stats: [
        { label: "New orders", value: String(await Order.countDocuments({ status: "pending" })), detail: "Awaiting confirmation" },
        { label: "In production", value: String(processing), detail: "Currently in production" },
        { label: "Orders", value: String(await Order.countDocuments()), detail: "All time" },
      ],
      orders: orders.map((order) => ({ id: order.orderId, customer: order.customer.name, item: order.items[0]?.name || "Order", status: order.status, total: `LKR ${order.total.toLocaleString("en-LK")}` })),
      fulfilment: { count: processing, detail: "Orders currently in production." },
    });
  } catch {
    return NextResponse.json({ message: "The dashboard is unavailable." }, { status: 503 });
  }
}
