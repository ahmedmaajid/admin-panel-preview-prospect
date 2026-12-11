"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Search, ChevronDown, X } from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";
import { emailDisplayState } from "@/lib/email/state";
import { allowedOrderStatuses } from "@/lib/order-status";
import PaymentReconciliation from "./PaymentReconciliation";
import PaymentHistory from "./PaymentHistory";
import WorkshopLog from "./WorkshopLog";
import WhatsAppPayment from "./WhatsAppPayment";
import OrderAdjustments from "./OrderAdjustments";
import OrderMockup from "./OrderMockup";
import { OrderNote, OrderAddons, OrderAttentionSummary } from "./OrderAttention";
import { orderFinancials } from "@/lib/order-financials";

const labels = { pending: "Pending", confirmed: "Confirmed", processing: "Processing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
const money = (value) => `LKR ${Number(value || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;
const paymentColors = {
  paid: "bg-emerald-50 text-emerald-800",
  pending: "bg-amber-50 text-amber-800",
  authorized: "bg-amber-50 text-amber-800",
  unpaid: "bg-neutral-100 text-neutral-700",
  failed: "bg-rose-50 text-rose-800",
  cancelled: "bg-neutral-100 text-neutral-700",
  refunded: "bg-blue-50 text-blue-800",
  "partially refunded": "bg-blue-50 text-blue-800",
  chargeback: "bg-orange-50 text-orange-800",
};

function PaymentBadge({ status, refundedMinor = 0 }) {
  const label = status || "unpaid";
  return <span className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs font-medium ${paymentColors[label] || paymentColors.unpaid}`}>
    {label === "paid" && <span aria-hidden="true" className="relative flex size-1.5"><span className="absolute inline-flex size-full rounded-full bg-emerald-500 opacity-70 motion-safe:animate-[ping_1s_ease-out_1]" /><span className="relative size-1.5 rounded-full bg-emerald-600" /></span>}
    Payment: <span className="capitalize">{label}</span>
    {refundedMinor > 0 && <span className="border-l border-blue-200 pl-1.5 tabular-nums">{money(refundedMinor / 100)}</span>}
  </span>;
}

function StatusControl({ order, sandboxTesting, saving, onChange }) {
  const available = allowedOrderStatuses(order, sandboxTesting);
  const disabled = saving === order.orderId || available.length === 0;
  let reason = orderFinancials(order).dueMinor > 0 && order.paymentStatus === "paid" ? "Settle the additional balance before fulfilling" : "";
  if (!available.length) {
    if (order.status === "delivered") reason = "Delivered order · no further status changes";
    else if (order.status === "cancelled") reason = "Order cancelled";
    else if (order.paymentMode === "sandbox" && !sandboxTesting) reason = "Sandbox test · status changes are disabled";
    else if (orderFinancials(order).dueMinor > 0 && order.paymentStatus === "paid") reason = "Settle the additional balance before fulfilling";
    else if (order.paymentStartedAt && ["pending", "paid"].includes(order.paymentStatus)) reason = "Reconcile or refund the PayHere payment before cancelling";
    else if (order.paymentReview) reason = "Resolve the payment review before changing status";
    else reason = "No status changes are available for this order";
  }
  return <div className="flex flex-col items-end gap-1">
    <label className="relative">
      <select aria-label={`Status for ${order.orderId}`} value={order.status} disabled={disabled} onChange={(event) => onChange(order, event.target.value)} className="h-8 appearance-none rounded-sm bg-neutral-100 px-3 pr-8 text-xs text-[#48484a] disabled:cursor-not-allowed disabled:opacity-70">
        <option value={order.status}>{labels[order.status]}</option>
        {available.map((value) => <option key={value} value={value}>{labels[value]}</option>)}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-2 top-2.5 text-[#86868b]" />
    </label>
    {reason && <p className="max-w-56 text-right text-[11px] leading-snug text-neutral-500">{reason}</p>}
  </div>;
}

function TrackingReference({ order }) {
  const [copied, setCopied] = useState(false);
  if (!order.trackingId) return <p className="mt-1 text-xs text-[#86868b]">Tracking ID: {order.paymentStatus === "paid" ? "Not issued for this order" : "Issued after payment confirmation"}</p>;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.trackingId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { setCopied(false); }
  };
  return <div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span className="text-[#6e6e73]">Tracking ID</span><span className="break-all font-medium">{order.trackingId}</span><button type="button" onClick={copy} className="text-[#0071e3] underline underline-offset-2" aria-label={`Copy tracking ID for ${order.orderReference || order.orderId}`}>{copied ? "Copied" : "Copy"}</button></div>;
}

