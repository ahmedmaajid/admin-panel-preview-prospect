"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Save } from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";

const input = "min-h-8 w-full rounded-sm border border-neutral-200 bg-white px-2.5 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const empty = { bindings: [], spiralColours: [], bandColours: [], ribbonColours: [], solidCoverColours: [], printedLetteringColours: [] };

function ColourRow({ row, onChange, familyOptions, showFamily = false }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_82px_auto] items-center gap-2 rounded-sm bg-white p-2 sm:grid-cols-[minmax(0,1fr)_110px_auto_auto]">
    <label className="min-w-0"><span className="sr-only">Colour name</span><input className={input} maxLength={60} required value={row.label} onChange={(event) => onChange("label", event.target.value)} /></label>
    {showFamily && <label className="min-w-0"><span className="sr-only">Colour family</span><select className={input} value={row.group} onChange={(event) => onChange("group", event.target.value)}>{familyOptions.map((family) => <option key={family} value={family}>{family}</option>)}</select></label>}
    <label className="flex h-8 items-center gap-1.5 rounded-sm border border-neutral-200 px-1.5"><span className="sr-only">Swatch for {row.label}</span><input type="color" className="size-6 cursor-pointer border-0 p-0" value={row.hex} onChange={(event) => onChange("hex", event.target.value.toUpperCase())} /><span className="hidden text-[10px] text-neutral-500 sm:inline">{row.hex}</span></label>
    <label className="flex items-center gap-1.5 whitespace-nowrap text-xs text-neutral-600"><input type="checkbox" className="size-4 accent-blue-600" checked={row.active} onChange={(event) => onChange("active", event.target.checked)} />Available</label>
  </div>;
}

