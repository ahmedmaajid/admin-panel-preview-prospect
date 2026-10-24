"use client";

import { useEffect, useMemo, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { calculateDeliveryEstimate, formatDeliveryWindow } from "@/lib/delivery-dates";

const input = "mt-1 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50";

function DeliverySettings() {
  const [settings, setSettings] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [holiday, setHoliday] = useState({ date: "", name: "" });
  useEffect(() => { adminFetch("/api/admin/settings/delivery").then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message); setSettings(data.settings); }).catch((error) => setMessage(error.message || "Unable to load delivery settings.")); }, []);
  const preview = useMemo(() => { try { return settings ? calculateDeliveryEstimate(settings) : null; } catch { return null; } }, [settings]);
  const change = (key, value) => setSettings((current) => ({ ...current, [key]: value }));
  const changeOverride = (key, value) => setSettings((current) => ({ ...current, temporaryOverride: { ...current.temporaryOverride, [key]: value } }));
  const addDay = () => {
    if (!holiday.date || !holiday.name.trim()) return;
    if (settings.nonWorkingDays.some((row) => row.date === holiday.date)) { setMessage("That non-working date is already listed."); return; }
    change("nonWorkingDays", [...settings.nonWorkingDays, { ...holiday, name: holiday.name.trim(), excluded: true }].sort((a, b) => a.date.localeCompare(b.date)));
    setHoliday({ date: "", name: "" }); setMessage("");
  };
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await adminFetch("/api/admin/settings/delivery", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message);
      setSettings(data.settings); setMessage(data.message);
    } catch (error) { setMessage(error.message || "Unable to save delivery settings."); } finally { setBusy(false); }
  }
  if (!settings) return <section className="rounded-sm bg-white p-4"><h2 className="text-base font-medium">Delivery estimates</h2><p className="mt-2 text-sm text-neutral-500">{message || "Loading delivery settings…"}</p></section>;
  return <section className="rounded-sm bg-white p-4"><div className="max-w-3xl">
    <h2 className="text-base font-medium">Delivery estimates</h2><p className="mt-1 text-sm text-neutral-500">Weekends and the non-working dates below are skipped. Changes apply to new orders only.</p>
    <form onSubmit={save} className="mt-5 grid gap-6">
      <div><h3 className="text-sm font-medium">Normal operations</h3><div className="mt-2 grid max-w-md grid-cols-2 gap-3"><label className="text-sm">Earliest working day<input className={input} type="number" min="1" max="60" value={settings.normalMinWorkingDays} onChange={(e) => change("normalMinWorkingDays", Number(e.target.value))} /></label><label className="text-sm">Latest working day<input className={input} type="number" min="1" max="60" value={settings.normalMaxWorkingDays} onChange={(e) => change("normalMaxWorkingDays", Number(e.target.value))} /></label></div></div>
      <div className="border-t border-neutral-200 pt-5"><label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={settings.temporaryOverride.enabled} onChange={(e) => changeOverride("enabled", e.target.checked)} />Use a temporary busy-period range</label><p className="mt-1 text-sm text-neutral-500">This activates only between the selected dates, then normal operations resume automatically.</p><div className="mt-3 grid max-w-2xl gap-3 sm:grid-cols-4"><label className="text-sm">Earliest day<input className={input} type="number" min="1" max="60" value={settings.temporaryOverride.minWorkingDays} onChange={(e) => changeOverride("minWorkingDays", Number(e.target.value))} /></label><label className="text-sm">Latest day<input className={input} type="number" min="1" max="60" value={settings.temporaryOverride.maxWorkingDays} onChange={(e) => changeOverride("maxWorkingDays", Number(e.target.value))} /></label><label className="text-sm">Starts on<input className={input} type="date" value={settings.temporaryOverride.startsOn || ""} onChange={(e) => changeOverride("startsOn", e.target.value)} /></label><label className="text-sm">Ends on<input className={input} type="date" value={settings.temporaryOverride.endsOn || ""} onChange={(e) => changeOverride("endsOn", e.target.value)} /></label></div></div>
      <div className="border-t border-neutral-200 pt-5"><h3 className="text-sm font-medium">Non-working dates</h3><p className="mt-1 text-sm text-neutral-500">Add public holidays or any date when Colour Press will not process orders.</p><div className="mt-3 flex max-w-xl flex-col gap-2 sm:flex-row"><input aria-label="Non-working date" className={`${input} mt-0 sm:w-44`} type="date" value={holiday.date} onChange={(e) => setHoliday((row) => ({ ...row, date: e.target.value }))} /><input aria-label="Name" className={`${input} mt-0 flex-1`} placeholder="Holiday or closure name" value={holiday.name} maxLength="80" onChange={(e) => setHoliday((row) => ({ ...row, name: e.target.value }))} /><button type="button" onClick={addDay} className="rounded-sm bg-neutral-900 px-3 py-2 text-sm text-white">Add date</button></div>{settings.nonWorkingDays.length > 0 && <ul className="mt-3 max-w-xl divide-y divide-neutral-100 text-sm">{settings.nonWorkingDays.map((row) => <li key={row.date} className="flex items-center justify-between gap-3 py-2"><span>{row.date} · {row.name}</span><button type="button" className="text-neutral-500 underline" onClick={() => change("nonWorkingDays", settings.nonWorkingDays.filter((day) => day.date !== row.date))}>Remove</button></li>)}</ul>}</div>
      {preview && <div className="rounded-sm bg-neutral-100 p-4 text-sm"><p className="font-medium">If a customer orders today</p><p className="mt-1">Estimated arrival: {formatDeliveryWindow(preview)}</p><p className="mt-1 text-neutral-500">Using {preview.minWorkingDays}–{preview.maxWorkingDays} working days{preview.source === "temporary" ? " (temporary range)" : ""}.</p></div>}
      {message && <p role="status" className={`text-sm ${message.startsWith("Delivery settings saved") ? "text-green-700" : "text-red-700"}`}>{message}</p>}
      <button disabled={busy} className="inline-flex min-h-8 w-fit items-center justify-center rounded-sm bg-blue-600 px-3 py-1.5 text-sm text-white transition hover:bg-blue-500 disabled:opacity-40">{busy ? "Saving…" : "Save delivery settings"}</button>
    </form>
  </div></section>;
}