export default function OrderManager() {
  const [paymentFilter, setPaymentFilter] = useState("");
  const [attention, setAttention] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [reconciling, setReconciling] = useState(null);
  const [sandboxTesting, setSandboxTesting] = useState(false); const [orders, setOrders] = useState([]); const [summary, setSummary] = useState({ totalValue: 0, paidValue: 0, pendingValue: 0 }); const [statuses, setStatuses] = useState([]); const [query, setQuery] = useState(""); const [status, setStatus] = useState(""); const [loading, setLoading] = useState(true); const [refreshing, setRefreshing] = useState(false); const [lastUpdated, setLastUpdated] = useState(null); const [error, setError] = useState(""); const [expanded, setExpanded] = useState(null); const [saving, setSaving] = useState(""); const [statusPrompt, setStatusPrompt] = useState(null); const [statusPhrase, setStatusPhrase] = useState(""); const [cancelReason, setCancelReason] = useState(""); const [retryingEmail, setRetryingEmail] = useState("");
  const load = useCallback(async (manualRefresh = false) => { if (manualRefresh) setRefreshing(true); else setLoading(true); setError(""); try { const params = new URLSearchParams({ q: query, status, payment: paymentFilter, attention, page: String(page) }); const response = await adminFetch(`/api/admin/orders?${params}`); const data = await response.json(); if (!response.ok) throw new Error(data.message); setOrders(data.orders); setCount(data.count || 0); setSummary(data.summary || { totalValue: 0, paidValue: 0, pendingValue: 0 }); setStatuses(data.statuses); setSandboxTesting(Boolean(data.sandboxTesting)); setLastUpdated(new Date()); } catch (e) { setError(e.message || "Could not load orders."); } finally { setLoading(false); setRefreshing(false); } }, [query, status, paymentFilter, attention, page]);
  useEffect(() => { const timer = window.setTimeout(load, 250); return () => window.clearTimeout(timer); }, [load]);
  const changeStatus = (order, next) => { if (next === order.status) return; setStatusPhrase(""); setCancelReason(""); setStatusPrompt({ order, next }); };
  const saveStatus = async (event) => { event.preventDefault(); if (!statusPrompt || statusPhrase !== statusPrompt.next || saving) return; const { order, next } = statusPrompt; setSaving(order.orderId); setError(""); try { const response = await adminFetch("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.orderId, status: next, confirmation: statusPhrase, updatedAt: order.updatedAt, reason: next === "cancelled" ? cancelReason : "" }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setOrders((current) => current.map((item) => item.orderId === order.orderId ? data.order : item)); setStatusPrompt(null); setStatusPhrase(""); } catch (e) { setError(e.message || "Could not update order."); } finally { setSaving(""); } };
  const retryEmail = async (order, event) => {
    setRetryingEmail(event.key); setError("");
    try {
      const response = await adminFetch("/api/admin/orders/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.orderId, kind: event.kind, eventKey: event.key }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setOrders((current) => current.map((item) => item.orderId === order.orderId ? data.order : item));
    } catch (e) { setError(e.message || "Could not retry email."); } finally { setRetryingEmail(""); }
  };
  return <section className="mt-1 min-w-0 space-y-1 font-montreal text-[#1d1d1f]">
    <WorkshopLog />
    <div className="rounded-sm bg-white p-4"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-sm font-medium">All orders</h2><p className="mt-1 text-sm text-[#6e6e73]">{count} matching orders</p>{lastUpdated && <p className="mt-1 text-xs text-neutral-500">Last updated {lastUpdated.toLocaleTimeString("en-LK")}</p>}</div><button type="button" disabled={refreshing} onClick={() => load(true)} className="h-9 rounded-sm bg-neutral-100 px-4 text-sm hover:bg-neutral-200 disabled:opacity-50">{refreshing ? "Refreshing…" : "Refresh"}</button></div><div className="mt-4 grid gap-1 sm:grid-cols-3"><div className="rounded-sm bg-neutral-50 px-3 py-3"><p className="text-xs text-[#6e6e73]">Total order value</p><p className="mt-1 text-sm font-medium tabular-nums">{money(summary.totalValue)}</p></div><div className="rounded-sm bg-emerald-50 px-3 py-3"><p className="text-xs text-emerald-800">Payment applied to orders</p><p className="mt-1 text-sm font-medium tabular-nums text-emerald-900">{money(summary.paidValue)}</p></div><div className="rounded-sm bg-amber-50 px-3 py-3"><p className="text-xs text-amber-800">Pending payment value</p><p className="mt-1 text-sm font-medium tabular-nums text-amber-900">{money(summary.pendingValue)}</p></div></div><div className="mt-4 flex flex-col gap-1 sm:flex-row"><label className="flex h-9 min-h-9 flex-1 items-center gap-2 rounded-sm bg-neutral-100 px-3"><Search size={16} className="text-[#6b7280]" /><input aria-label="Search orders" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="Search order ID, customer, phone or email" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label><label className="relative"><select aria-label="Filter by order status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-9 w-full appearance-none rounded-sm bg-neutral-100 px-3 pr-9 text-sm sm:w-44"><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{labels[value]}</option>)}</select><ChevronDown size={15} className="pointer-events-none absolute right-3 top-2.5 text-[#6b7280]" /></label><button type="button" onClick={load} className="h-9 rounded-sm bg-[#0071e3] px-4 text-sm text-white hover:bg-[#0077ed]">Search</button></div></div>
    <p className="rounded-sm bg-white px-4 py-2 text-xs text-neutral-500">Values include saved adjustments for matching orders. Cancelled and test orders remain included unless filtered out. Overpayments: {money(summary.creditValue)} (refunds must be handled separately).</p>
    <div className="flex flex-wrap items-center gap-2 rounded-sm bg-white px-4 pb-4 text-sm">
      <select aria-label="Filter by payment status" value={paymentFilter} onChange={(event) => { setPaymentFilter(event.target.value); setPage(1); }} className="h-9 rounded-sm bg-neutral-100 px-3"><option value="">All original payment statuses</option>{["unpaid", "pending", "authorized", "paid", "failed", "cancelled", "refunded", "chargeback"].map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select>
      <select aria-label="Payment investigation filter" value={attention} onChange={(event) => { setAttention(event.target.value); setPage(1); }} className="h-9 rounded-sm bg-neutral-100 px-3"><option value="">All investigations</option><option value="stale">Uncertain for 15+ minutes</option><option value="review">Review required</option><option value="capture">Capture check needed</option></select>
      <span className="text-xs text-[#6e6e73]">{count} matching orders · Check unresolved payments daily</span>
    </div>
    {error && <p role="alert" className="rounded-sm bg-[#fff1f2] px-4 py-3 text-sm text-[#be123c]">{error}</p>}
    {loading ? <div className="rounded-sm bg-white p-8 text-sm text-[#6e6e73]">Loading orders…</div> : orders.length === 0 ? <div className="rounded-sm bg-white p-12 text-center"><p className="mt-3 text-sm text-[#6e6e73]">No orders match these filters.</p></div> : <div className="space-y-5">{orders.map((order) => <article key={order.orderId} className="rounded-md border border-blue-200 bg-white p-4"><div className="-mx-4 -mt-4 mb-4 flex flex-wrap items-start justify-between gap-4 rounded-t-md border-b border-neutral-200 bg-neutral-50/80 px-4 py-4"><div className="min-w-0 flex-1"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-[17px] font-medium tracking-tight text-neutral-950 tabular-nums">{order.orderReference || order.orderId}</h3><span className="rounded-sm bg-neutral-100 px-2 py-1 text-xs text-[#626269]">{labels[order.status]}</span></div><p className="mt-2 break-words text-sm leading-relaxed text-[#6e6e73]">{order.customer.name} · {order.customer.phone}{order.customer.email ? ` · ${order.customer.email}` : ""}</p><p className="mt-1 text-xs text-[#9ca3af]">{new Date(order.createdAt).toLocaleString("en-LK")}</p><TrackingReference order={order} /></div></div><div className="flex w-full flex-wrap items-center justify-between gap-3 sm:w-auto sm:justify-end"><strong className="whitespace-nowrap text-base font-medium tabular-nums">{money(orderFinancials(order).totalMinor / 100)}</strong><StatusControl order={order} sandboxTesting={sandboxTesting} saving={saving} onChange={changeStatus} /></div></div><div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#eeeef0] pt-3 text-sm text-[#4b5563]"><span><b className="text-[#111827]">{order.items.length}</b> item{order.items.length === 1 ? "" : "s"}</span><span className="capitalize">{order.fulfilment.type}</span><PaymentBadge refundedMinor={orderFinancials(order).refundedMinor} status={orderFinancials(order).refundedMinor > 0 ? (orderFinancials(order).receivedMinor === 0 ? "refunded" : "partially refunded") : order.orderAdjustments?.length && orderFinancials(order).dueMinor > 0 && orderFinancials(order).receivedMinor > 0 ? "balance due" : order.orderAdjustments?.length && orderFinancials(order).totalMinor === 0 ? "not required" : order.paymentStatus} />{(order.orderAdjustments?.length > 0 || order.manualRefundEvents?.length > 0) && <span className="text-xs text-neutral-600">Revised balance due: {money(orderFinancials(order).dueMinor / 100)}{orderFinancials(order).creditMinor > 0 ? ` · Overpayment: ${money(orderFinancials(order).creditMinor / 100)}` : ""}</span>}{order.paymentMode === "sandbox" && <span className="text-xs text-[#6e6e73]">Sandbox test · do not fulfil</span>}{order.paymentReview && <span className="text-xs text-amber-800">Payment requires review</span>}<button type="button" onClick={() => setExpanded(expanded === order.orderId ? null : order.orderId)} className="ml-auto inline-flex min-h-8 items-center text-[#0071e3] hover:underline underline-offset-4">{expanded === order.orderId ? "Hide details" : "View details"}</button></div><OrderAttentionSummary order={order} />{expanded === order.orderId && <div className="mt-4 space-y-4 rounded-sm bg-white p-4 ring-2 ring-blue-500">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 [&_section]:min-w-0 [&_p]:break-words"><section><h4 className="text-xs font-medium uppercase tracking-wide text-[#6e6e73]">Customer</h4><p className="mt-2 text-sm">{order.customer.name}</p><p className="text-sm text-[#4b5563]">{order.customer.phone}</p>{order.customer.email && <p className="text-sm text-[#4b5563]">{order.customer.email}</p>}{order.customer.company && <p className="text-sm text-[#4b5563]">{order.customer.company}</p>}</section><section><h4 className="text-xs font-medium uppercase tracking-wide text-[#6e6e73]">Delivery address</h4><p className="mt-2 text-sm text-[#4b5563]">{order.fulfilment.type === "pickup" ? "Pickup" : [order.customer.address, order.customer.city, order.customer.district, order.customer.postalCode, order.customer.country].filter(Boolean).join(", ")}</p></section><section><h4 className="text-xs font-medium uppercase tracking-wide text-[#6e6e73]">Order</h4><p className="mt-2 text-sm text-[#4b5563]">Placed {new Date(order.createdAt).toLocaleString("en-LK")}</p><p className="text-sm text-[#4b5563]">Channel: {order.channel} · Original payment: {order.paymentStatus}</p><p className="text-sm text-[#4b5563]">Fulfilment fee: {money(order.fulfilment.fee)}</p></section></div>
      {order.billingAddress && <section className="border-t border-[#f1f1f3] pt-4"><h4 className="text-xs font-medium uppercase tracking-wide text-[#6e6e73]">Billing address</h4><p className="mt-2 text-sm text-[#4b5563]">{[order.billingAddress.line1, order.billingAddress.city, order.billingAddress.district, order.billingAddress.postalCode, order.billingAddress.country].filter(Boolean).join(", ")}</p></section>}
      {order.trackingId && <section className="border-t border-[#f1f1f3] pt-4"><h4 className="text-xs font-medium uppercase tracking-wide text-[#6e6e73]">Customer tracking</h4><a href={`/track-order?id=${encodeURIComponent(order.trackingId)}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block break-all text-sm text-[#0071e3] underline underline-offset-2">{order.trackingId}</a></section>}
      {(order.isGift || order.giftMessage) && <OrderNote title="Gift message" gift>{order.giftMessage || "Gift order"}</OrderNote>}
      {order.customer.note && <OrderNote title="Customer order note">{order.customer.note}</OrderNote>}
      <section className="border-t border-[#f1f1f3] pt-4"><h4 className="text-xs font-medium uppercase tracking-wide text-[#6e6e73]">Items</h4><div className="mt-3 divide-y divide-[#f1f1f3]">{order.items.map((item, index) => <div key={`${order.orderId}-${index}`} className="py-4 first:pt-0"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 flex-1 gap-3">{order.items.length > 1 && <span aria-hidden="true" className="w-9 shrink-0 select-none pt-1 text-[30px] font-medium leading-none tabular-nums tracking-tight text-[#e1e1e5]">{String(index + 1).padStart(2, "0")}</span>}<div className="relative size-14 shrink-0 overflow-hidden rounded bg-[#f3f4f6]">{item.image && <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />}</div><div className="min-w-0"><p className="font-medium">{item.name}</p><p className="mt-1 text-sm text-[#4b5563]">{[item.layout?.label, item.coverType, item.bindingLabel || item.binding, (item.spiralColourLabel || item.spiralColour) && `${item.spiralColourLabel || item.spiralColour} spiral`, item.innerPages?.label, item.paper, item.finish, item.cover?.name, item.colour?.name].filter(Boolean).join(" · ")}</p><p className="mt-1 text-sm text-[#6b7280]">Quantity {item.quantity} · {money(item.unitPrice)} each</p></div></div><strong className="shrink-0 text-sm">{money(item.lineTotal)}</strong></div>
        {item.personalisation?.text && <div className="mt-3 rounded-sm bg-neutral-50 p-3 text-sm"><span className="font-medium">Personalisation</span><p className="mt-1 text-[#4b5563]">{item.personalisation.text}{item.personalisation.font ? ` · ${item.personalisation.font}` : ""}{item.personalisation.placement ? ` · ${item.personalisation.placement}` : ""}{item.personalisation.letteringMethod === "debossing" ? " · Debossing" : item.personalisation.letteringMethod === "gold-foil" ? " · Gold Foil" : item.personalisation.foil ? ` · ${item.personalisation.foil}${["Gold", "Silver", "Rose", "Rose gold", "Rose Gold"].includes(item.personalisation.foil) ? " foil" : " print"}` : ""}</p>{item.personalisation.fontUrl && <a href={item.personalisation.fontUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs underline underline-offset-4">Open selected font file for production ↗</a>}</div>}
        {item.optionSelections?.length > 0 && <div className="mt-3 rounded-sm bg-neutral-50 p-3 text-sm"><span className="font-medium">Product options</span><ul className="mt-1 space-y-1 text-[#4b5563]">{item.optionSelections.map((group) => <li key={group.groupKey}>{group.groupName}: {(group.choices || []).map((choice) => choice.name).join(", ")}</li>)}</ul></div>}
        <OrderMockup item={item} reference={order.orderReference || order.orderId} />
        {item.addOns?.length > 0 && <div className="mt-3"><OrderAddons addons={item.addOns} /></div>}
        {item.note && <div className="mt-3"><OrderNote title="Item instructions">{item.note}</OrderNote></div>}
        {item.ownDesignUrl && <a href={`/api/admin/orders/${encodeURIComponent(order.orderId)}/items/${index}/design`} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center gap-3 rounded-sm border border-neutral-200 bg-neutral-50 px-3 py-3 text-sm transition-colors hover:bg-[#f5f5f7]"><span className="shrink-0 text-[11px] font-medium tracking-wide text-[#86868b]">{item.ownDesignUrl.toLowerCase().endsWith(".png") ? "PNG" : "PDF"}</span><span className="min-w-0 flex-1"><span className="block text-[#1d1d1f]">Customer cover design</span><span className="mt-0.5 block truncate text-xs text-[#6e6e73]">{item.designFileName || "Uploaded design"}</span></span><span className="shrink-0 text-[13px] text-[#0071e3]">View design</span></a>}
      </div>)}</div></section>
      {order.channel === "whatsapp" ? <WhatsAppPayment order={order} onSaved={() => load()} /> : order.checkoutVersion === 2 && <PaymentHistory order={order} onReconcile={() => setReconciling(order)} />}
      <OrderAdjustments key={`${order.orderId}-${order.updatedAt}`} order={order} onSaved={() => load()} onReload={load} />
      {order.emailEvents?.length > 0 && <section className="border-t border-[#f1f1f3] pt-4 text-sm"><h4 className="font-medium">Email notifications</h4><p className="mt-1 text-[#6e6e73]">Sent means accepted by the provider, not necessarily delivered to the inbox.</p><ul className="mt-2 divide-y divide-[#f1f1f3]">{order.emailEvents.map((event) => { const state = emailDisplayState(event); return <li key={event.key} className="flex flex-wrap items-center justify-between gap-2 py-2"><div><p>{event.kind === "admin_review" ? "Payment investigation — admin" : event.kind === "admin_paid" ? "Paid order — admin" : event.kind === "paid" ? "Payment received — customer" : labels[event.kind] + " — customer"}</p><p className="mt-1 text-xs text-[#6e6e73]">{({ sent: "Sent", failed: "Failed", pending: "Pending", sending: "Pending", review: "Review required" })[state]}{event.lastError ? " · " + event.lastError : ""}{state === "review" ? " Check Resend before taking further action." : ""}</p></div>{(state === "pending" || state === "failed") && <button type="button" disabled={Boolean(retryingEmail)} onClick={() => retryEmail(order, event)} className="rounded-sm px-2 py-1 text-[#0071e3] hover:bg-[#f5f5f7] disabled:opacity-50">{retryingEmail === event.key ? "Sending…" : state === "failed" ? "Retry email" : "Send email"}</button>}</li>; })}</ul></section>}
      <OrderAddons addons={order.orderAddOns} title="Order add-ons" />
      <div className="flex flex-wrap justify-end gap-x-8 gap-y-2 border-t border-[#f1f1f3] pt-4 text-sm"><span>Original subtotal <strong className="ml-2">{money(order.subtotal)}</strong></span>{order.coupon && <span>Promo code {order.coupon.code} <strong className="ml-2 text-green-800">−{money((order.discountMinor || order.coupon.discountAmountMinor) / 100)}</strong></span>}{order.bulkDiscountMinor > 0 && <span>10% quantity discount <strong className="ml-2 text-green-800">−{money(order.bulkDiscountMinor / 100)}</strong></span>}<span>Fulfilment <strong className="ml-2">{money(order.fulfilment.fee)}</strong></span><span className="text-base">Revised total <strong className="ml-2">{money(orderFinancials(order).totalMinor / 100)}</strong></span></div>
      <footer className="-mx-4 -mb-4 flex items-center justify-between gap-4 rounded-b-sm border-t border-[#e5e5e8] bg-[#fafafa] px-4 py-4">
        <div className="min-w-0"><p className="text-xs text-[#6e6e73]">End of order</p><p className="mt-1 truncate text-xs text-[#86868b]">{order.orderReference || order.orderId}</p></div>
        {order.orderReference && <span aria-hidden="true" className="select-none text-[36px] font-medium leading-none tracking-tight text-[#e1e1e5] sm:text-[44px]">{order.orderReference.split("-").at(-1)}</span>}
      </footer>
    </div>}</article>)}</div>}
    {count > 20 && <div className="flex items-center justify-between rounded-sm bg-white p-4 text-sm"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="h-8 rounded-sm bg-neutral-100 px-3 disabled:opacity-40">Previous</button><span className="text-[#6e6e73]">Page {page} of {Math.ceil(count / 20)}</span><button type="button" disabled={page * 20 >= count || loading} onClick={() => setPage((value) => value + 1)} className="h-8 rounded-sm bg-neutral-100 px-3 disabled:opacity-40">Next</button></div>}
    {reconciling && <PaymentReconciliation order={reconciling} onClose={() => setReconciling(null)} onSaved={(updated) => { setOrders((current) => current.map((order) => order.orderId === updated.orderId ? updated : order)); setReconciling(null); }} />}
    {statusPrompt && <div className="fixed inset-0 z-[100] grid place-items-center bg-black/30 p-4 backdrop-blur-[3px]" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) { setStatusPrompt(null); setStatusPhrase(""); } }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="order-status-title" aria-describedby="order-status-description" className="w-full max-w-[420px] animate-[admin-alert-in_180ms_ease-out_both] rounded-[14px] bg-white p-6 text-[#1d1d1f] shadow-[0_24px_80px_rgba(0,0,0,.2)]">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#6e6e73]">Order {statusPrompt.order.orderId}</p><h2 id="order-status-title" className="mt-1 text-[18px] font-medium tracking-[-0.03em]">Confirm status change</h2></div>
          <button type="button" aria-label="Close dialog" disabled={Boolean(saving)} onClick={() => { setStatusPrompt(null); setStatusPhrase(""); }} className="grid size-8 shrink-0 place-items-center rounded-full text-[#6e6e73] transition-colors hover:bg-[#f5f5f7] hover:text-[#1d1d1f] disabled:opacity-50"><X size={17} /></button>
        </div>
        <p id="order-status-description" className="mt-5 text-[14px] leading-relaxed text-[#4b5563]">This will update the order to <span className="font-medium text-[#1d1d1f]">{labels[statusPrompt.next]}</span>. Type <code className="rounded bg-[#f5f5f7] px-1.5 py-0.5 font-mono text-[12px] text-[#48484a]">{statusPrompt.next}</code> to confirm.</p>
        <form onSubmit={saveStatus} className="mt-4">
          <label htmlFor="confirm-order-status" className="mb-1.5 block text-[13px] font-medium">New status</label>
          <input id="confirm-order-status" autoFocus autoComplete="off" spellCheck={false} value={statusPhrase} onChange={(event) => setStatusPhrase(event.target.value)} placeholder={statusPrompt.next} className="h-11 w-full rounded-md bg-[#f5f5f7] px-3 text-[14px] outline-none transition-shadow placeholder:text-[#86868b] focus-visible:ring-2 focus-visible:ring-[#0071e3]" />
          {statusPrompt.next === "cancelled" && <label className="mt-4 block text-[13px] font-medium">Reason for cancellation <span className="font-normal text-[#6e6e73]">(included in the customer email)</span><textarea required maxLength={1000} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} className="mt-1.5 min-h-24 w-full rounded-md bg-[#f5f5f7] p-3 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]" /></label>}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" disabled={Boolean(saving)} onClick={() => { setStatusPrompt(null); setStatusPhrase(""); }} className="h-9 rounded-[10px] px-4 text-[14px] text-[#0071e3] transition-colors hover:bg-[#f5f5f7] disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={statusPhrase !== statusPrompt.next || Boolean(saving) || (statusPrompt.next === "cancelled" && !cancelReason.trim())} className="h-9 rounded-[10px] bg-[#0071e3] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#0077ed] disabled:cursor-not-allowed disabled:bg-[#a8c9ed]">{saving ? "Updating…" : "Update status"}</button>
          </div>
        </form>
      </section>
    </div>}
  </section>;
}
