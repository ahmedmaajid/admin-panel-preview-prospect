import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { normalizeCustomerEmail, parseCouponInput } from "@/lib/coupon";
import connectDB from "@/lib/mongodb";
import Coupon from "@/models/Coupon";
import Order from "@/models/Order";
import { releaseTerminalCouponReservation } from "@/lib/coupon-lifecycle";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const safePage = value => Math.min(Math.max(Number(value) || 1, 1), 10000);
const pageSize = 25;
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
async function readBody(request) {
  if (Number(request.headers.get("content-length") || 0) > 12000) return { error: "Coupon details are too large." };
  try { return { body: JSON.parse(await request.text()) }; } catch { return { error: "Invalid coupon details." }; }
}
async function prepareIndexes() {
  await Coupon.collection.createIndex({ code: 1 }, { unique: true, name: "coupon_code_unique" });
  await Coupon.collection.createIndex({ normalizedCode: 1 }, { unique: true, partialFilterExpression: { normalizedCode: { $type: "string" } }, name: "coupon_normalized_code_unique" });
  await Coupon.collection.createIndex({ normalizedEmail: 1, createdAt: -1 }, { name: "coupon_customer_history" });
  await Coupon.collection.createIndex({ status: 1, expiresAt: 1 }, { name: "coupon_status_expiry" });
  await Coupon.collection.createIndex({ status: 1, reservedOrderId: 1, reservationExpiresAt: 1 }, { name: "coupon_reservation_owner" });
}

export async function GET(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const params = request.nextUrl.searchParams;
    const q = escapeRegex(String(params.get("q") || "").trim().slice(0, 80));
    const status = String(params.get("status") || "all");
    const filter = {};
    const now = new Date();
    if (status === "active") { filter.status = "active"; filter.isActive = true; filter.$or = [{ expiresAt: null }, { expiresAt: { $gt: now } }]; }
    else if (["reserved", "redeemed", "cancelled"].includes(status)) filter.status = status;
    else if (status === "expired") filter.$or = [{ status: "expired" }, { status: "active", expiresAt: { $lte: now } }];
    else if (status === "legacy") filter.status = { $exists: false };
    if (q) filter.$and = [...(filter.$and || []), { $or: [
      { code: { $regex: q, $options: "i" } }, { normalizedCode: { $regex: q, $options: "i" } },
      { customerName: { $regex: q, $options: "i" } }, { assignedEmail: { $regex: q, $options: "i" } },
    ] }];
    const page = safePage(params.get("page"));
    let [coupons, count] = await Promise.all([
      Coupon.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
      Coupon.countDocuments(filter),
    ]);
    const stale = coupons.filter(coupon => coupon.status === "reserved" && coupon.reservationExpiresAt && new Date(coupon.reservationExpiresAt) <= now);
    if (stale.length && process.env.COLOURPRESS_READ_ONLY_PREVIEW !== "1") {
      await Promise.all(stale.map(coupon => releaseTerminalCouponReservation(Coupon, Order, coupon.reservedOrderId, now)));
      coupons = await Coupon.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean();
    }
    const data = coupons.map(coupon => ({ ...coupon, status: coupon.status || "legacy" }));
    return json({ coupons: data, count, page, pageSize });
  } catch { return json({ message: "Coupons are unavailable right now." }, 503); }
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
    if (body.code && await Coupon.exists({ $or: [{ normalizedCode: parsed.data.normalizedCode }, { code: parsed.data.code }] })) return json({ message: "That coupon code is already in use." }, 409);
    const email = normalizeCustomerEmail(parsed.data.normalizedEmail);
    const latest = await Order.findOne({ $expr: { $eq: [{ $toLower: { $trim: { input: { $ifNull: ["$customer.email", ""] } } } }, email] } })
      .sort({ createdAt: -1, _id: -1 }).select("customer.name customer.email customer.phone").lean();
    if (!latest) return json({ message: "This customer is no longer available from the order history. Refresh the customer list." }, 404);
    await prepareIndexes();
    const coupon = await Coupon.create({ ...parsed.data, assignedEmail: latest.customer.email, normalizedEmail: email, customerName: latest.customer.name || "", customerPhone: latest.customer.phone || "" });
    return json({ coupon: coupon.toObject() }, 201);
  } catch (error) {
    if (error.code === 11000) return json({ message: "That coupon code is already in use. Try another code." }, 409);
    if (error.name === "ValidationError" || error.name === "CastError") return json({ message: "Check the coupon details." }, 400);
    return json({ message: "Unable to issue this coupon. Please retry." }, 503);
  }
}
