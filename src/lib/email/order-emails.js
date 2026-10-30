import { randomUUID } from "node:crypto";
import Order from "@/models/Order";
import { orderEmail } from "./templates";
import { emailDisplayState } from "./state";
export { emailEvent } from "./events.js";

// The claim and every subsequent write are conditional on a unique lease. The
// saved request body must remain identical across retries using the same key.
export async function dispatchOrderEmail(orderId, key) {
  const now = new Date();
  const leaseToken = randomUUID();
  const order = await Order.findOneAndUpdate({ orderId, emailEvents: { $elemMatch: {
    key, state: { $in: ["pending", "failed", "sending"] },
    $or: [{ leaseUntil: { $exists: false } }, { leaseUntil: { $lt: now } }],
  } } }, { $set: { "emailEvents.$.state": "sending", "emailEvents.$.leaseToken": leaseToken, "emailEvents.$.leaseUntil": new Date(now.getTime() + 60000) } }, { returnDocument: "after", timestamps: false }).lean();
  if (!order) return;
  const job = order.emailEvents.find((event) => event.key === key);
  const filter = { orderId, emailEvents: { $elemMatch: { key, state: "sending", leaseToken } } };
  const finish = (state, extra = {}) => Order.updateOne(filter, { $set: { "emailEvents.$.state": state, ...extra }, $unset: { "emailEvents.$.leaseUntil": 1, "emailEvents.$.leaseToken": 1 } }, { timestamps: false });
  if (emailDisplayState(job, now.getTime()) === "review" || (job.firstAttemptAt && !job.payload)) {
    await finish("review", { "emailEvents.$.lastError": "Check Resend before taking further action; delivery may already have occurred." });
    return;
  }
  const recipient = job.recipient || (job.kind.startsWith("admin_") ? process.env.ORDER_NOTIFICATION_EMAIL : "");
  if (!process.env.RESEND_API_KEY || (!job.payload && (!process.env.EMAIL_FROM || !recipient))) {
    await finish("failed", { "emailEvents.$.lastError": "Email configuration or recipient missing." });
    return;
  }
  let payload = job.payload;
  if (!payload) {
    try {
      payload = { from: process.env.EMAIL_FROM, to: [recipient], ...await orderEmail(order, job) };
    } catch {
      await finish("failed", { "emailEvents.$.lastError": "The email template could not be prepared. Please retry or contact support." });
      return;
    }
    const prepared = await Order.updateOne(filter, { $set: { "emailEvents.$.payload": payload, "emailEvents.$.recipient": recipient, "emailEvents.$.firstAttemptAt": now } }, { timestamps: false });
    if (!prepared.modifiedCount) return;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": key }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      // A 409 can indicate a conflicting request or an in-flight request; do
      // not assume either means that the original message was not accepted.
      await finish(response.status === 409 ? "review" : "failed", { "emailEvents.$.lastError": response.status === 409 ? "Check Resend for an idempotency conflict." : `Email provider returned HTTP ${response.status}.` });
      return;
    }
    const result = await response.json();
    if (!result.id) throw new Error("Missing provider ID");
    await finish("sent", { "emailEvents.$.sentAt": new Date(), "emailEvents.$.providerId": result.id, "emailEvents.$.lastError": "" });
  } catch {
    // The provider may have accepted the request before a timeout or disconnect.
    // Retry only with the saved payload and idempotency key within the safe window.
    await finish("failed", { "emailEvents.$.lastError": "Delivery unconfirmed. Retry within the safe window or check Resend." });
    console.error("email.delivery.failed", { orderId, kind: job.kind });
  }
}
