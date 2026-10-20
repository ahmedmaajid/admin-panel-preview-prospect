import { NextResponse } from "next/server";
import { requireActiveAdmin, isSameOrigin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
  try {
    await connectDB();
    const params = request.nextUrl.searchParams;
    const query = String(params.get("q") || "").trim().slice(0, 80);
    const status = String(params.get("status") || "");
    const filter = {};
    if (status && STATUSES.includes(status)) filter.status = status;
    if (query) filter.$or = [{ orderId: { $regex: query, $options: "i" } }, { "customer.name": { $regex: query, $options: "i" } }, { "customer.phone": { $regex: query, $options: "i" } }, { "customer.email": { $regex: query, $options: "i" } }];
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return json({ orders, statuses: STATUSES });
  } catch { return json({ message: "Orders are unavailable right now." }, 503); }
}

export async function PATCH(request) {
  if (!isSameOrigin(request) || !await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ message: "Invalid request." }, 400); }
  if (!STATUSES.includes(body.status)) return json({ message: "Invalid order status." }, 400);
  try {
    await connectDB();
    const order = await Order.findOneAndUpdate({ orderId: String(body.orderId || "") }, { $set: { status: body.status } }, { new: true }).lean();
    return order ? json({ order }) : json({ message: "Order not found." }, 404);
  } catch { return json({ message: "Could not update the order." }, 503); }
}
