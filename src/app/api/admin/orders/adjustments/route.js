import { NextResponse } from "next/server";
import { requireActiveAdmin, isSameOrigin } from "@/lib/admin-request";
import { readCheckoutJson, requireBrowserOrigin } from "@/lib/checkout-security";
import Order from "@/models/Order";
import { AdjustmentError, saveOrderAdjustment } from "@/lib/order-adjustments";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  try { requireBrowserOrigin(request); } catch { return json({ message: "Request not allowed." }, 403); }
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  const actor = await requireActiveAdmin(request);
  if (!actor) return json({ message: "Please sign in again." }, 401);
  let body;
  try { body = await readCheckoutJson(request); } catch { return json({ message: "Invalid request." }, 400); }
  try {
    const order = await saveOrderAdjustment(Order, body, actor.admin);
    return json({ order });
  } catch (error) {
    return json({ message: error instanceof AdjustmentError ? error.message : "Could not save the adjustment. Reload the order before retrying." }, error instanceof AdjustmentError ? error.status : 503);
  }
}
