import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseCouponInput } from "@/lib/coupon";
import connectDB from "@/lib/mongodb";
import Coupon from "@/models/Coupon";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validId = id => /^[a-f0-9]{24}$/i.test(id);

export async function PATCH(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid promo code." }, 400);
    if (Number(request.headers.get("content-length") || 0) > 12000) return json({ message: "Promo code details are too large." }, 413);
    let body;
    try { body = JSON.parse(await request.text()); } catch { return json({ message: "Invalid promo code details." }, 400); }
    const parsed = parseCouponInput(body);
    if (parsed.error) return json({ message: parsed.error }, 400);
    await Coupon.collection.createIndex({ code: 1 }, { unique: true, name: "coupon_code_unique" });
    const coupon = await Coupon.findByIdAndUpdate(id, { $set: parsed.data }, { new: true, runValidators: true }).lean();
    if (!coupon) return json({ message: "Promo code not found." }, 404);
    return json({ coupon });
  } catch (error) {
    if (error.code === 11000) return json({ message: "That promo code is already in use." }, 409);
    if (error.name === "ValidationError" || error.name === "CastError") return json({ message: "Check the promo code details." }, 400);
    return json({ message: "Unable to update this promo code. Please retry." }, 503);
  }
}

export async function DELETE(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid promo code." }, 400);
    const coupon = await Coupon.findByIdAndDelete(id);
    if (!coupon) return json({ message: "Promo code not found." }, 404);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch { return json({ message: "Unable to remove this promo code. Please retry." }, 503); }
}
