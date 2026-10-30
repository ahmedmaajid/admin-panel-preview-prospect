"use client";

import { useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { calculateDeliveryEstimate, formatDeliveryDate, formatDeliveryWindow, localDateKey } from "@/lib/delivery-dates";
import { cleanDeliverySettings, validDeliveryDate } from "@/lib/delivery-settings";

const input = "mt-1.5 min-h-10 w-full rounded-sm border border-neutral-200 bg-neutral-50 px-3 py-2 text-[13px] text-neutral-900 outline-none transition focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 disabled:opacity-50";
const block = "min-w-0 rounded-sm bg-white p-5 sm:p-6";
const hint = "mt-1.5 text-[13px] leading-relaxed text-neutral-500";
const label = "block text-[13px] font-medium text-neutral-700";

export default function DeliveryManager() {
  const [settings, setSettings] = useState(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [holiday, setHoliday] = useState({ date: "", name: "" });
  const [previewDate, setPreviewDate] = useState(() => localDateKey());

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/settings/delivery").then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load delivery settings.");
      if (active) { setSettings(data.settings); setSaved(JSON.stringify(data.settings)); setError(""); }
    }).catch(issue => { if (active) setError(issue.message); });
    return () => { active = false; };
  }, [reload]);

  const preview = useMemo(() => {
    if (!settings || !validDeliveryDate(previewDate)) return null;
    try { return calculateDeliveryEstimate(cleanDeliverySettings(settings), new Date(`${previewDate}T06:00:00Z`)); } catch { return null; }
  }, [settings, previewDate]);
  const dirty = Boolean(settings && JSON.stringify(settings) !== saved);
  const change = (key, value) => { setSettings(current => ({ ...current, [key]: value })); setMessage(""); };
  const changeNested = (section, key, value) => { setSettings(current => ({ ...current, [section]: { ...current[section], [key]: value } })); setMessage(""); };
  function addDay() {
    setError("");
    if (!validDeliveryDate(holiday.date) || !holiday.name.trim()) { setError("Choose a valid date and add a holiday or closure name."); return; }
    if (settings.nonWorkingDays.some(row => row.date === holiday.date)) { setError("That non-working date is already listed."); return; }
    if (settings.nonWorkingDays.length >= 366) { setError("You can add up to 366 non-working dates."); return; }
    change("nonWorkingDays", [...settings.nonWorkingDays, { ...holiday, name: holiday.name.trim(), excluded: true }].sort((a, b) => a.date.localeCompare(b.date)));
    setHoliday({ date: "", name: "" });
  }
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await adminFetch("/api/admin/settings/delivery", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save delivery settings.");
      setSettings(data.settings); setSaved(JSON.stringify(data.settings)); setMessage("Saved. Checkout will use this schedule for new orders.");
    } catch (issue) { setError(issue.message); } finally { setBusy(false); }
  }

  if (!settings) return <section className={`${block} mt-1`}>
    <h2 className="font-medium">Delivery & pre-orders</h2>
    <p role={error ? "alert" : "status"} className={hint}>{error || "Loading delivery settings…"}</p>
    {error && <button type="button" onClick={() => setReload(current => current + 1)} className="mt-4 text-sm underline underline-offset-4">Try again</button>}
  </section>;

  return <div className="mt-1 grid gap-1 bg-neutral-50 font-montreal">
    <header className={`${block} flex flex-wrap items-start justify-between gap-3`}>
      <div><h2 className="text-[18px] font-medium tracking-tight">Plan when orders arrive</h2><p className={`${hint} max-w-2xl`}>Manage the dates customers see at checkout and in order tracking. Changes apply to new orders; existing orders keep their original delivery information.</p></div>
      <span className="rounded-sm bg-neutral-100 px-2.5 py-1.5 text-[12px] text-neutral-600">{dirty ? "Unsaved changes" : "Saved schedule"}</span>
    </header>
    <form onSubmit={save}>
      <fieldset disabled={busy} className="min-w-0">
        <div className="grid min-w-0 items-start gap-1 lg:grid-cols-[minmax(0,1fr)_minmax(260px,.52fr)]">
        <div className="grid min-w-0 content-start gap-1">
          <section className={block} aria-labelledby="preorder-heading">
            <div className="flex items-start justify-between gap-4">
              <div><h3 id="preorder-heading" className="text-[15px] font-medium">Pre-orders</h3><p className={hint}>Accept orders now, with deliveries starting from a set date.</p></div>
              <label className="flex min-h-10 shrink-0 cursor-pointer items-center gap-2 text-[13px]">
                <input type="checkbox" role="switch" aria-label="Enable pre-orders" checked={settings.preorder.enabled} onChange={event => changeNested("preorder", "enabled", event.target.checked)} className="size-4 accent-neutral-900" />
                {settings.preorder.enabled ? "On" : "Off"}
              </label>
            </div>
            <fieldset disabled={!settings.preorder.enabled} className="mt-5 grid gap-4 disabled:opacity-55">
              <label className={`${label} max-w-xs`}>Deliveries start from<input required={settings.preorder.enabled} type="date" className={input} value={settings.preorder.deliveriesFrom} onChange={event => changeNested("preorder", "deliveriesFrom", event.target.value)} /></label>
              <label className={label}>Customer message <span className="font-normal text-neutral-400">(optional)</span><input type="text" className={input} maxLength={240} value={settings.preorder.message} onChange={event => changeNested("preorder", "message", event.target.value)} placeholder="For example: Thank you for being part of our new collection." /><span className="mt-1.5 block text-[12px] font-normal text-neutral-400">Shown alongside the delivery start date. {settings.preorder.message.length}/240</span></label>
            </fieldset>
            <p className={`${hint} mt-4`}>Pre-orders take priority over the ranges below until this date. From the start date onwards, standard delivery estimates resume automatically. You can also switch pre-orders off earlier.</p>
          </section>
          <section className={block} aria-labelledby="normal-delivery-heading">
            <h3 id="normal-delivery-heading" className="text-[15px] font-medium">Standard delivery</h3>
            <p className={hint}>Working days from the date an order is placed. Weekends and your non-working dates are skipped.</p>
            <div className="mt-5 grid max-w-md grid-cols-2 gap-3">
              <label className={label}>Earliest arrival<input required className={input} type="number" min="1" max="60" value={settings.normalMinWorkingDays} onChange={event => change("normalMinWorkingDays", Number(event.target.value))} /><span className="mt-1 block text-[12px] font-normal text-neutral-400">working days</span></label>
              <label className={label}>Latest arrival<input required className={input} type="number" min="1" max="60" value={settings.normalMaxWorkingDays} onChange={event => change("normalMaxWorkingDays", Number(event.target.value))} /><span className="mt-1 block text-[12px] font-normal text-neutral-400">working days</span></label>
            </div>
          </section>
          <section className={block} aria-labelledby="temporary-delivery-heading">
            <div className="flex items-start justify-between gap-4"><div><h3 id="temporary-delivery-heading" className="text-[15px] font-medium">Busy periods</h3><p className={hint}>Use a different delivery range during a sale, seasonal rush or other busy period.</p></div><label className="flex min-h-10 shrink-0 cursor-pointer items-center gap-2 text-[13px]"><input type="checkbox" role="switch" aria-label="Enable busy-period range" checked={settings.temporaryOverride.enabled} onChange={event => changeNested("temporaryOverride", "enabled", event.target.checked)} className="size-4 accent-neutral-900" />{settings.temporaryOverride.enabled ? "On" : "Off"}</label></div>
            <fieldset disabled={!settings.temporaryOverride.enabled} className="mt-5 grid gap-3 sm:grid-cols-2 disabled:opacity-55">
              <label className={label}>Earliest arrival<input required={settings.temporaryOverride.enabled} className={input} type="number" min="1" max="60" value={settings.temporaryOverride.minWorkingDays} onChange={event => changeNested("temporaryOverride", "minWorkingDays", Number(event.target.value))} /><span className="mt-1 block text-[12px] font-normal text-neutral-400">working days</span></label>
              <label className={label}>Latest arrival<input required={settings.temporaryOverride.enabled} className={input} type="number" min="1" max="60" value={settings.temporaryOverride.maxWorkingDays} onChange={event => changeNested("temporaryOverride", "maxWorkingDays", Number(event.target.value))} /><span className="mt-1 block text-[12px] font-normal text-neutral-400">working days</span></label>
              <label className={label}>Starts on<input required={settings.temporaryOverride.enabled} className={input} type="date" value={settings.temporaryOverride.startsOn || ""} onChange={event => changeNested("temporaryOverride", "startsOn", event.target.value)} /></label>
              <label className={label}>Ends on<input required={settings.temporaryOverride.enabled} className={input} type="date" value={settings.temporaryOverride.endsOn || ""} onChange={event => changeNested("temporaryOverride", "endsOn", event.target.value)} /></label>
            </fieldset>
            <p className={`${hint} mt-4`}>The standard range resumes after the end date. Pre-orders still take priority while their period is active.</p>
          </section>
          <section className={block} aria-labelledby="nonworking-heading">
            <h3 id="nonworking-heading" className="text-[15px] font-medium">Non-working dates</h3><p className={hint}>Add public holidays or closures. Saturdays and Sundays are already excluded.</p>
            <div className="mt-5 grid items-end gap-3 sm:grid-cols-[minmax(140px,.7fr)_minmax(0,1fr)_auto]">
              <label className={label}>Date<input className={input} type="date" value={holiday.date} onChange={event => setHoliday(current => ({ ...current, date: event.target.value }))} /></label>
              <label className={label}>Holiday or closure<input className={input} type="text" value={holiday.name} maxLength={80} onChange={event => setHoliday(current => ({ ...current, name: event.target.value }))} placeholder="For example: Public holiday" /></label>
              <button type="button" onClick={addDay} className="min-h-10 rounded-sm bg-neutral-100 px-4 text-[13px] font-medium hover:bg-neutral-200">Add date</button>
            </div>
            {settings.nonWorkingDays.length ? <ul className="mt-5 grid gap-1">{settings.nonWorkingDays.map(row => <li key={row.date} className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-neutral-50 px-3 py-2.5 text-[13px]"><span><span className="mr-3 text-neutral-500">{formatDeliveryDate(row.date)}</span>{row.name}</span><button type="button" aria-label={`Remove ${row.name} on ${row.date}`} onClick={() => change("nonWorkingDays", settings.nonWorkingDays.filter(day => day.date !== row.date))} className="min-h-7 text-neutral-500 underline underline-offset-4 hover:text-neutral-900">Remove</button></li>)}</ul> : <p className="mt-4 text-[13px] text-neutral-400">No additional non-working dates.</p>}
          </section>
        </div>
        <aside className="grid min-w-0 content-start gap-1 lg:sticky lg:top-4 lg:self-start" aria-label="Customer delivery preview">
          <section className={block}>
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">Customer preview</p><h3 className="mt-2 text-[17px] font-medium">What will checkout show?</h3>
            <label className={`${label} mt-5`}>If an order is placed on<input className={input} type="date" value={previewDate} onChange={event => setPreviewDate(event.target.value)} /></label>
            <div className="mt-5 rounded-sm bg-neutral-50 p-4" aria-live="polite">
              {preview ? <><span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">{preview.preorder ? "Pre-order" : "Estimated delivery"}</span><p className="mt-2 text-[16px] leading-snug font-medium">{formatDeliveryWindow(preview)}</p><p className="mt-3 text-[12px] leading-relaxed text-neutral-500">{preview.preorder ? "This is a delivery start date, not a guaranteed arrival date." : `Using ${preview.minWorkingDays}–${preview.maxWorkingDays} working days${preview.source === "temporary" ? " from the busy-period range" : " from the standard range"}.`}</p></> : <p className="text-[13px] text-neutral-500">Complete the dates and ranges to see a preview.</p>}
            </div>
            <p className={`${hint} mt-4`}>{dirty ? "This preview includes unsaved changes. Save below to update checkout." : "This preview uses the saved schedule."}</p>
          </section>
          <section className={block}><h3 className="text-[13px] font-medium">How the rules apply</h3><ol className="mt-3 space-y-2 text-[13px] leading-relaxed text-neutral-500"><li>1. Active pre-orders show the delivery start date.</li><li>2. Otherwise, an active busy period uses its temporary range.</li><li>3. All other orders use the standard range.</li></ol><p className={`${hint} mt-4`}>Saved order estimates stay unchanged when you edit this schedule.</p></section>
        </aside>
        </div>
        <footer className={`${block} mt-1 flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center`}>
          <div className="text-[13px]">{error ? <p role="alert" className="text-red-700">{error}</p> : message ? <p role="status" className="text-green-700">{message}</p> : <p className="text-neutral-500">{dirty ? "Your changes are not live yet." : "All changes saved."}</p>}</div>
          <button type="submit" disabled={busy || !dirty} className="min-h-10 shrink-0 rounded-sm bg-neutral-900 px-5 text-[13px] font-medium text-white transition hover:bg-neutral-700 disabled:opacity-40">{busy ? "Saving…" : "Save delivery settings"}</button>
        </footer>
      </fieldset>
    </form>
  </div>;
}
