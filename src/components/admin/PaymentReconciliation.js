"use client";

import { useEffect, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { attemptsFor } from "@/lib/payment-attempt-history";

const field = "mt-1.5 w-full rounded-md border border-[#e5e5e7] bg-[#f5f5f7] px-3 py-2 text-[14px] font-normal outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]";
const outcomes = { completed: "Completed — captured payment", failed: "Failed", cancelled: "Cancelled", authorized: "Authorized only — funds held", refunded: "Fully refunded", unknown: "Still under investigation" };
const localDateTime = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export default function PaymentReconciliation({ order, onClose, onSaved }) {
  const attempts = attemptsFor(order);
  const reference = order.orderReference || order.orderId;
  const [form, setForm] = useState(() => ({ outcome: "unknown", attemptReference: attempts.at(-1)?.reference || "", paymentId: "", amount: ((attempts.at(-1)?.amountMinor || order.totalMinor) / 100).toFixed(2), currency: order.currency, environment: order.paymentMode, transactionAt: localDateTime(), evidence: "", confirmation: "", password: "", checks: { merchant: false, amount: false, allAttempts: false, captured: false } }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const requestId = useRef(null);
  const savingLock = useRef(false);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.querySelector("select")?.focus();
    const keydown = (event) => {
      if (event.key === "Escape" && !savingLock.current) onClose();
      if (event.key !== "Tab") return;
      const fields = Array.from(dialog.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]') || []);
      const first = fields[0]; const last = fields.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", keydown);
    return () => { document.removeEventListener("keydown", keydown); previous?.focus?.(); };
  }, [onClose]);
  const set = (key, value) => { requestId.current = null; setForm((current) => ({ ...current, [key]: value })); };
  const check = (key, value) => { requestId.current = null; setForm((current) => ({ ...current, checks: { ...current.checks, [key]: value } })); };
  const submit = async (event) => {
    event.preventDefault();
    if (savingLock.current) return;
    savingLock.current = true; setSaving(true); setError("");
    try {
      requestId.current ||= crypto.randomUUID();
      const response = await adminFetch("/api/admin/orders/reconcile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, transactionAt: new Date(form.transactionAt).toISOString(), orderId: order.orderId, updatedAt: order.updatedAt, requestId: requestId.current }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save this investigation.");
      onSaved(data.order);
    } catch (err) { setError(err.message); }
    finally { savingLock.current = false; setSaving(false); setForm((current) => ({ ...current, password: "" })); }
  };
  return <div className="fixed inset-0 z-[110] grid place-items-center bg-black/30 p-4 backdrop-blur-[3px]" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
    <section ref={dialog} role="dialog" aria-modal="true" aria-labelledby="reconcile-title" className="max-h-[90dvh] w-full max-w-[560px] overflow-y-auto rounded-[14px] bg-white p-6 shadow-[0_24px_80px_#0003]">
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs text-[#6e6e73]">{reference} · {order.paymentMode === "sandbox" ? "Sandbox" : "Live"}</p><h2 id="reconcile-title" className="mt-1 text-lg font-medium">Verify in PayHere</h2></div><button type="button" disabled={saving} onClick={onClose} className="rounded-md px-2 py-1 text-sm text-[#0071e3]">Close</button></div>
      <p className="mt-4 text-sm leading-relaxed text-[#6e6e73]">Open the transaction directly in the merchant dashboard. Match its order reference, gross amount, currency and environment. An authorization or customer screenshot is not proof of capture. Partial refunds stay under investigation.</p>
      <form onSubmit={submit} className="mt-5 space-y-4 text-sm">
        <label className="block">Payment attempt<select required className={field} value={form.attemptReference} onChange={(event) => { const selected = attempts.find((attempt) => attempt.reference === event.target.value); set("attemptReference", event.target.value); set("amount", (selected.amountMinor / 100).toFixed(2)); }}>{attempts.map((attempt) => <option key={attempt.reference} value={attempt.reference}>{attempt.reference} · {attempt.state}</option>)}</select></label>
        <label className="block">Observed dashboard status<select className={field} value={form.outcome} onChange={(event) => set("outcome", event.target.value)}>{Object.entries(outcomes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="block">PayHere payment number<input required={form.outcome !== "unknown"} maxLength={100} autoComplete="off" className={field} value={form.paymentId} onChange={(event) => set("paymentId", event.target.value.trim())} /></label>
        <div className="grid grid-cols-2 gap-3"><label>Gross amount · {order.currency}<input required inputMode="decimal" className={`${field} tabular-nums`} value={form.amount} onChange={(event) => set("amount", event.target.value)} /></label><label>Transaction date and time<input required type="datetime-local" className={field} value={form.transactionAt} onChange={(event) => set("transactionAt", event.target.value)} /></label></div>
        <label className="block">Verification evidence<textarea required minLength={20} maxLength={1500} rows={3} placeholder="Record what you checked in PayHere, including related attempts or support confirmation. Do not enter full card details." className={field} value={form.evidence} onChange={(event) => set("evidence", event.target.value)} /></label>
        <div className="space-y-2.5 border-y border-[#eeeef0] py-4 text-[13px] text-[#4b5563]">{[["merchant", "I checked the correct merchant account, environment and order reference."], ["amount", "The gross amount and currency match this attempt."], ["allAttempts", "I checked all attempts and related charges for this order."], ...(form.outcome === "completed" ? [["captured", "The payment is captured/completed, not only authorized."]] : [])].map(([key, label]) => <label key={key} className="flex items-start gap-2"><input required type="checkbox" checked={form.checks[key]} onChange={(event) => check(key, event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#0071e3]" /><span>{label}</span></label>)}</div>
        <label className="block">Type <span className="font-medium">{reference}</span> to confirm<input required autoComplete="off" className={field} value={form.confirmation} onChange={(event) => set("confirmation", event.target.value)} /></label>
        <label className="block">Current admin password<input required type="password" autoComplete="current-password" maxLength={128} className={field} value={form.password} onChange={(event) => set("password", event.target.value)} /></label>
        {error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" disabled={saving} onClick={onClose} className="h-9 rounded-md px-4 text-[#0071e3]">Cancel</button><button type="submit" disabled={saving || form.confirmation !== reference} className="h-9 rounded-md bg-[#0071e3] px-4 text-white disabled:opacity-50">{saving ? "Saving…" : "Save verification"}</button></div>
      </form>
    </section>
  </div>;
}
