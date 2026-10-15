import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { verifySessionToken } from "@/lib/admin-auth";
import Order from "@/models/Order";
import { demoDashboard } from "@/data/admin-dashboard";

export async function GET(request) {
  if (!verifySessionToken(request.cookies.get("admin_session")?.value)) return NextResponse.json({ message: "Unauthorised." }, { status: 401 });
  try {
    await connectDB();
    const orders = await Order.find().sort({ createdAt: -1 }).limit(6).lean();
    if (!orders.length) return NextResponse.json({ ...demoDashboard, demo: true });
    return NextResponse.json({
      demo: false,
      stats: [
        { label: "New orders", value: String(await Order.countDocuments({ status: "pending" })), detail: "Awaiting confirmation" },
        { label: "In production", value: String(await Order.countDocuments({ status: "processing" })), detail: "Being made today" },
        { label: "Orders", value: String(await Order.countDocuments()), detail: "All time" },
      ],
      orders: orders.map((order) => ({ id: order.orderId, customer: order.customer.name, item: order.items[0]?.name || "Order", status: order.status, total: `LKR ${order.total.toLocaleString("en-LK")}` })),
      fulfilment: { count: orders.filter((order) => order.status === "processing").length, detail: "Orders currently in production." },
    });
  } catch {
    return NextResponse.json({ message: "The dashboard is unavailable." }, { status: 503 });
  }
}
