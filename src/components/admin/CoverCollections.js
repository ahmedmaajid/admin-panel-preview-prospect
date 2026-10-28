"use client";

import { useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";

export default function CoverCollections({ collections, onChange }) {
  const [name, setName] = useState("");
  const [editing, setEditing] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(method, id) {
    setBusy(true); setError("");
    try {
      const response = await adminFetch("/api/admin/cover-collections", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, name }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save collection.");
      onChange(data.collections); setName(""); setEditing(""); setConfirm("");
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <section aria-labelledby="collections-title" className="mb-2 rounded-sm bg-white p-4 font-montreal text-sm">
    <h2 id="collections-title" className="font-medium">Cover collections</h2>
    <p className="mt-1 text-neutral-500">Create a collection, then assign covers below. Standalone covers can use No collection.</p>
    <div className="mt-4 grid gap-2 sm:grid-cols-2">{collections.map(c => <div key={c._id} className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-neutral-50 p-3"><span>{c.name}</span><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => { setEditing(c._id); setName(c.name); }} className="px-2 py-1 hover:bg-neutral-200">Edit</button><button type="button" disabled={busy} onClick={() => confirm === c._id ? save("DELETE", c._id) : setConfirm(c._id)} className="px-2 py-1 text-red-700 hover:bg-red-50">{confirm === c._id ? "Confirm delete" : "Delete"}</button>{confirm === c._id && <button type="button" onClick={() => setConfirm("")}>Cancel</button>}</div></div>)}</div>
    <form onSubmit={e => { e.preventDefault(); save(editing ? "PATCH" : "POST", editing); }} className="mt-3 flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1">{editing ? "Collection name" : "New collection"}<input required maxLength={100} value={name} onChange={e => setName(e.target.value)} className="mt-1 block w-full rounded-sm bg-neutral-100 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/30" /></label><button disabled={busy} className="min-h-9 rounded-sm bg-blue-600 px-3 py-2 text-white enabled:hover:bg-blue-500 disabled:opacity-50">{editing ? "Save collection" : "Add collection"}</button>{editing && <button type="button" onClick={() => { setEditing(""); setName(""); }} className="px-3 py-2">Cancel</button>}</form>
    {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
  </section>;
}
