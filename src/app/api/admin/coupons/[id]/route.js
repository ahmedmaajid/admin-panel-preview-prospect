import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import Coupon from "@/models/Coupon";
import Order from "@/models/Order";
import { couponStatus } from "@/lib/coupon-status";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validId = id => /^[a-f0-9]{24}$/i.test(id);

export async function GET(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid coupon." }, 400);
    const coupon = await Coupon.findById(id).lean();
    if (!coupon) return json({ message: "Coupon not found." }, 404);
    const order = coupon.redeemedOrderId
      ? await Order.findById(coupon.redeemedOrderId).select("orderId orderReference createdAt total totalMinor paymentStatus status").lean()
      : coupon.reservedOrderId ? await Order.findOne({ orderId: coupon.reservedOrderId }).select("orderId orderReference createdAt total totalMinor paymentStatus status").lean() : null;
    return json({ coupon: { ...coupon, status: couponStatus(coupon) }, order });
  } catch { return json({ message: "Coupon details are unavailable." }, 503); }
}

export async function PATCH(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid coupon." }, 400);
    let body;
    try { body = await request.json(); } catch { return json({ message: "Invalid request." }, 400); }
    if (!body || Object.keys(body).length !== 1 || body.action !== "cancel") return json({ message: "Only active coupons can be cancelled." }, 400);
    const coupon = await Coupon.findOneAndUpdate({ _id: id, status: "active" }, { $set: { status: "cancelled", isActive: false } }, { returnDocument: "after" }).lean();
    if (!coupon) return json({ message: "This coupon is no longer active and cannot be cancelled." }, 409);
    return json({ coupon });
  } catch { return json({ message: "Unable to cancel this coupon. Please retry." }, 503); }
}