function AddColour({ title = "Add colour", groups = [], onAdd }) {
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#B76E79");
  const [group, setGroup] = useState(groups[0] || "");
  const [newGroup, setNewGroup] = useState("");
  const selectedGroup = groups.includes(group) ? group : groups[0] || "";
  return <div className="grid gap-2 rounded-sm border border-dashed border-neutral-300 bg-white/70 p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_90px_auto] sm:items-end">
    <label className="grid gap-1 text-xs text-neutral-600"><span>Colour name</span><input className={input} maxLength={60} value={name} placeholder="e.g. Rosewood" onChange={(event) => setName(event.target.value)} /></label>
    {groups.length > 0 && <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-xs text-neutral-600"><span>Family</span><select className={input} value={selectedGroup} onChange={(event) => setGroup(event.target.value)}>{groups.map((item) => <option key={item}>{item}</option>)}</select></label><label className="grid gap-1 text-xs text-neutral-600"><span>Or add a family</span><input className={input} maxLength={60} value={newGroup} placeholder="Optional" onChange={(event) => setNewGroup(event.target.value)} /></label></div>}
    <label className="grid gap-1 text-xs text-neutral-600"><span>Swatch</span><span className="flex h-8 items-center gap-1 rounded-sm border border-neutral-200 bg-white px-1"><input aria-label="New colour swatch" type="color" className="size-6 cursor-pointer border-0 p-0" value={hex} onChange={(event) => setHex(event.target.value.toUpperCase())} /><span className="text-[10px]">{hex}</span></span></label>
    <button type="button" onClick={() => { onAdd(name, hex, newGroup.trim() || group); if (name.trim()) { setName(""); setNewGroup(""); } }} className="inline-flex min-h-8 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-sm bg-neutral-900 px-3 text-xs text-white hover:bg-neutral-700 sm:w-auto"><Plus size={14} className="shrink-0" />{title}</button>
  </div>;
}

function ColourSection({ title, description, group, rows, update, add, families = [], family = "", solid = false }) {
  return <section className="rounded-md border border-neutral-200 bg-white p-3 shadow-sm sm:p-4">
    <div className="mb-3 flex items-start gap-3"><span className="mt-0.5 size-5 shrink-0 rounded-sm border border-black/10" style={{ backgroundColor: rows.find((row) => row.active)?.hex || "#e5e5e5" }} aria-hidden="true" /><div><h2 className="text-base font-medium leading-tight">{title}</h2><p className="mt-1 text-xs leading-relaxed text-neutral-500">{description}</p></div></div>
    {solid ? <div className="grid gap-2">{families.map((name, index) => {
      const familyRows = rows.map((row, rowIndex) => ({ row, rowIndex })).filter(({ row }) => row.group === name);
      return <details key={name} open={index === 0} className="rounded-sm border border-neutral-100 bg-neutral-50 p-2">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium [&::-webkit-details-marker]:hidden"><span>{name}</span><span className="text-xs font-normal text-neutral-500">{familyRows.length} colours</span></summary>
        <div className="mt-2 grid gap-1">{familyRows.map(({ row, rowIndex }) => <ColourRow key={row.value} row={row} familyOptions={families} showFamily onChange={(key, value) => update(group, rowIndex, key, value)} />)}</div>
      </details>;
    })}</div> : <div className="grid gap-1">{rows.map((row, index) => <ColourRow key={row.value} row={row} onChange={(key, value) => update(group, index, key, value)} />)}</div>}
    <div className="mt-2"><AddColour groups={solid ? families : []} onAdd={(name, hex, newFamily) => add(group, name, hex, newFamily)} /></div>
  </section>;
}

export default function CoverColourManager() {
  const [settings, setSettings] = useState(empty);
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let mounted = true;
    adminFetch("/api/admin/settings/binding-pricing").then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load colour settings.");
      if (mounted) { setSettings(data.settings); setSaved(data.isSaved ? JSON.stringify(data.settings) : null); }
    }).catch((cause) => { if (mounted) setError(cause.message || "Unable to load colour settings."); }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);
  const families = useMemo(() => [...new Set(settings.solidCoverColours.map((row) => row.group))], [settings.solidCoverColours]);
  function update(group, index, key, value) {
    setSettings((current) => ({ ...current, [group]: current[group].map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row) }));
    setError(""); setMessage("");
  }
  function add(group, label, hex, family = "") {
    const name = label.trim();
    if (!name) { setError("Enter a colour name first."); return; }
    if (group === "solidCoverColours" && !family.trim()) { setError("Choose or enter a colour family."); return; }
    const base = slugify(group === "solidCoverColours" ? `${family}-${name}` : name);
    if (!base) { setError("Use a name with letters or numbers."); return; }
    const existing = new Set(settings[group].map((row) => row.value));
    let value = base; let suffix = 2;
    while (existing.has(value)) value = `${base}-${suffix++}`;
    const row = { value, label: name, hex, active: true, ...(group === "solidCoverColours" ? { group: family.trim() } : {}) };
    setSettings((current) => ({ ...current, [group]: [...current[group], row] }));
    setError(""); setMessage("");
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await adminFetch("/api/admin/settings/binding-pricing", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save colour settings.");
      setSettings(data.settings); setSaved(JSON.stringify(data.settings)); setMessage(data.message);
    } catch (cause) { setError(cause.message || "Could not save colour settings."); }
    finally { setBusy(false); }
  }
  const dirty = saved !== JSON.stringify(settings);
  return <form onSubmit={save} className="mt-1 grid gap-4">
    <div className="rounded-md border border-blue-100 bg-blue-50/60 p-3 text-sm text-blue-950"><p className="font-medium">Shared colour options</p><p className="mt-1 text-xs leading-relaxed text-blue-900/80">These colours are offered across the products that use each option. Changes affect new selections. Turning a colour off hides it from customers while saved orders keep their original colour.</p></div>
    <ColourSection title="Solid cover colours" description="Shown when a customer chooses a plain solid cover. Organised by colour family." group="solidCoverColours" rows={settings.solidCoverColours} update={update} add={add} families={families} solid />
    <ColourSection title="Spiral wire colours" description="Shown when a customer chooses Spiral binding." group="spiralColours" rows={settings.spiralColours} update={update} add={add} />
    <ColourSection title="Book band colours" description="Shown when a customer adds a book band." group="bandColours" rows={settings.bandColours} update={update} add={add} />
    <ColourSection title="Book ribbon colours" description="Shown when a customer adds a book ribbon." group="ribbonColours" rows={settings.ribbonColours} update={update} add={add} />
    <ColourSection title="Printed lettering colours" description="Non-metallic print colours in personalisation. Metallic foil choices keep their current settings." group="printedLetteringColours" rows={settings.printedLetteringColours} update={update} add={add} />
    <div className="sticky bottom-2 z-10 flex flex-wrap items-center gap-3 rounded-md border border-neutral-200 bg-white/95 p-3 shadow-lg backdrop-blur">
      <button type="submit" disabled={loading || busy || !dirty} className="inline-flex min-h-9 items-center gap-2 rounded-sm bg-blue-600 px-3 text-sm text-white hover:bg-blue-500 disabled:opacity-40"><Save size={15} />{busy ? "Saving…" : saved ? "Save colour settings" : "Save colour settings to database"}</button>
      <span className="text-xs text-neutral-500">Colours are saved to shared product settings.</span>
      {error && <p role="alert" className="w-full text-sm text-red-700">{error}</p>}{message && <p role="status" className="w-full text-sm text-green-700">{message}</p>}
    </div>
  </form>;
}
