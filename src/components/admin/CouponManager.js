"use client";

import { useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";

const base = "/api/admin/coupons";
const input = "mt-1 min-h-10 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/30";
const lkr = value => `LKR ${Number(value || 0).toLocaleString("en-LK")}`;
const localDate = value => {
  if (!value) return "";
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};
const emptyDraft = () => ({ code: "", discountType: "fixed", discountValue: "", minimumOrderAmount: "", expiresAt: "" });

async function request(url, options = {}) {
  const response = await adminFetch(url, { cache: "no-store", ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Could not complete the request.");
  return data;
}

function effectiveStatus(coupon) {
  if (coupon.status === "active" && coupon.expiresAt && new Date(coupon.expiresAt) <= new Date()) return "expired";
  return coupon.status || "legacy";
}

function Badge({ status }) {
  const style = { active: "bg-green-50 text-green-800", reserved: "bg-amber-50 text-amber-800", redeemed: "bg-blue-50 text-blue-800", expired: "bg-neutral-100 text-neutral-600", cancelled: "bg-red-50 text-red-800", legacy: "bg-neutral-100 text-neutral-600" }[status] || "bg-neutral-100 text-neutral-600";
  return <span className={`inline-flex rounded-full px-2 py-1 text-xs capitalize ${style}`}>{status}</span>;
}

export default function CouponManager() {
  const [view, setView] = useState("customers");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [customers, setCustomers] = useState([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [coupons, setCoupons] = useState([]);
  const [couponCount, setCouponCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [detailCoupons, setDetailCoupons] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [issuing, setIssuing] = useState(false);
  const [showIssue, setShowIssue] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [issuedCode, setIssuedCode] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: query, page: String(page) });
    const url = view === "customers" ? `${base}/customers?${params}` : `${base}?${new URLSearchParams({ q: query, page: String(page), status: filter })}`;
    request(url, { signal: controller.signal }).then(data => {
      if (view === "customers") { setCustomers(data.customers || []); setCustomerCount(data.count || 0); }
      else { setCoupons(data.coupons || []); setCouponCount(data.count || 0); }
    }).catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [view, query, page, filter]);

  useEffect(() => {
    if (!selected?.normalizedEmail) return;
    const controller = new AbortController();
    request(`${base}/customers?email=${encodeURIComponent(selected.normalizedEmail)}`, { signal: controller.signal })
      .then(data => { setSelected(data.customer); setDetailCoupons(data.coupons || []); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [selected?.normalizedEmail, notice]);

  const pageCount = Math.max(1, Math.ceil((view === "customers" ? customerCount : couponCount) / 25));
  const selectedStatus = useMemo(() => new Map(coupons.map(row => [row._id, effectiveStatus(row)])), [coupons]);

  function changeView(next) { setLoading(true); setView(next); setPage(1); setQuery(""); setSelected(null); setSelectedCoupon(null); setError(""); setNotice(""); }
  function openCustomer(customer) { setSelectedCoupon(null); setSelected(customer); setShowIssue(false); setIssuedCode(""); setNotice(""); setError(""); }
  async function openCoupon(coupon) {
    setError(""); setSelected(null); setSelectedCoupon({ coupon, loading: true });
    try { const data = await request(`${base}/${encodeURIComponent(coupon._id)}`); setSelectedCoupon({ coupon: data.coupon, order: data.order, loading: false }); }
    catch (err) { setSelectedCoupon({ coupon, loading: false, error: err.message }); }
  }
  function startIssue() { setDraft(emptyDraft()); setShowIssue(true); setIssuedCode(""); setError(""); setNotice(""); }

  async function issue(event) {
    event.preventDefault();
    if (!selected?.normalizedEmail) return;
    setBusy(true); setError(""); setNotice(""); setIssuedCode("");
    try {
      const data = await request(base, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, expiresAt: draft.expiresAt ? new Date(draft.expiresAt).toISOString() : null, assignedEmail: selected.normalizedEmail }) });
      setDetailCoupons(rows => [data.coupon, ...rows]); setIssuedCode(data.coupon.code); setNotice("Coupon issued and assigned to this email."); setShowIssue(false);
      setCustomers(rows => rows.map(row => row.normalizedEmail === selected.normalizedEmail ? { ...row, couponCount: (row.couponCount || 0) + 1 } : row));
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function cancelCoupon(coupon) {
    if (!window.confirm(`Cancel ${coupon.code}? This only works while it is active.`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const data = await request(`${base}/${encodeURIComponent(coupon._id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "cancel" }) });
      setCoupons(rows => rows.map(row => row._id === coupon._id ? data.coupon : row));
      setDetailCoupons(rows => rows.map(row => row._id === coupon._id ? data.coupon : row));
      setNotice(`${coupon.code} was cancelled.`);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <div className="mt-1 space-y-1">
    <section className="rounded-sm bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-medium">Coupons</h2><p className="mt-1 text-sm text-neutral-500">Issue private codes to customers from their order history. Each code can be redeemed once by its assigned email.</p></div></div>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Coupon management views">
        {[ ["customers", "Customers"], ["issued", "Issued coupons"] ].map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => changeView(key)} className={`min-h-9 rounded-sm px-3 text-sm ${view === key ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700"}`}>{label}</button>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="coupon-search">Search customers and coupons</label>
        <input id="coupon-search" value={query} onChange={event => { setLoading(true); setQuery(event.target.value); setPage(1); setError(""); }} placeholder={view === "customers" ? "Search name, email or phone" : "Search code, customer or email"} className="min-h-10 min-w-56 flex-1 rounded-sm bg-neutral-100 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/30" />
        {view === "issued" && <label className="sr-only" htmlFor="coupon-status">Filter coupon status</label>}
        {view === "issued" && <select id="coupon-status" value={filter} onChange={event => { setLoading(true); setFilter(event.target.value); setPage(1); setError(""); }} className="min-h-10 rounded-sm bg-neutral-100 px-3 text-sm"><option value="all">All statuses</option>{["active", "reserved", "redeemed", "expired", "cancelled", "legacy"].map(status => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select>}
      </div>
      {error && <p role="alert" className="mt-3 rounded-sm bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-3 rounded-sm bg-green-50 p-3 text-sm text-green-800">{notice}{issuedCode && <strong className="ml-2 select-all">{issuedCode}</strong>}</p>}
      {loading ? <p role="status" className="mt-5 p-5 text-sm text-neutral-500">Loading {view === "customers" ? "customers" : "coupons"}…</p> : view === "customers" ? <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500"><tr><th className="py-3 pr-3 font-medium">Customer</th><th className="px-3 py-3 font-medium">Phone</th><th className="px-3 py-3 font-medium">Orders</th><th className="px-3 py-3 font-medium">Coupons</th><th className="py-3 pl-3"></th></tr></thead><tbody className="divide-y divide-neutral-100">{customers.map(customer => <tr key={customer._id}><td className="py-3 pr-3"><strong className="block font-medium">{customer.name || "Customer"}</strong><span className="text-neutral-500">{customer.email || "No usable email on order"}</span></td><td className="px-3 py-3 text-neutral-600">{customer.phone || "—"}</td><td className="px-3 py-3">{customer.totalOrders}</td><td className="px-3 py-3">{customer.couponCount} issued · {customer.redeemedCouponCount} redeemed</td><td className="py-3 pl-3 text-right"><button type="button" onClick={() => openCustomer(customer)} className="min-h-8 rounded-sm bg-neutral-100 px-3 text-sm">View{customer.canReceiveCoupons ? " · Issue" : " details"}</button></td></tr>)}</tbody></table>{customers.length === 0 && <p className="rounded-sm bg-neutral-50 p-5 text-sm text-neutral-500">No customers match this search.</p>}</div> : <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500"><tr><th className="py-3 pr-3 font-medium">Code</th><th className="px-3 py-3 font-medium">Customer</th><th className="px-3 py-3 font-medium">Discount</th><th className="px-3 py-3 font-medium">Expiry</th><th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 font-medium">Redeemed</th><th className="py-3 pl-3"></th></tr></thead><tbody className="divide-y divide-neutral-100">{coupons.map(coupon => { const status = selectedStatus.get(coupon._id) || effectiveStatus(coupon); return <tr key={coupon._id}><td className="py-3 pr-3"><strong className="block font-medium">{coupon.code}</strong><span className="text-xs text-neutral-500">Issued {coupon.createdAt ? new Date(coupon.createdAt).toLocaleDateString("en-LK") : "—"}</span></td><td className="px-3 py-3"><strong className="block font-normal">{coupon.customerName || "Legacy shared code"}</strong><span className="text-xs text-neutral-500">{coupon.assignedEmail || "Unassigned"}</span></td><td className="px-3 py-3">{coupon.discountType === "fixed" ? `${lkr(coupon.discountValue)} off` : `${coupon.discountValue}% off`}{coupon.minimumOrderAmount != null && <span className="block text-xs text-neutral-500">Min. {lkr(coupon.minimumOrderAmount)}</span>}</td><td className="px-3 py-3 text-neutral-600">{coupon.expiresAt ? new Date(coupon.expiresAt).toLocaleDateString("en-LK") : "No expiry"}</td><td className="px-3 py-3"><Badge status={status} /></td><td className="px-3 py-3 text-neutral-600">{coupon.redeemedAt ? new Date(coupon.redeemedAt).toLocaleDateString("en-LK") : coupon.redeemedOrderId ? String(coupon.redeemedOrderId) : "—"}</td><td className="py-3 pl-3 text-right"><button type="button" onClick={() => openCoupon(coupon)} className="min-h-8 px-2 underline">Details</button>{status === "active" && <button type="button" disabled={busy} onClick={() => cancelCoupon(coupon)} className="min-h-8 px-2 text-red-700 underline disabled:opacity-50">Cancel</button>}</td></tr>; })}</tbody></table>{coupons.length === 0 && <p className="rounded-sm bg-neutral-50 p-5 text-sm text-neutral-500">No coupons match this filter.</p>}</div>}
      {!loading && pageCount > 1 && <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 text-sm"><span className="text-neutral-500">Page {page} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage(value => value - 1); }} className="min-h-9 rounded-sm bg-neutral-100 px-3 disabled:opacity-40">Previous</button><button type="button" disabled={page >= pageCount} onClick={() => { setLoading(true); setPage(value => value + 1); }} className="min-h-9 rounded-sm bg-neutral-100 px-3 disabled:opacity-40">Next</button></div></div>}
    </section>

    {selected && <div className="fixed inset-0 z-50 flex justify-end bg-black/30" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}><aside className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="customer-coupon-title">
      <div className="flex items-start justify-between gap-3"><div><h2 id="customer-coupon-title" className="text-lg font-medium">{selected.name || "Customer"}</h2><p className="mt-1 text-sm text-neutral-600">{selected.email || "No usable email address"}</p><p className="mt-1 text-sm text-neutral-500">{selected.phone || "No phone on record"} · {selected.totalOrders} order{selected.totalOrders === 1 ? "" : "s"}</p></div><button type="button" onClick={() => setSelected(null)} className="min-h-9 px-2 text-sm underline">Close</button></div>
      {selected.canReceiveCoupons && <button type="button" onClick={showIssue ? () => setShowIssue(false) : startIssue} className="mt-4 min-h-9 rounded-sm bg-blue-600 px-3 text-sm text-white">{showIssue ? "Close issue form" : "Issue new coupon"}</button>}
      {showIssue && <form onSubmit={issue} className="mt-4 space-y-3 rounded-sm border border-neutral-200 p-4"><h3 className="font-medium">Issue to this customer</h3><dl className="grid grid-cols-[90px_1fr] gap-1 text-sm"><dt className="text-neutral-500">Name</dt><dd>{selected.name || "—"}</dd><dt className="text-neutral-500">Email</dt><dd>{selected.email}</dd><dt className="text-neutral-500">Phone</dt><dd>{selected.phone || "—"}</dd></dl><label className="block text-sm">Coupon code (optional)<input maxLength={40} value={draft.code} onChange={event => setDraft(value => ({ ...value, code: event.target.value.toUpperCase() }))} className={input} placeholder="Generated securely when issued" /><span className="mt-1 block text-xs text-neutral-500">Leave blank to generate a random code automatically.</span></label><label className="block text-sm">Discount type<select value={draft.discountType} onChange={event => setDraft(value => ({ ...value, discountType: event.target.value }))} className={input}><option value="fixed">Fixed amount</option><option value="percentage">Percentage</option></select></label><label className="block text-sm">{draft.discountType === "fixed" ? "Discount amount (LKR)" : "Discount percentage"}<input required type="number" min={draft.discountType === "fixed" ? 1 : 0.01} max={draft.discountType === "fixed" ? 10000000 : 100} step={draft.discountType === "fixed" ? 1 : 0.01} value={draft.discountValue} onChange={event => setDraft(value => ({ ...value, discountValue: event.target.value }))} className={input} /></label><label className="block text-sm">Minimum merchandise subtotal (LKR, optional)<input type="number" min="0" step="1" value={draft.minimumOrderAmount} onChange={event => setDraft(value => ({ ...value, minimumOrderAmount: event.target.value }))} className={input} /><span className="mt-1 block text-xs text-neutral-500">Delivery and add-ons are excluded from this minimum.</span></label><label className="block text-sm">Expiry date (optional)<input type="datetime-local" value={draft.expiresAt} onChange={event => setDraft(value => ({ ...value, expiresAt: event.target.value }))} className={input} /></label><button type="submit" disabled={busy} className="min-h-9 rounded-sm bg-blue-600 px-4 text-sm text-white disabled:opacity-50">{busy ? "Issuing…" : "Issue coupon"}</button></form>}
      <h3 className="mt-6 font-medium">Coupon history</h3>{detailCoupons.length === 0 ? <p className="mt-2 rounded-sm bg-neutral-50 p-4 text-sm text-neutral-500">No coupons issued to this customer yet.</p> : <ul className="mt-2 divide-y divide-neutral-100">{detailCoupons.map(coupon => { const status = effectiveStatus(coupon); return <li key={coupon._id} className="flex flex-wrap items-center gap-3 py-3"><div className="min-w-0 flex-1"><strong className="select-all">{coupon.code}</strong><p className="mt-0.5 text-sm text-neutral-500">{coupon.discountType === "fixed" ? `${lkr(coupon.discountValue)} discount` : `${coupon.discountValue}% discount`}{coupon.expiresAt ? ` · Expires ${new Date(coupon.expiresAt).toLocaleDateString("en-LK")}` : ""}</p>{coupon.redeemedOrderId && <p className="mt-1 text-xs text-neutral-500">Order: {String(coupon.redeemedOrderId)}</p>}</div><Badge status={status} />{status === "active" && <button type="button" disabled={busy} onClick={() => cancelCoupon(coupon)} className="text-sm text-red-700 underline">Cancel</button>}</li>; })}</ul>}
    </aside></div>}
    {selectedCoupon && <div className="fixed inset-0 z-50 flex justify-end bg-black/30" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedCoupon(null); }}><aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-5 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="coupon-detail-title"><div className="flex items-start justify-between gap-3"><div><h2 id="coupon-detail-title" className="text-lg font-medium">Coupon details</h2><p className="mt-1 select-all text-sm text-neutral-600">{selectedCoupon.coupon.code}</p></div><button type="button" onClick={() => setSelectedCoupon(null)} className="min-h-9 px-2 text-sm underline">Close</button></div>{selectedCoupon.loading ? <p role="status" className="mt-5 text-sm text-neutral-500">Loading details…</p> : selectedCoupon.error ? <p role="alert" className="mt-4 text-sm text-red-700">{selectedCoupon.error}</p> : <><dl className="mt-5 grid grid-cols-[130px_1fr] gap-x-3 gap-y-2 text-sm"><dt className="text-neutral-500">Status</dt><dd><Badge status={effectiveStatus(selectedCoupon.coupon)} /></dd><dt className="text-neutral-500">Assigned customer</dt><dd>{selectedCoupon.coupon.customerName || "Legacy shared code"}</dd><dt className="text-neutral-500">Email</dt><dd>{selectedCoupon.coupon.assignedEmail || "Unassigned"}</dd><dt className="text-neutral-500">Phone</dt><dd>{selectedCoupon.coupon.customerPhone || "—"}</dd><dt className="text-neutral-500">Discount</dt><dd>{selectedCoupon.coupon.discountType === "fixed" ? `${lkr(selectedCoupon.coupon.discountValue)} off` : `${selectedCoupon.coupon.discountValue}% off`}</dd><dt className="text-neutral-500">Minimum subtotal</dt><dd>{selectedCoupon.coupon.minimumOrderAmount == null ? "None" : lkr(selectedCoupon.coupon.minimumOrderAmount)}</dd><dt className="text-neutral-500">Issued</dt><dd>{selectedCoupon.coupon.createdAt ? new Date(selectedCoupon.coupon.createdAt).toLocaleString("en-LK") : "—"}</dd><dt className="text-neutral-500">Expires</dt><dd>{selectedCoupon.coupon.expiresAt ? new Date(selectedCoupon.coupon.expiresAt).toLocaleString("en-LK") : "No expiry"}</dd><dt className="text-neutral-500">Redeemed</dt><dd>{selectedCoupon.coupon.redeemedAt ? new Date(selectedCoupon.coupon.redeemedAt).toLocaleString("en-LK") : "—"}</dd></dl><div className="mt-5 rounded-sm bg-neutral-50 p-4"><h3 className="font-medium">Associated order</h3>{selectedCoupon.order ? <p className="mt-2 text-sm">{selectedCoupon.order.orderReference || selectedCoupon.order.orderId}<span className="block text-neutral-500">{selectedCoupon.order.createdAt ? new Date(selectedCoupon.order.createdAt).toLocaleString("en-LK") : ""} · {selectedCoupon.order.paymentStatus || "payment pending"} · {lkr((selectedCoupon.order.totalMinor || 0) / 100)}</span></p> : <p className="mt-2 text-sm text-neutral-500">No order has redeemed or reserved this coupon.</p>}</div></>}</aside></div>}
  </div>;
}
