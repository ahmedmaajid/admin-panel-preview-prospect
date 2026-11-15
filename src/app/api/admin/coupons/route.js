import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseCouponInput } from "@/lib/coupon";
import connectDB from "@/lib/mongodb";
import Coupon from "@/models/Coupon";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
async function prepareIndex() {
  await Coupon.collection.createIndex({ code: 1 }, { unique: true, name: "coupon_code_unique" });
}
async function readBody(request) {
  if (Number(request.headers.get("content-length") || 0) > 12000) return { error: "Promo code details are too large." };
  try { return { body: JSON.parse(await request.text()) }; } catch { return { error: "Invalid promo code details." }; }
}

export async function GET(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    return json({ coupons });
  } catch { return json({ message: "Unable to load promo codes. Please retry." }, 503); }
}

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { body, error } = await readBody(request);
    if (error) return json({ message: error }, 413);
    const parsed = parseCouponInput(body);
    if (parsed.error) return json({ message: parsed.error }, 400);
    await prepareIndex();
    const coupon = await Coupon.create(parsed.data);
    return json({ coupon: coupon.toObject() }, 201);
  } catch (error) {
    if (error.code === 11000) return json({ message: "That promo code is already in use." }, 409);
    if (error.name === "ValidationError" || error.name === "CastError") return json({ message: "Check the promo code details." }, 400);
    return json({ message: "Unable to save this promo code. Please retry." }, 503);
  }
}
