import { NextResponse } from "next/server";
import { requireActiveAdmin, isSameOrigin } from "@/lib/admin-request";
import { readCheckoutJson, requireBrowserOrigin } from "@/lib/checkout-security";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import { dispatchOrderEmail } from "@/lib/email/order-emails";
import { emailDisplayState } from "@/lib/email/state";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request) {
  try { requireBrowserOrigin(request); } catch { return json({ message: "Request not allowed." }, 403); }
  if (!isSameOrigin(request) || !await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
  let body;
  try { body = await readCheckoutJson(request); } catch { return json({ message: "Invalid request." }, 400); }
  if (!body || Object.keys(body).some((key) => !["orderId", "kind", "eventKey"].includes(key)) || typeof body.orderId !== "string" || !/^CP[A-Z0-9]{1,32}$/.test(body.orderId) || !["placed", "admin_placed", "paid", "admin_paid", "admin_review", "processing", "shipped", "delivered", "cancelled"].includes(body.kind) || (body.eventKey !== undefined && (typeof body.eventKey !== "string" || body.eventKey.length > 150))) return json({ message: "Invalid notification." }, 400);
  try {
    await connectDB();
    const key = body.eventKey || `${body.orderId}/${body.kind}`;
    const order = await Order.findOne({ orderId: body.orderId }).lean();
    const event = order?.emailEvents?.find((item) => item.key === key && item.kind === body.kind);
    if (!event) return json({ message: "Notification not found." }, 404);
    const state = emailDisplayState(event);
    if (["sent", "review", "sending"].includes(state)) return json({ message: state === "sent" ? "This email has already been sent." : state === "sending" ? "This email is already being sent." : "Check Resend before taking further action; delivery may already have occurred." }, 409);
    await dispatchOrderEmail(body.orderId, key);
    const refreshed = await Order.findOne({ orderId: body.orderId }).lean();
    return json({ order: refreshed });
  } catch {
    console.error("email.manual_retry.failed");
    return json({ message: "Could not retry the email. Refresh the order and check its status." }, 503);
  }
}
