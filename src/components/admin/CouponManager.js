"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";

const endpoint = "/api/admin/coupons";
const empty = () => ({ code: "", discountType: "fixed", discountValue: "", minimumOrderAmount: "", startsAt: "", expiresAt: "", isActive: false });
const input = "mt-1 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/30";
const lkr = value => `Rs ${Number(value || 0).toLocaleString("en-LK")}`;
const asLocalInput = value => {
  if (!value) return "";
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

async function request(url, options = {}) {
  const response = await adminFetch(url, { cache: "no-store", ...options });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Could not complete the request.");
  return data;
}

export default function CouponManager() {
  const [coupons, setCoupons] = useState([]);
  const [draft, setDraft] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    request(endpoint, { signal: controller.signal }).then(data => { setCoupons(data.coupons || []); setError(""); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  function edit(coupon) {
    setEditing(coupon?._id || null);
    setDraft(coupon ? { ...coupon, discountValue: coupon.discountValue, minimumOrderAmount: coupon.minimumOrderAmount ?? "", startsAt: asLocalInput(coupon.startsAt), expiresAt: asLocalInput(coupon.expiresAt) } : empty());
    setError(""); setNotice("");
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const payload = { code: draft.code.trim().toUpperCase(), discountType: draft.discountType, discountValue: Number(draft.discountValue), minimumOrderAmount: draft.minimumOrderAmount === "" ? null : Number(draft.minimumOrderAmount), startsAt: draft.startsAt || null, expiresAt: draft.expiresAt || null, isActive: draft.isActive };
      const data = await request(editing ? `${endpoint}/${encodeURIComponent(editing)}` : endpoint, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      setCoupons(current => [data.coupon, ...current.filter(coupon => coupon._id !== data.coupon._id)]);
      const message = editing ? "Promo code updated." : "Promo code created.";
      setEditing(null); setDraft(empty()); setNotice(message);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function remove(coupon) {
    if (!window.confirm(`Delete ${coupon.code}? Existing orders keep their saved discount.`)) return;
    setBusy(true); setError("");
    try { await request(`${endpoint}/${encodeURIComponent(coupon._id)}`, { method: "DELETE" }); setCoupons(current => current.filter(row => row._id !== coupon._id)); setNotice("Promo code deleted."); if (editing === coupon._id) edit(null); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function toggle(coupon) {
    setBusy(true); setError("");
    try {
      const data = await request(`${endpoint}/${encodeURIComponent(coupon._id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue, minimumOrderAmount: coupon.minimumOrderAmount ?? null, startsAt: coupon.startsAt || null, expiresAt: coupon.expiresAt || null, isActive: !coupon.isActive }) });
      setCoupons(current => current.map(row => row._id === coupon._id ? data.coupon : row));
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <div className="mt-1 grid items-start gap-1 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
    <section className="rounded-sm bg-white p-4" aria-labelledby="coupons-title">
      <div className="flex items-center justify-between gap-3"><div><h2 id="coupons-title" className="text-base font-medium">Promo codes</h2><p className="mt-1 text-sm text-neutral-500">Manage fixed and percentage discounts.</p></div><button type="button" onClick={() => edit(null)} className="min-h-9 rounded-sm bg-blue-600 px-3 text-sm text-white">New promo code</button></div>
      {error && <p role="alert" className="mt-3 rounded-sm bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="mt-3 rounded-sm bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {loading ? <p className="mt-5 text-sm text-neutral-500">Loading promo codes…</p> : coupons.length === 0 ? <p className="mt-5 rounded-sm bg-neutral-50 p-5 text-sm text-neutral-500">No promo codes yet.</p> : <ul className="mt-4 divide-y divide-neutral-200">{coupons.map(coupon => <li key={coupon._id} className="flex flex-wrap items-center gap-3 py-3"><div className="min-w-0 flex-1"><strong>{coupon.code}</strong><p className="mt-0.5 text-sm text-neutral-500">{coupon.discountType === "fixed" ? `${lkr(coupon.discountValue)} off` : `${coupon.discountValue}% off`}{coupon.minimumOrderAmount != null ? ` · Min. ${lkr(coupon.minimumOrderAmount)}` : ""}</p><span className={`text-xs ${coupon.isActive ? "text-green-700" : "text-neutral-500"}`}>{coupon.isActive ? "Active" : "Inactive"}{coupon.expiresAt ? ` · Expires ${new Date(coupon.expiresAt).toLocaleDateString("en-LK")}` : ""}</span></div><button type="button" disabled={busy} onClick={() => toggle(coupon)} className="min-h-8 rounded-sm bg-neutral-100 px-2.5 text-sm">{coupon.isActive ? "Deactivate" : "Activate"}</button><button type="button" onClick={() => edit(coupon)} className="min-h-8 px-2 text-sm underline">Edit</button><button type="button" disabled={busy} onClick={() => remove(coupon)} className="min-h-8 px-2 text-sm text-red-700 underline">Delete</button></li>)}</ul>}
    </section>
    <form onSubmit={save} className="space-y-3 rounded-sm bg-white p-4" aria-labelledby="coupon-form-title">
      <div className="flex items-center justify-between"><h2 id="coupon-form-title" className="text-base font-medium">{editing ? "Edit promo code" : "Create promo code"}</h2>{editing && <button type="button" onClick={() => edit(null)} className="text-sm underline">Cancel</button>}</div>
      <label className="block text-sm">Code<input required maxLength={40} value={draft.code} onChange={e => setDraft(v => ({ ...v, code: e.target.value.toUpperCase() }))} className={input} placeholder="WELCOME300" /></label>
      <label className="block text-sm">Discount type<select value={draft.discountType} onChange={e => setDraft(v => ({ ...v, discountType: e.target.value, discountValue: "" }))} className={input}><option value="fixed">Fixed amount</option><option value="percentage">Percentage</option></select></label>
      <label className="block text-sm">{draft.discountType === "fixed" ? "Discount amount (LKR)" : "Discount percentage"}<input required type="number" min={draft.discountType === "fixed" ? 1 : 0.01} max={draft.discountType === "fixed" ? 10000000 : 100} step={draft.discountType === "fixed" ? 1 : 0.01} value={draft.discountValue} onChange={e => setDraft(v => ({ ...v, discountValue: e.target.value }))} className={input} /></label>
      <label className="block text-sm">Minimum merchandise subtotal (LKR, optional)<input type="number" min="0" step="1" value={draft.minimumOrderAmount} onChange={e => setDraft(v => ({ ...v, minimumOrderAmount: e.target.value }))} className={input} /><span className="mt-1 block text-xs text-neutral-500">The promo code applies only when the product subtotal reaches this amount. Delivery and add-ons are excluded.</span></label>
      <label className="block text-sm">Start date (optional)<input type="datetime-local" value={draft.startsAt} onChange={e => setDraft(v => ({ ...v, startsAt: e.target.value }))} className={input} /></label>
      <label className="block text-sm">Expiry date (optional)<input type="datetime-local" value={draft.expiresAt} onChange={e => setDraft(v => ({ ...v, expiresAt: e.target.value }))} className={input} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.isActive} onChange={e => setDraft(v => ({ ...v, isActive: e.target.checked }))} />Active</label>
      <button type="submit" disabled={busy} className="min-h-9 rounded-sm bg-blue-600 px-4 text-sm text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Create promo code"}</button>
    </form>
  </div>;
}
