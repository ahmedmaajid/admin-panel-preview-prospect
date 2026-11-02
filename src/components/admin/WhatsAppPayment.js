"use client";

import { useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { formatDeliveryWindow } from "@/lib/delivery-dates";
import { orderFinancials } from "@/lib/order-financials";

export default function WhatsAppPayment({ order, onSaved }) {
  const [note, setNote] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (busy || confirmation !== "paid" || !note.trim()) return;
    setBusy(true); setError("");
    try {
      const response = await adminFetch("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "mark-paid", orderId: order.orderId, updatedAt: order.updatedAt, confirmation, note: note.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not confirm payment.");
      onSaved(data.order);
    } catch (issue) { setError(issue.message); } finally { setBusy(false); }
  }
  return <section className="space-y-3 border-t border-neutral-200 pt-4 text-sm">
    <h4 className="font-medium">WhatsApp order · {orderFinancials(order).dueMinor > 0 ? "Payment balance outstanding" : "No balance due"}</h4>
    <p className="text-mid">Customer details and customisation choices were submitted through checkout and are preserved as the original order record.</p>
    {order.deliveryEstimate && <p>{formatDeliveryWindow(order.deliveryEstimate)}</p>}
    {order.paymentStatus === "unpaid" && order.status !== "cancelled" && !order.paymentReview && !order.orderAdjustments?.length && <details>
      <summary className="w-fit cursor-pointer rounded-full bg-neutral-900 px-4 py-2 text-white">Mark payment received</summary>
      <form onSubmit={submit} className="mt-3 max-w-lg space-y-3 rounded bg-neutral-50 p-4">
        <p>Only confirm after verifying receipt of the full payment. This action is recorded with your admin ID and time.</p>
        <label className="block">Payment reference or note<input required maxLength={500} value={note} onChange={event => setNote(event.target.value)} className="mt-1 block w-full rounded border border-neutral-300 bg-white p-2" /></label>
        <label className="block">Type “paid” to confirm<input required value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" className="mt-1 block w-full rounded border border-neutral-300 bg-white p-2" /></label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={busy || confirmation !== "paid" || !note.trim()} className="rounded-full bg-neutral-900 px-4 py-2 text-white disabled:opacity-40">{busy ? "Saving…" : "Confirm payment received"}</button>
      </form>
    </details>}
    {order.manualPaymentEvents?.map((event, index) => <p key={event.key || index} className="text-xs text-mid">{event.amountMinor !== undefined ? `Received LKR ${(event.amountMinor / 100).toLocaleString("en-LK", { minimumFractionDigits: 2 })}` : `${event.from} → ${event.to}`} · {new Date(event.at).toLocaleString("en-LK")} · {event.adminName || `Admin ${event.admin}`}<br />{event.note}</p>)}
  </section>;
}
