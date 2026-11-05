"use client";

import { useRef, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { financialEditReason, orderFinancials } from "@/lib/order-financials";

const money = minor => `LKR ${(minor / 100).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;
const inputClass = "mt-1 block min-h-10 w-full rounded-sm border border-neutral-200 bg-white px-3 py-2 text-sm focus-visible:outline-blue-500";
const buttonClass = "rounded-sm bg-neutral-900 px-4 py-2 text-sm text-white disabled:opacity-40";

export default function OrderAdjustments({ order, onSaved, onReload }) {
  const [action, setAction] = useState(order.status === "cancelled" ? "refund" : "charge");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [reverses, setReverses] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [confirmationMissing, setConfirmationMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const request = useRef(null);
  const financials = orderFinancials(order);
  const adjustmentBlocked = financialEditReason(order);
  const cancelledWhatsApp = order.status === "cancelled" && order.channel === "whatsapp";
  const blocked = financialEditReason(order, { allowCancelled: (cancelledWhatsApp && action === "receive") || ["refund", "reverse-refund"].includes(action) });
  const history = order.orderAdjustments || [];
  const refunds = order.manualRefundEvents || [];
  const refundedReversals = new Set(refunds.map(entry => entry.reverses).filter(Boolean));
  const reversing = ["reverse", "reverse-refund"].includes(action);
  const canReceive = financials.dueMinor > 0 && (cancelledWhatsApp
    ? !financialEditReason(order, { allowCancelled: true })
    : !adjustmentBlocked && history.length > 0);
  const refundEnteredMinor = Math.round(Number(amount || 0) * 100);
  const refundReductionMinor = Math.max(0, refundEnteredMinor - financials.creditMinor);
  const reversed = new Set(history.map(entry => entry.reverses).filter(Boolean));

  function chooseAction(next, key = "") {
    setAction(next); setReverses(key); setAmount(""); setNote(""); setConfirmed(false); setConfirmationMissing(false); setError(""); setSaved("");
  }
  async function submit(event) {
    event.preventDefault();
    if (busy || blocked) return;
    if (!confirmed) { setConfirmationMissing(true); return; }
    const payload = { action, orderId: order.orderId, updatedAt: order.updatedAt, note: note.trim(),
      ...(reversing ? { reverses } : { amount: action === "receive" && !cancelledWhatsApp ? (financials.dueMinor / 100).toFixed(2) : amount }) };
    const signature = JSON.stringify(payload);
    // A lost response can be retried safely with the same save reference.
    if (request.current?.signature !== signature) request.current = { signature, id: crypto.randomUUID() };
    setBusy(true); setError(""); setSaved("");
    try {
      const response = await adminFetch("/api/admin/orders/adjustments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, requestId: request.current.id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save this change.");
      onSaved(data.order);
      setNote(""); setAmount(""); setConfirmed(false); setConfirmationMissing(false); setReverses(""); setAction(order.status === "cancelled" ? "refund" : "charge"); request.current = null;
      setSaved(action === "refund" ? "Refund recorded. No money was sent and no customer message was sent." : action === "reverse-refund" ? "Refund record reversed. No money was moved." : action === "receive" ? "Payment receipt recorded. No customer message was sent." : "Adjustment saved. The original order is preserved.");
    } catch (issue) { setError(issue.message); } finally { setBusy(false); }
  }

  return <section className="space-y-4 border-t border-neutral-200 pt-4 text-sm">
    <div><h4 className="font-medium">Order adjustments</h4><p className="mt-1 text-neutral-500">Record agreed extras, discounts or money refunded after checkout. These entries are for your team; they do not change the original customer receipt or send a notification.</p></div>
    <dl className="grid grid-cols-2 gap-1 sm:grid-cols-3">
      {[["Original order", financials.originalMinor], ["Extras and discounts", financials.priceAdjustmentMinor], ["Refund price reductions", -financials.refundReductionMinor || 0], ["Revised total", financials.totalMinor], ["Payment received before refunds", financials.grossReceivedMinor], ["Refunds recorded", financials.refundedMinor], ["Net payment received", financials.receivedMinor], ["Balance due", financials.dueMinor], ["Overpayment remaining", financials.creditMinor]].map(([label, value]) => <div key={label} className="rounded-sm bg-neutral-50 p-3"><dt className="text-xs text-neutral-500">{label}</dt><dd className="mt-1 tabular-nums">{money(value)}</dd></div>)}
    </dl>
    {financials.creditMinor > 0 && <p className="rounded-sm bg-amber-50 p-3 text-amber-900">The customer has paid {money(financials.creditMinor)} more than the revised total. Arrange and verify any refund separately. Saving a discount does not send a refund.</p>}
    {history.length > 0 && <ol className="divide-y divide-neutral-100">
      {history.map(entry => <li key={entry.key} className="flex flex-wrap items-start justify-between gap-2 py-3">
        <div className="min-w-0 flex-1"><p className="break-words"><span className="font-medium">{entry.kind === "charge" ? "Extra charge" : entry.kind === "discount" ? "Discount" : "Reversal"}</span> · {entry.deltaMinor > 0 ? "+" : "−"}{money(Math.abs(entry.deltaMinor))}{reversed.has(entry.key) ? " · Reversed" : ""}</p><p className="mt-1 whitespace-pre-wrap break-words">{entry.note}</p><p className="mt-1 text-xs text-neutral-500">{new Date(entry.at).toLocaleString("en-LK")} · {entry.adminName || entry.admin}</p></div>
        {!adjustmentBlocked && entry.kind !== "reverse" && !reversed.has(entry.key) && <button type="button" disabled={busy} onClick={() => chooseAction("reverse", entry.key)} className="px-2 py-1 text-blue-700 underline disabled:opacity-40">Reverse entry</button>}
      </li>)}
    </ol>}
    <p className="text-neutral-500">Use Discount for an agreed price reduction, such as a bulk order. Use Record refund issued for money already returned separately. Refunds update the order value automatically and account for any existing overpayment.</p>
    {refunds.length > 0 && <div><h5 className="font-medium">Refund records</h5><ol className="divide-y divide-neutral-100">{refunds.map(entry => <li key={entry.key} className="flex flex-wrap items-start justify-between gap-2 py-3">
      <div className="min-w-0 flex-1"><p className="font-medium">{entry.kind === "refund" ? "Refund issued" : "Refund record reversal"} · {money(Math.abs(entry.amountMinor))}{refundedReversals.has(entry.key) ? " · Reversed" : ""}</p><p className="mt-1 whitespace-pre-wrap break-words">{entry.note}</p><p className="mt-1 text-xs text-neutral-500">{entry.valueReductionMinor ? `Order value ${entry.valueReductionMinor > 0 ? "reduced" : "restored"} by ${money(Math.abs(entry.valueReductionMinor))}` : "Order value already accounted for; payment record only"}</p><p className="mt-1 text-xs text-neutral-500">{new Date(entry.at).toLocaleString("en-LK")} · {entry.adminName || entry.admin}</p></div>
      {!blocked && entry.kind === "refund" && !refundedReversals.has(entry.key) && <button type="button" disabled={busy} onClick={() => chooseAction("reverse-refund", entry.key)} className="px-2 py-1 text-blue-700 underline disabled:opacity-40">Reverse refund record</button>}
    </li>)}</ol></div>}
    {cancelledWhatsApp && financials.receivedMinor <= 0 && <p className="rounded-sm border border-neutral-200 bg-neutral-50 p-3">No payment is currently recorded as held for this order. If money was received before cancellation, choose “Record previously received payment” and enter the verified amount first. If no money was received, there is nothing to refund. If it was already refunded, check the history before adding anything.</p>}
    {blocked ? <p className="rounded-sm bg-neutral-50 p-3 text-neutral-600">{blocked}</p> : <form onSubmit={submit} className="max-w-2xl space-y-3 rounded-sm bg-neutral-50 p-4">
      <fieldset disabled={busy} className="space-y-3">
        <legend className="mb-2 font-medium">Add an entry</legend>
        <label className="block">Entry type<select value={action} onChange={event => chooseAction(event.target.value)} className={inputClass}><option value="charge" disabled={Boolean(adjustmentBlocked)}>Extra charge</option><option value="discount" disabled={Boolean(adjustmentBlocked)}>Discount</option><option value="refund" disabled={financials.receivedMinor <= 0}>Record refund issued{financials.receivedMinor <= 0 ? " — no payment held" : ""}</option>{canReceive && <option value="receive">{cancelledWhatsApp ? "Record previously received payment" : "Record remaining payment received"}</option>}{action === "reverse" && <option value="reverse">Reverse selected entry</option>}{action === "reverse-refund" && <option value="reverse-refund">Reverse selected refund record</option>}</select></label>
        {["charge", "discount"].includes(action) && <label className="block">{action === "discount" ? "Discount amount (LKR)" : "Extra charge (LKR)"}<input required type="number" inputMode="decimal" min="0.01" max="1000000" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} className={inputClass} /><span className="mt-1 block text-xs text-neutral-500">Enter the total amount for this order, not a percentage or a price per item.</span></label>}
        {action === "receive" && !cancelledWhatsApp && <p>Confirm only after receiving the full remaining {money(financials.dueMinor)}. This records an offline payment; it does not charge the customer.</p>}
        {action === "receive" && cancelledWhatsApp && <><p>Record money actually received before cancellation but missing from this order. Check your bank or payment records first. The order stays cancelled and no customer notification is sent. Then record the refund separately.</p><label className="block">Previously received amount (LKR)<input required type="number" inputMode="decimal" min="0.01" max={financials.dueMinor / 100} step="0.01" value={amount} onChange={event => setAmount(event.target.value)} className={inputClass} /></label></>}
        {action === "refund" && <><label className="block">Refund amount (LKR)<input required type="number" inputMode="decimal" min="0.01" max={financials.receivedMinor / 100} step="0.01" value={amount} onChange={event => setAmount(event.target.value)} className={inputClass} /></label><p>Record only money already returned separately. Maximum: {money(financials.receivedMinor)}. This does not send a refund or notify the customer.</p>{refundEnteredMinor > 0 && refundEnteredMinor <= financials.receivedMinor && <div className="rounded-sm bg-blue-50 p-3 text-blue-950"><p>Order value after refund: <strong>{money(financials.totalMinor - refundReductionMinor)}</strong></p><p className="mt-1">Net payment after refund: <strong>{money(financials.receivedMinor - refundEnteredMinor)}</strong></p>{financials.creditMinor > 0 && <p className="mt-2 text-xs">{money(Math.min(refundEnteredMinor, financials.creditMinor))} settles existing overpayment. That amount is not deducted from the order value again.</p>}</div>}</>}
        {action === "reverse-refund" && <p>Reverse “{refunds.find(entry => entry.key === reverses)?.note}” only to correct a recording mistake. The original record stays in history. Its payment and order-value changes will be reversed. This does not recover money from the customer.</p>}
        {action === "reverse" && <p>Reversing “{history.find(entry => entry.key === reverses)?.note}” adds an opposite entry. The original entry stays in the history.</p>}
        <label className="block">{action === "refund" ? "Refund reference / reason" : action === "receive" ? "Payment reference or note" : "Description / reason"}<textarea required maxLength={500} value={note} onChange={event => setNote(event.target.value)} placeholder={action === "refund" ? "Example: Ribbon refund sent by bank transfer, reference 123" : action === "charge" ? "Example: Art paper inserts for the blue notebook, agreed on WhatsApp" : action === "discount" ? "Example: Agreed discount for 12 notebooks" : "Add a reference or explanation"} className={`${inputClass} min-h-20`} /></label>
        <label className={`flex items-start gap-2 ${confirmationMissing ? "text-red-700" : ""}`}><input required type="checkbox" checked={confirmed} aria-invalid={confirmationMissing || undefined} onInvalid={() => setConfirmationMissing(true)} onChange={event => { setConfirmed(event.target.checked); setConfirmationMissing(false); }} className="mt-1" /><span>{action === "refund" ? "I have verified this money was already returned to the customer." : action === "reverse-refund" ? "I am correcting a refund record, not moving money." : action === "receive" ? "I have verified this payment was received." : "I have checked the amount and details."}{confirmationMissing && <span className="mt-1 block text-xs" role="alert">Please check this box before saving.</span>}</span></label>
        <button disabled={busy || (action === "refund" && financials.receivedMinor <= 0)} className={buttonClass}>{busy ? "Saving…" : action === "refund" ? "Record refund issued" : action === "receive" ? "Confirm payment received" : reversing ? "Save reversal" : "Save adjustment"}</button>
      </fieldset>
    </form>}
    {error && <div role="alert" className="text-red-700"><p>{error}</p><button type="button" onClick={onReload} className="mt-2 underline">Reload order</button></div>}
    {saved && <p role="status" className="text-emerald-800">{saved}</p>}
    {order.channel !== "whatsapp" && (order.manualPaymentEvents || []).filter(entry => entry.amountMinor !== undefined).map(entry => <p key={entry.key} className="text-xs text-neutral-500">Offline payment: {money(entry.amountMinor)} · {entry.note} · {new Date(entry.at).toLocaleString("en-LK")} · {entry.adminName || entry.admin}</p>)}
  </section>;
}
