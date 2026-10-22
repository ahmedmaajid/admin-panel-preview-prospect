import { after } from "next/server";
import connectDB from "@/lib/mongodb";
import { dispatchOrderEmail } from "./order-emails";

// Events are already committed before this best-effort attempt. If the runtime
// terminates, the admin can retry the persisted pending event safely.
export function scheduleOrderEmails(orderId, keys) {
  if (!keys.length) return;
  after(async () => {
    try {
      await connectDB();
      await Promise.all(keys.map((key) => dispatchOrderEmail(orderId, key).catch(() => console.error("email.dispatch.failed", { orderId }))));
    } catch { console.error("email.dispatch.unavailable", { orderId }); }
  });
}
