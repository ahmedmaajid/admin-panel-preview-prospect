"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";

export default function AdminSettings() {
  const [username, setUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { adminFetch("/api/admin/settings").then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message); setUsername(data.username); }).catch((error) => setMessage(error.message || "Unable to load settings.")); }, []);
  async function save(event) {
    event.preventDefault(); setMessage("");
    if (newPassword !== confirmation) { setMessage("New passwords do not match."); return; }
    setBusy(true);
    try {
      const response = await adminFetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, currentPassword, newPassword }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setCurrentPassword(""); setNewPassword(""); setConfirmation(""); setDone(true); setMessage(data.message);
    } catch (error) { setMessage(error.message || "Unable to update credentials."); } finally { setBusy(false); }
  }
  const input = "mt-1 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50";
  return <section className="mt-1 rounded-sm bg-white p-4"><div className="max-w-md"><h2 className="text-base font-medium">Admin credentials</h2><p className="mt-1 text-sm text-neutral-500">Change your username or password. You’ll need to sign in again on all devices.</p>{done ? <div className="mt-5 text-sm"><p role="status" className="text-green-700">{message}</p><a className="mt-3 inline-block text-blue-700 underline" href="/admin/login">Go to sign in</a></div> : <form onSubmit={save} className="mt-4 grid gap-4"><label className="text-sm">Username<input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required minLength={3} maxLength={64} /></label><label className="text-sm">Current password<input className={input} type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" required maxLength={128} /></label><label className="text-sm">New password <span className="text-neutral-500">(optional, 8–128 characters)</span><input className={input} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} /></label><label className="text-sm">Confirm new password<input className={input} type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" maxLength={128} /></label>{message && <p role="alert" className="text-sm text-red-700">{message}</p>}<button disabled={busy || !username} className="inline-flex min-h-8 w-fit items-center justify-center rounded-sm bg-blue-600 px-3 py-1.5 text-sm text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-40">{busy ? "Saving…" : "Save changes"}</button></form>}</div></section>;
}
