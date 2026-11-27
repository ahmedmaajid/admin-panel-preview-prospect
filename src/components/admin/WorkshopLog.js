"use client";

import { useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";

const fields = [["customer", "Customer name", true], ["phone", "Phone", true], ["product", "Product", true], ["layout", "Inner layout"], ["cover", "Cover design"], ["binding", "Binding / spiral colour"], ["paper", "Paper"], ["finish", "Cover finish"], ["personalisation", "Name, font, lettering finish and placement"], ["delivery", "Delivery / pickup and address"], ["paymentNote", "Offline payment notes"], ["notes", "Add-ons and workshop notes"]];
const control = "mt-1 min-h-9 w-full rounded-sm border border-neutral-200 bg-neutral-50 px-3 py-2 text-[13px] focus:outline-2 focus:outline-blue-500";
const action = "inline-flex min-h-9 items-center justify-center rounded-sm border border-neutral-200 px-4 text-[13px] hover:bg-neutral-50 disabled:opacity-50";

export default function WorkshopLog() {
  const [open, setOpen] = useState(false), [rows, setRows] = useState([]), [total, setTotal] = useState(0);
  const [from, setFrom] = useState(""), [to, setTo] = useState("");
  const [loading, setLoading] = useState(false), [error, setError] = useState("");
  const [hasLoaded, setHasLoaded] = useState(false);
  const [manual, setManual] = useState(false), [saving, setSaving] = useState(false), [notice, setNotice] = useState("");
  const query = new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) });
  async function load() {
    setLoading(true); setError("");
    try {
      const response = await adminFetch(`/api/admin/workshop-log?${query}`);
      const data = await response.json();
      if (!response.ok) throw Error(data.message);
      setRows(data.rows); setTotal(data.total); setHasLoaded(true);
    } catch (e) { setError(e.message || "Could not load the order log."); } finally { setLoading(false); }
  }
  return <section className="rounded-sm border border-neutral-200 bg-white p-4">
    <button type="button" aria-expanded={open} onClick={() => { const next = !open; setOpen(next); if (next && !hasLoaded) load(); }} className="flex w-full items-center justify-between text-left font-medium"><span>Workshop order log <span className="ml-2 text-[12px] font-normal text-neutral-500">Sheet view and Excel export</span></span><span aria-hidden="true">{open ? "−" : "+"}</span></button>
    {open && <div className="mt-4 space-y-4">
      <p className="max-w-3xl text-[13px] leading-relaxed text-neutral-500">One row per item, with its cover, layout, binding and personalisation. Online orders appear automatically. Record agreed WhatsApp orders here; opening a WhatsApp chat does not create a confirmed order or verify payment.</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-[12px]">From<input type="date" value={from} onChange={e => setFrom(e.target.value)} className={control} /></label>
        <label className="text-[12px]">To<input type="date" value={to} onChange={e => setTo(e.target.value)} className={control} /></label>
        <button type="button" disabled={loading} onClick={load} className={action}>{loading ? "Loading…" : "Refresh log"}</button>
        <a href={`/api/admin/workshop-log?${query}&format=csv`} className={action}>Export for Excel (CSV)</a>
        <button type="button" onClick={() => setManual(value => !value)} className={`${action} bg-neutral-900 text-white hover:bg-neutral-700`}>{manual ? "Close form" : "Record WhatsApp order"}</button>
      </div>
      {notice && <p role="status" className="text-[13px] text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="text-[13px] text-red-700">{error}</p>}
      {manual && <form className="rounded-sm border border-neutral-200 p-4" onSubmit={async event => {
        event.preventDefault(); if (saving) return;
        const form = event.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        setSaving(true); setError(""); setNotice("");
        try {
          const response = await adminFetch("/api/admin/workshop-log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...values, quantity: Number(values.quantity), total: Number(values.total) }) });
          const data = await response.json(); if (!response.ok) throw Error(data.message);
          form.reset(); setManual(false); setNotice(`WhatsApp order ${data.reference} recorded. Offline payment has not been gateway-verified.`); load();
        } catch (e) { setError(e.message); } finally { setSaving(false); }
      }}>
        <fieldset disabled={saving} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(([name, label, required]) => <label key={name} className="text-[12px]">{label}{required ? " *" : ""}<input name={name} required={required} maxLength={["notes"].includes(name) ? 1000 : ["personalisation", "delivery", "paymentNote"].includes(name) ? 500 : name === "phone" ? 50 : name === "customer" ? 160 : name === "product" ? 200 : 100} className={control} /></label>)}
          <label className="text-[12px]">Quantity *<input name="quantity" required type="number" min="1" max="10000" step="1" defaultValue="1" className={control} /></label>
          <label className="text-[12px]">Agreed total, LKR *<input name="total" required type="number" min="0" max="100000000" step="0.01" className={control} /></label>
          <div className="flex items-end"><button className={`${action} bg-blue-600 text-white hover:bg-blue-500`}>{saving ? "Saving…" : "Save WhatsApp record"}</button></div>
        </fieldset>
      </form>}
      <p className="text-[12px] text-neutral-500">Showing {rows.length} of {total} item rows. Export includes every row in the selected date range.</p>
      <div tabIndex={0} role="region" aria-label="Workshop order sheet" className="max-h-[560px] overflow-auto border border-neutral-200 focus:outline-2 focus:outline-blue-500">
        <table className="w-full whitespace-nowrap text-left text-[12px]"><thead className="sticky top-0 bg-neutral-100"><tr>{["Date", "Reference", "Channel", "Customer", "Phone", "Product", "Layout", "Cover", "Binding", "Paper / finish", "Personalisation", "Qty", "Line total", "Payment", "Status"].map(label => <th key={label} className="border-b border-neutral-200 px-3 py-3 font-medium">{label}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={`${row.reference}-${index}`} className="odd:bg-white even:bg-neutral-50">{[new Date(row.date).toLocaleDateString("en-LK", { timeZone: "Asia/Colombo" }), row.reference, row.channel, row.customer, row.phone, row.product, row.layout, row.cover, [row.coverType, row.binding, row.spiral].filter(Boolean).join(" · "), [row.paper, row.finish].filter(Boolean).join(" · "), [row.personalisation, row.font, row.foil].filter(Boolean).join(" · "), row.quantity, Number(row.lineTotal || 0).toLocaleString("en-LK"), row.payment, row.status].map((value, column) => <td key={column} className="border-b border-neutral-100 px-3 py-2.5">{value}</td>)}</tr>)}</tbody></table>
        {!rows.length && !loading && <p className="p-6 text-[13px] text-neutral-500">No orders in this date range.</p>}
      </div>
    </div>}
  </section>;
}