function CredentialSettings() {
  const [username, setUsername] = useState(""); const [currentPassword, setCurrentPassword] = useState(""); const [newPassword, setNewPassword] = useState(""); const [confirmation, setConfirmation] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  useEffect(() => { adminFetch("/api/admin/settings").then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message); setUsername(data.username); }).catch((error) => setMessage(error.message || "Unable to load settings.")); }, []);
  async function save(event) { event.preventDefault(); setMessage(""); if (newPassword !== confirmation) { setMessage("New passwords do not match."); return; } setBusy(true); try { const response = await adminFetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, currentPassword, newPassword }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setCurrentPassword(""); setNewPassword(""); setConfirmation(""); setDone(true); setMessage(data.message); } catch (error) { setMessage(error.message || "Unable to update credentials."); } finally { setBusy(false); } }
  return <section className="rounded-sm bg-white p-4"><div className="max-w-md"><h2 className="text-base font-medium">Admin credentials</h2><p className="mt-1 text-sm text-neutral-500">Change your username or password. You’ll need to sign in again on all devices.</p>{done ? <div className="mt-5 text-sm"><p role="status" className="text-green-700">{message}</p><a className="mt-3 inline-block text-blue-700 underline" href="/admin/login">Go to sign in</a></div> : <form onSubmit={save} className="mt-4 grid gap-4"><label className="text-sm">Username<input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} maxLength={64} /></label><label className="text-sm">Current password<input className={input} type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" required maxLength={128} /></label><label className="text-sm">New password <span className="text-neutral-500">(optional, 8–128 characters)</span><input className={input} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} /></label><label className="text-sm">Confirm new password<input className={input} type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" maxLength={128} /></label>{message && <p role="alert" className="text-sm text-red-700">{message}</p>}<button disabled={busy || !username} className="inline-flex min-h-8 w-fit items-center justify-center rounded-sm bg-blue-600 px-3 py-1.5 text-sm text-white transition hover:bg-blue-500 disabled:opacity-40">{busy ? "Saving…" : "Save changes"}</button></form>}</div></section>;
}

export default function AdminSettings() { return <div className="mt-1 grid gap-1.5"><DeliverySettings /><CredentialSettings /></div>; }
