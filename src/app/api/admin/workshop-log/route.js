import { randomBytes } from "node:crypto";
import { requireActiveAdmin } from "@/lib/admin-request";
import { requireBrowserOrigin, readCheckoutJson } from "@/lib/checkout-security";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import WorkshopOrder from "@/models/WorkshopOrder";
import { workshopCsv, workshopRows } from "@/lib/workshop-log";

const json = (value, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
export async function GET(request) {
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    await connectDB();
    const params = new URL(request.url).searchParams;
    const range = {};
    for (const key of ["from", "to"]) {
      if (!params.get(key)) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(params.get(key)) || !Number.isFinite(Date.parse(params.get(key)))) return json({ message: "Choose valid dates." }, 400);
      const date = new Date(`${params.get(key)}T${key === "from" ? "00:00:00.000" : "23:59:59.999"}+05:30`);
      range[key === "from" ? "$gte" : "$lte"] = date;
    }
    const filter = Object.keys(range).length ? { createdAt: range } : {};
    const [online, offline] = await Promise.all([
      Order.find(filter).select("orderId orderReference channel createdAt customer items status paymentStatus paymentMode paymentReview fulfilment total totalMinor orderAdjustments adminReceivedMinor manualRefundEvents orderAddOns isGift giftMessage").sort({ createdAt: -1 }).limit(10001).lean(),
      WorkshopOrder.find(filter).sort({ createdAt: -1 }).limit(10001).lean(),
    ]);
    if (online.length > 10000 || offline.length > 10000) return json({ message: "Choose a narrower date range to export up to 10,000 orders at a time." }, 413);
    const rows = workshopRows(online, offline);
    if (params.get("format") === "csv") return new Response(workshopCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="colourpress-order-log.csv"', "Cache-Control": "no-store" } });
    return json({ rows: rows.slice(0, 100), total: rows.length });
  } catch { return json({ message: "The order log is unavailable. Please try again." }, 503); }
}

export async function POST(request) {
  try {
    requireBrowserOrigin(request);
    const actor = await requireActiveAdmin(request);
    if (!actor) return json({ message: "Please sign in again." }, 401);
    const body = await readCheckoutJson(request);
    const data = {};
    const limits = { customer: 160, phone: 50, product: 200, layout: 100, cover: 100, binding: 100, paper: 100, finish: 100, personalisation: 500, delivery: 500, paymentNote: 500, notes: 1000 };
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some(key => ![...Object.keys(limits), "quantity", "total"].includes(key))) return json({ message: "Invalid WhatsApp order details." }, 400);
    for (const [key, max] of Object.entries(limits)) {
      if (typeof (body[key] ?? "") !== "string") return json({ message: "Use text for order details." }, 400);
      data[key] = (body[key] || "").trim();
      if (data[key].length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(data[key])) return json({ message: `Check the ${key} field.` }, 400);
    }
    if (!data.customer || !data.phone || !data.product || !Number.isInteger(body.quantity) || body.quantity < 1 || body.quantity > 10000 || typeof body.total !== "number" || !Number.isFinite(body.total) || body.total < 0 || body.total > 100000000) return json({ message: "Add the customer, phone, product, quantity and agreed total." }, 400);
    await connectDB();
    const order = await WorkshopOrder.create({ ...data, quantity: body.quantity, total: body.total, reference: `WA-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`, enteredBy: String(actor.admin._id) });
    return json({ reference: order.reference }, 201);
  } catch (error) { return json({ message: error.status ? error.message : "Could not record the WhatsApp order." }, error.status || 503); }
}
