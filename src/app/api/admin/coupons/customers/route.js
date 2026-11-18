import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { normalizeCustomerEmail } from "@/lib/coupon";
import connectDB from "@/lib/mongodb";
import Coupon from "@/models/Coupon";
import Order from "@/models/Order";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const pageSize = 25;
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const normalizedEmailExpr = { $toLower: { $trim: { input: { $ifNull: ["$customer.email", ""] } } } };

function customerPipeline({ query = "", email = "", page = 1 } = {}) {
  const pipeline = [
    { $addFields: { _normalizedEmail: normalizedEmailExpr } },
    { $addFields: { _customerKey: { $cond: [{ $ne: ["$_normalizedEmail", ""] }, { $concat: ["email:", "$_normalizedEmail"] }, { $concat: ["missing:", { $ifNull: ["$customer.phone", ""] }, "|", { $ifNull: ["$customer.name", ""] }] }] } } },
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: { _id: "$_customerKey", normalizedEmail: { $first: "$_normalizedEmail" }, email: { $first: "$customer.email" }, name: { $first: "$customer.name" }, phone: { $first: "$customer.phone" }, totalOrders: { $sum: 1 }, lastOrderAt: { $max: "$createdAt" } } },
  ];
  if (email) pipeline.push({ $match: { normalizedEmail: email } });
  if (query) pipeline.push({ $match: { $or: [
    { name: { $regex: query, $options: "i" } }, { email: { $regex: query, $options: "i" } }, { phone: { $regex: query, $options: "i" } },
  ] } });
  pipeline.push({ $facet: {
    metadata: [{ $count: "total" }],
    rows: [{ $sort: { lastOrderAt: -1, _id: 1 } }, ...(email ? [] : [{ $skip: (page - 1) * pageSize }, { $limit: pageSize }])],
  } });
  return pipeline;
}

export async function GET(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const params = request.nextUrl.searchParams;
    const email = normalizeCustomerEmail(params.get("email") || "");
    const query = escapeRegex(String(params.get("q") || "").trim().slice(0, 80));
    const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), 10000);
    if (email) {
      const [result = { rows: [] }] = await Order.aggregate(customerPipeline({ email }));
      const customer = result.rows[0];
      if (!customer) return json({ message: "Customer not found in the order history." }, 404);
      const coupons = await Coupon.find({ normalizedEmail: email }).sort({ createdAt: -1, _id: -1 }).lean();
      return json({ customer: { ...customer, canReceiveCoupons: true }, coupons: coupons.map(coupon => ({ ...coupon, status: coupon.status || "legacy" })) });
    }
    const [result = { rows: [], metadata: [] }] = await Order.aggregate(customerPipeline({ query, page }));
    const customers = result.rows || [];
    const emails = customers.map(row => row.normalizedEmail).filter(Boolean);
    const countRows = emails.length ? await Coupon.aggregate([
      { $match: { normalizedEmail: { $in: emails } } },
      { $group: { _id: "$normalizedEmail", issued: { $sum: 1 }, redeemed: { $sum: { $cond: [{ $eq: ["$status", "redeemed"] }, 1, 0] } } } },
    ]) : [];
    const counts = new Map(countRows.map(row => [row._id, row]));
    const rows = customers.map(customer => ({ ...customer, canReceiveCoupons: Boolean(customer.normalizedEmail), couponCount: counts.get(customer.normalizedEmail)?.issued || 0, redeemedCouponCount: counts.get(customer.normalizedEmail)?.redeemed || 0 }));
    return json({ customers: rows, count: result.metadata?.[0]?.total || 0, page, pageSize });
  } catch { return json({ message: "Customers are unavailable right now." }, 503); }
}
