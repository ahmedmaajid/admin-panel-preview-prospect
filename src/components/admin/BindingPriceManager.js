"use client";

import { useEffect, useState } from "react";
import { Plus, Save } from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";

const input = "min-h-9 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const defaults = { bindings: [], spiralColours: [] };

export default function BindingPriceManager() {
  const [settings, setSettings] = useState(defaults);
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [newBindingName, setNewBindingName] = useState("");
  const [newBindingPrice, setNewBindingPrice] = useState("0");
  const [newColourName, setNewColourName] = useState("");
  const [newColourHex, setNewColourHex] = useState("#B76E79");

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/settings/binding-pricing").then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load price management.");
      if (active) { setSettings(data.settings); setSaved(JSON.stringify(data.settings)); }
    }).catch((cause) => { if (active) setError(cause.message || "Unable to load price management."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function update(group, index, key, value) {
    setSettings((current) => ({ ...current, [group]: current[group].map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row) }));
    setMessage("");
  }
  function addBinding() {
    const label = newBindingName.trim();
    if (!label) { setError("Enter a name for the new binding."); return; }
    const base = slugify(label);
    if (!base) { setError("Use a name with letters or numbers."); return; }
    const existing = new Set(settings.bindings.map((row) => row.value));
    let value = base; let suffix = 2;
    while (existing.has(value)) value = `${base}-${suffix++}`;
    const surcharge = Number(newBindingPrice);
    if (!Number.isSafeInteger(surcharge) || surcharge < 0 || surcharge > 1000000) { setError("Enter a whole LKR amount from 0 to 1,000,000."); return; }
    setSettings((current) => ({ ...current, bindings: [...current.bindings, { value, label, surcharge, active: true }] }));
    setNewBindingName(""); setNewBindingPrice("0");
    setError(""); setMessage("");
  }
  function addColour() {
    const label = newColourName.trim();
    if (!label) { setError("Enter a name for the new Spiral colour."); return; }
    const base = slugify(label);
    if (!base) { setError("Use a name with letters or numbers."); return; }
    const existing = new Set(settings.spiralColours.map((row) => row.value));
    let value = base; let suffix = 2;
    while (existing.has(value)) value = `${base}-${suffix++}`;
    setSettings((current) => ({ ...current, spiralColours: [...current.spiralColours, { value, label, hex: newColourHex, active: true }] }));
    setNewColourName("");
    setError(""); setMessage("");
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const payload = { bindings: settings.bindings.map((row) => ({ ...row, surcharge: Number(row.surcharge) })), spiralColours: settings.spiralColours };
      const response = await adminFetch("/api/admin/settings/binding-pricing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save price management.");
      setSettings(data.settings); setSaved(JSON.stringify(data.settings)); setMessage(data.message);
    } catch (cause) { setError(cause.message || "Could not save price management."); }
    finally { setBusy(false); }
  }

  return <form onSubmit={save} className="mt-1 grid gap-1">
    <section className="rounded-sm bg-white p-4"><h2 className="text-base font-medium">Binding prices</h2><p className="mt-1 max-w-3xl text-sm text-neutral-500">These additional prices apply across every product that offers the binding. Each product keeps its own base price. You can choose which active bindings to offer when editing a product. Turning a binding off hides it from all products and prevents checkout of an older bag selection.</p>
      <div className="mt-4 grid gap-2">{settings.bindings.map((row, index) => <div key={row.value} className="grid gap-3 rounded-sm bg-neutral-50 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_150px_auto] sm:items-end">
        <label className="grid gap-1 text-sm"><span>Binding name</span><input className={input} maxLength={60} required value={row.label} onChange={(event) => update("bindings", index, "label", event.target.value)} /></label>
        <label className="grid gap-1 text-sm"><span>Stable option key</span><input className={`${input} text-neutral-500`} value={row.value} disabled title="This key stays fixed so existing product options and orders remain linked." /></label>
        <label className="grid gap-1 text-sm"><span>Additional price (LKR)</span><input className={input} type="number" min="0" max="1000000" step="1" required value={row.surcharge} onChange={(event) => update("bindings", index, "surcharge", event.target.value)} /></label>
        <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-blue-600" checked={row.active} onChange={(event) => update("bindings", index, "active", event.target.checked)} />Available</label>
      </div>)}</div>
      <div className="mt-3 grid gap-2 rounded-sm border border-neutral-200 p-3 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-end"><label className="grid gap-1 text-sm"><span>New binding name</span><input className={input} value={newBindingName} maxLength={60} placeholder="e.g. Linen bound" onChange={(event) => setNewBindingName(event.target.value)} /></label><label className="grid gap-1 text-sm"><span>Additional price (LKR)</span><input className={input} type="number" min="0" max="1000000" step="1" value={newBindingPrice} onChange={(event) => setNewBindingPrice(event.target.value)} /></label><button type="button" onClick={addBinding} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-sm bg-neutral-100 px-3 text-sm hover:bg-neutral-200"><Plus size={15} />Add binding</button></div>
    </section>
    <section className="rounded-sm bg-white p-4"><h2 className="text-base font-medium">Spiral colours</h2><p className="mt-1 max-w-3xl text-sm text-neutral-500">Manage the colours customers can choose when a product offers Spiral binding. The swatch is used in the product preview.</p>
      <div className="mt-4 grid gap-2">{settings.spiralColours.map((row, index) => <div key={row.value} className="grid gap-3 rounded-sm bg-neutral-50 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_100px_auto] sm:items-end">
        <label className="grid gap-1 text-sm"><span>Colour name</span><input className={input} maxLength={60} required value={row.label} onChange={(event) => update("spiralColours", index, "label", event.target.value)} /></label>
        <label className="grid gap-1 text-sm"><span>Stable option key</span><input className={`${input} text-neutral-500`} value={row.value} disabled /></label>
        <label className="grid gap-1 text-sm"><span>Swatch</span><input className={`${input} p-1`} type="color" value={row.hex} onChange={(event) => update("spiralColours", index, "hex", event.target.value.toUpperCase())} /></label>
        <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-blue-600" checked={row.active} onChange={(event) => update("spiralColours", index, "active", event.target.checked)} />Available</label>
      </div>)}</div>
      <div className="mt-3 grid gap-2 rounded-sm border border-neutral-200 p-3 sm:grid-cols-[minmax(0,1fr)_100px_auto] sm:items-end"><label className="grid gap-1 text-sm"><span>New colour name</span><input className={input} value={newColourName} maxLength={60} placeholder="e.g. Rose gold" onChange={(event) => setNewColourName(event.target.value)} /></label><label className="grid gap-1 text-sm"><span>Swatch</span><input className={`${input} p-1`} type="color" value={newColourHex} onChange={(event) => setNewColourHex(event.target.value.toUpperCase())} /></label><button type="button" onClick={addColour} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-sm bg-neutral-100 px-3 text-sm hover:bg-neutral-200"><Plus size={15} />Add colour</button></div>
    </section>
    <section className="flex flex-wrap items-center gap-3 rounded-sm bg-white p-3"><button type="submit" disabled={loading || busy || saved === JSON.stringify(settings)} className="inline-flex min-h-9 items-center gap-2 rounded-sm bg-blue-600 px-3 text-sm text-white hover:bg-blue-500 disabled:opacity-40"><Save size={15} />{busy ? "Saving…" : "Save price management"}</button><span className="text-sm text-neutral-500">Prices use whole LKR amounts. Set an additional price to 0 when the binding has no surcharge.</span>{error && <p role="alert" className="w-full text-sm text-red-700">{error}</p>}{message && <p role="status" className="w-full text-sm text-green-700">{message}</p>}</section>
  </form>;
}
