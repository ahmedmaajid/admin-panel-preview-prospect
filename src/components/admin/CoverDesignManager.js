"use client";

import CoverCollections from "./CoverCollections";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FileText, ImagePlus, Plus, Trash2, X } from "lucide-react";
import AlertPopup from "@/components/ui/AlertPopup";
import { adminFetch } from "@/lib/admin-fetch";
import { hasCentreLetter, isTriumphCardDesign } from "@/lib/triumph-card";
import { cloudinaryImageDelivery, isCloudinaryImage } from "@/lib/cloudinary-image";

const endpoint = "/api/admin/cover-designs";
const empty = () => ({ collection: "", name: "", code: "", description: "", image: { url: "", publicId: "" }, sourceFile: { url: "", publicId: "" }, centreLetterEnabled: false, centreLetterPreview: { url: "", publicId: "" }, priceAdd: 0, order: 0, allowsColour: false, colours: [], isActive: true });
const input = "mt-1 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50";
const button = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm px-3 py-1.5 text-sm transition hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-40";
const primary = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm bg-blue-600 px-3 py-1.5 text-sm text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-40";

async function request(url, options = {}) {
  const response = await adminFetch(url, { cache: "no-store", ...options });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Could not complete the request. Please try again.");
  return data;
}

async function fetchCoverManagerData() {
  const [collectionData, coverData] = await Promise.all([
    request("/api/admin/cover-collections"),
    request(endpoint),
  ]);
  return {
    collections: collectionData.collections || [],
    covers: Array.isArray(coverData.coverDesigns) ? coverData.coverDesigns : [],
  };
}

function pdfPreview(url) {
  return url.includes("/image/upload/") ? url.replace("/image/upload/", "/image/upload/f_webp,pg_1,q_auto,w_1200/") : "";
}

async function uploadCover(file) {
  const kind = file.type === "application/pdf" ? "pdf" : "image";
  const signed = await request("/api/admin/uploads/cover-design", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }) });
  if (!signed.upload?.url || !signed.upload?.apiKey || !signed.upload?.signature) throw new Error("The cover upload could not be prepared.");
  const body = new FormData();
  body.set("file", file);
  body.set("api_key", signed.upload.apiKey);
  body.set("timestamp", signed.upload.timestamp);
  body.set("folder", signed.upload.folder);
  body.set("allowed_formats", signed.upload.allowedFormats);
  body.set("signature", signed.upload.signature);
  const response = await fetch(signed.upload.url, { method: "POST", body });
  const uploaded = await response.json().catch(() => ({}));
  if (!response.ok || typeof uploaded.secure_url !== "string" || typeof uploaded.public_id !== "string") throw new Error("Cloudinary could not upload this cover. Please check the file and retry.");
  return { kind, url: uploaded.secure_url, publicId: uploaded.public_id };
}

function CoverCopyEditor({ cover, onSave }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(cover.name);
  const [description, setDescription] = useState(cover.description || "");
  const [centreLetterEnabled, setCentreLetterEnabled] = useState(hasCentreLetter(cover));
  const [blankFile, setBlankFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  if (!editing) return <button type="button" className={`${button} mt-2 border border-neutral-200 bg-white text-[12px]`} onClick={() => { setName(cover.name); setDescription(cover.description || ""); setCentreLetterEnabled(hasCentreLetter(cover)); setBlankFile(null); setError(""); setEditing(true); }}>Edit details</button>;
  return <form className="mt-3 space-y-2 border-t border-neutral-200 pt-3" onSubmit={async event => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      if (centreLetterEnabled && !blankFile && !cover.centreLetterPreview?.url && !isTriumphCardDesign({ ...cover, name })) throw new Error("Choose blank artwork for the centre-letter preview.");
      const uploaded = blankFile ? await uploadCover(blankFile) : null;
      const centreLetterPreview = uploaded ? { url: uploaded.url, publicId: uploaded.publicId } : cover.centreLetterPreview || { url: "", publicId: "" };
      const data = await request(`${endpoint}/${cover._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description, centreLetterEnabled, centreLetterPreview }) });
      onSave(data.coverDesign); setEditing(false);
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  }}>
    <label className="block">Name<input aria-label={`Name for ${cover.name}`} required maxLength={100} value={name} onChange={event => setName(event.target.value)} className={input} /></label>
    <label className="block">Description<textarea aria-label={`Description for ${cover.name}`} maxLength={300} rows={5} value={description} onChange={event => setDescription(event.target.value)} className={input} /></label>
    <label className="flex items-start gap-2"><input type="checkbox" checked={centreLetterEnabled} onChange={event => setCentreLetterEnabled(event.target.checked)} className="mt-1 accent-blue-600" /><span>Single centre letter<span className="block text-neutral-500">Customers choose one letter, shown in South Korea Serif at the centre.</span></span></label>
    {centreLetterEnabled && <div><label className="block">Blank cover artwork <span className="text-neutral-500">{cover.centreLetterPreview?.url || isTriumphCardDesign(cover) ? "(replace if needed)" : "(required)"}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { const selected = event.target.files?.[0]; setBlankFile(selected && ["image/jpeg", "image/png", "image/webp"].includes(selected.type) && selected.size <= 5 * 1024 * 1024 ? selected : null); if (selected && selected.size > 5 * 1024 * 1024) setError("Choose an image up to 5 MB."); }} className={`${input} cursor-pointer`} /></label><p className="mt-1 text-neutral-500">{blankFile ? `Selected: ${blankFile.name}` : cover.centreLetterPreview?.url ? "Blank artwork is saved." : isTriumphCardDesign(cover) ? "The Triumph Card uses its supplied blank artwork." : "Upload a version without a printed sample letter."}</p></div>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex gap-1"><button disabled={saving} className={primary}>{saving ? "Saving…" : "Save details"}</button><button type="button" disabled={saving} className={button} onClick={() => setEditing(false)}>Cancel</button></div>
  </form>;
}

export default function CoverDesignManager() {
  const [covers, setCovers] = useState([]);
  const [collections, setCollections] = useState([]);
  const [draft, setDraft] = useState(empty);
  const [file, setFile] = useState(null);
  const [blankFile, setBlankFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [sort, setSort] = useState("order");
  const [visibleCount, setVisibleCount] = useState(12);
  const formRef = useRef(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [removing, setRemoving] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    let current = true;
    fetchCoverManagerData().then(({ collections: nextCollections, covers: nextCovers }) => {
      if (current) {
        setCollections(nextCollections);
        setCovers(nextCovers);
        setLastUpdated(new Date());
      }
    }).catch(err => { if (current) setError(err.message); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  async function refreshCoverManager() {
    setRefreshing(true);
    setError("");
    try {
      const { collections: nextCollections, covers: nextCovers } = await fetchCoverManagerData();
      setCollections(nextCollections);
      setCovers(nextCovers);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  function change(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError(""); setNotice("");
  }

  function selectFile(event) {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (!selected) return;
    const image = ["image/jpeg", "image/png", "image/webp"].includes(selected.type);
    const pdf = selected.type === "application/pdf";
    const limit = pdf ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
    if ((!image && !pdf) || selected.size <= 0 || selected.size > limit) return setError("Choose a PDF up to 10 MB, or a JPEG, PNG or WebP image up to 5 MB.");
    if (localPreview) URL.revokeObjectURL(localPreview);
    setFile(selected);
    setLocalPreview(image ? URL.createObjectURL(selected) : "");
    setError(""); setNotice("");
  }

  function clearForm() {
    if (localPreview) URL.revokeObjectURL(localPreview);
    setDraft(empty()); setFile(null); setBlankFile(null); setLocalPreview(""); setRemoving(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function save(event) {
    event.preventDefault();
    if (!file) return setError("Choose the cover PDF or preview image.");
    if (!draft.name.trim()) return setError("Enter the cover name.");
    if (draft.centreLetterEnabled && !blankFile && !isTriumphCardDesign(draft)) return setError("Choose blank artwork for the centre-letter preview.");
    setBusy(true); setError(""); setNotice("");
    try {
      const uploaded = await uploadCover(file);
      const uploadedBlank = blankFile ? await uploadCover(blankFile) : null;
      const image = uploaded.kind === "pdf" ? { url: pdfPreview(uploaded.url), publicId: uploaded.publicId } : { url: uploaded.url, publicId: uploaded.publicId };
      const sourceFile = uploaded.kind === "pdf" ? { url: uploaded.url, publicId: uploaded.publicId, format: "pdf" } : { url: "", publicId: "", format: "" };
      const payload = { ...draft, name: draft.name.trim(), code: draft.code.trim().toUpperCase(), description: draft.description.trim(), image, sourceFile, centreLetterPreview: uploadedBlank ? { url: uploadedBlank.url, publicId: uploadedBlank.publicId } : draft.centreLetterPreview, priceAdd: Number(draft.priceAdd), order: Number(draft.order) };
      const data = await request(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!data.coverDesign?._id) throw new Error("The saved cover design was not returned. Reload and try again.");
      setCovers(data.coverDesigns || [...covers, data.coverDesign]);
      clearForm();
      setNotice("Cover design added.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function remove(cover) {
    setBusy(true); setError("");
    try {
      await request(`${endpoint}/${encodeURIComponent(cover._id)}`, { method: "DELETE" });
      setCovers((current) => current.filter((item) => item._id !== cover._id));
      setRemoving(null); setNotice("Cover design removed.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const visible = covers.filter(cover => {
    const collectionMatches = !collectionFilter || (collectionFilter === "none" ? !cover.collection : cover.collection === collectionFilter);
    const statusMatches = statusFilter === "all" || (statusFilter === "active" ? cover.isActive !== false : cover.isActive === false);
    return collectionMatches && statusMatches && `${cover.name} ${cover.code || ""}`.toLowerCase().includes(search.trim().toLowerCase());
  }).sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "name-desc" ? b.name.localeCompare(a.name) : sort === "newest" ? new Date(b.createdAt || 0) - new Date(a.createdAt || 0) : (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
  const alertMessage = error || notice;

  return <><div className="mt-1 grid items-start gap-2 font-montreal text-sm">
    <section className="min-w-0 rounded-sm bg-white p-4" aria-labelledby="cover-list-title">
      <div className="flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:justify-between"><div className="min-w-0"><h2 id="cover-list-title" className="font-medium">Cover designs</h2><p className="mt-1 text-neutral-500">Reusable covers that can be assigned to products.{lastUpdated && <span className="block text-xs">Last updated {lastUpdated.toLocaleTimeString("en-LK")}</span>}</p></div><div className="flex shrink-0 gap-1"><button type="button" disabled={refreshing} className={button} onClick={refreshCoverManager}>{refreshing ? "Refreshing…" : "Refresh"}</button><button type="button" className={button} onClick={() => { formRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" }); formRef.current?.querySelector("input")?.focus({ preventScroll: true }); }}><Plus size={14} />Add new</button></div></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1.5fr)_1fr_1fr_1fr]">
        <label>Search<input placeholder="Name or code" value={search} onChange={event => { setSearch(event.target.value); setVisibleCount(12); }} className={input} /></label>
        <label>Collection<select value={collectionFilter} onChange={event => { setCollectionFilter(event.target.value); setVisibleCount(12); }} className={input}><option value="">All collections</option>{collections.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}<option value="none">No collection</option></select></label>
        <label>Status<select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setVisibleCount(12); }} className={input}><option value="active">Active covers</option><option value="hidden">Hidden covers</option><option value="all">All covers</option></select></label>
        <label>Sort by<select value={sort} onChange={event => { setSort(event.target.value); setVisibleCount(12); }} className={input}><option value="order">Display order</option><option value="name">Name: A–Z</option><option value="name-desc">Name: Z–A</option><option value="newest">Newest first</option></select></label>
      </div>
      {loading ? <p className="py-8 text-neutral-500" role="status">Loading cover designs…</p> : <><p className="my-3 text-neutral-500">Showing {Math.min(visibleCount, visible.length)} of {visible.length} cover design{visible.length === 1 ? "" : "s"}</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{visible.slice(0, visibleCount).map((cover) => {
        const imageUrl = cover.image?.url || cover.thumbnail;
        const thumbnail = cloudinaryImageDelivery(imageUrl, 320);
        return <article key={cover._id} className="min-w-0 rounded-sm bg-neutral-50 p-2"><div className="relative aspect-[4/5] overflow-hidden bg-white">{imageUrl ? <Image src={thumbnail} alt={cover.name} fill unoptimized={isCloudinaryImage(imageUrl)} sizes="(min-width: 1280px) 200px, (min-width: 1024px) 25vw, 50vw" className="object-contain" /> : <div className="grid h-full place-items-center text-neutral-300"><ImagePlus size={28} /></div>}</div><div className="p-1 pt-2"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate font-medium">{cover.name}</h3>{cover.code && <p className="mt-0.5 text-neutral-500">{cover.code}</p>}</div><button type="button" aria-label={`Delete ${cover.name}`} className={`${button} min-h-7 px-2 text-red-700`} disabled={busy} onClick={() => setRemoving(cover._id)}><Trash2 size={14} /></button></div><div className="mt-2 flex flex-wrap gap-x-2 text-neutral-500"><span>{cover.isActive === false ? "Hidden" : "Active"}</span>{hasCentreLetter(cover) && <span>Centre letter</span>}{Number(cover.priceAdd) > 0 && <span>+ Rs {Number(cover.priceAdd).toLocaleString("en-LK")}</span>}{cover.sourceFile?.url && <span>Print PDF</span>}</div><CoverCopyEditor cover={cover} onSave={updated => setCovers(rows => rows.map(row => row._id === updated._id ? updated : row))} /><label className="mt-2 block text-[12px] text-neutral-500">Display order<select aria-label={`Display order for ${cover.name}`} disabled={busy} value={cover.order} onChange={async e => { const order = Number(e.target.value); setBusy(true); setError(""); try { const data = await request(`${endpoint}/${cover._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order }) }); setCovers(data.coverDesigns); setNotice("Cover positions swapped."); } catch(err) { setError(err.message); } finally { setBusy(false); } }} className={`${input} text-[12px]`}>{covers.filter(c => (c.isActive !== false) === (cover.isActive !== false)).map(c => <option key={c._id} value={c.order}>{c.order}{c._id !== cover._id ? ` — ${c.name}` : ""}</option>)}</select></label><label className="mt-2 block text-[12px] text-neutral-500">Collection<select aria-label={`Collection for ${cover.name}`} disabled={busy} value={cover.collection || ""} onChange={async e => { const collection = e.target.value; setBusy(true); setError(""); try { const data = await request(`${endpoint}/${cover._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ collection }) }); setCovers(rows => rows.map(row => row._id === cover._id ? data.coverDesign : row)); } catch(err) { setError(err.message); } finally { setBusy(false); } }} className={`${input} text-[12px]`}><option value="">No collection</option>{collections.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>{removing === cover._id && <div className="mt-2 bg-white p-2"><p>Delete this cover?</p><div className="mt-2 flex gap-1"><button type="button" className={`${button} bg-red-50 text-red-700`} disabled={busy} onClick={() => remove(cover)}>Delete</button><button type="button" className={button} disabled={busy} onClick={() => setRemoving(null)}>Cancel</button></div></div>}</div></article>;
      })}</div>{visible.length > visibleCount && <div className="mt-5 flex justify-center"><button type="button" className={`${button} bg-neutral-100 px-6`} onClick={() => setVisibleCount(count => count + 12)}>Load more ({Math.min(12, visible.length - visibleCount)})</button></div>}{!visible.length && <p className="py-8 text-neutral-500">No cover designs found.</p>}</>}
    </section>

    <CoverCollections collections={collections} onChange={setCollections} />
    <section ref={formRef} className="min-w-0 scroll-mt-20 rounded-sm bg-white p-4" aria-labelledby="cover-form-title"><h2 id="cover-form-title" className="font-medium">Add cover design</h2><p className="mt-1 text-neutral-500">Upload the print PDF or a finished cover preview.</p><form onSubmit={save} className="mt-4 max-w-[900px]"><fieldset disabled={busy} className="space-y-4">
      <label className="block">Name <span className="text-neutral-500">(required)</span><input required maxLength={100} value={draft.name} onChange={(event) => change("name", event.target.value)} className={input} placeholder="Sky Canvas" /></label>
      <label className="block">Collection <span className="text-neutral-500">(optional)</span><select value={draft.collection} onChange={e => change("collection", e.target.value)} className={input}><option value="">No collection</option>{collections.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
      <label className="block">Design code <span className="text-neutral-500">(optional)</span><input maxLength={30} pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*" value={draft.code} onChange={(event) => change("code", event.target.value.toUpperCase())} className={input} placeholder="ABS01" /><span className="mt-1 block text-neutral-500">Use the code printed in the source filename when one is available.</span></label>
      <label className="block">Description<textarea rows={2} maxLength={300} value={draft.description} onChange={(event) => change("description", event.target.value)} className={`${input} resize-y`} placeholder="Soft abstract blue cover" /></label>
      <div><span>Cover file <span className="text-neutral-500">(required)</span></span><div className="mt-1 grid min-h-44 place-items-center overflow-hidden rounded-sm bg-neutral-100">{localPreview ? <div className="relative h-52 w-full"><Image src={localPreview} alt="Selected cover preview" fill unoptimized className="object-contain p-3" /></div> : file ? <div className="grid justify-items-center gap-2 p-5 text-center"><FileText size={30} strokeWidth={1.25} /><span className="break-all">{file.name}</span><span className="text-neutral-500">The first PDF page becomes the preview.</span></div> : <div className="grid justify-items-center gap-2 p-5 text-neutral-400"><ImagePlus size={30} strokeWidth={1.25} /><span>No cover selected</span></div>}</div><div className="mt-1 flex gap-1"><label className={`${button} cursor-pointer bg-neutral-100`}>{file ? "Change file" : "Choose file"}<input ref={fileRef} required={!file} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={selectFile} /></label>{file && <button type="button" className={`${button} text-red-700`} onClick={() => { if (localPreview) URL.revokeObjectURL(localPreview); setFile(null); setLocalPreview(""); }}><X size={14} />Remove</button>}</div><span className="mt-1 block text-neutral-500">PDF up to 10 MB, or JPEG, PNG or WebP up to 5 MB.</span></div>
      <div className="grid gap-3 sm:grid-cols-2"><label className="block">Additional price, Rs<input required type="number" min={0} step={1} value={draft.priceAdd} onChange={(event) => change("priceAdd", event.target.value)} className={input} /></label><label className="block">Display order<select value={draft.order} onChange={event => change("order", event.target.value)} className={input}><option value={0}>Last position ({covers.length + 1})</option>{covers.map((c, index) => <option key={c._id} value={index + 1}>{index + 1} — before {c.name}</option>)}</select></label></div>
      <label className="flex items-start gap-2"><input type="checkbox" checked={draft.isActive} onChange={(event) => change("isActive", event.target.checked)} className="mt-1 accent-blue-600" /><span>Active<span className="block text-neutral-500">Available when creating a product.</span></span></label>
      <label className="flex items-start gap-2"><input type="checkbox" checked={draft.centreLetterEnabled} onChange={event => change("centreLetterEnabled", event.target.checked)} className="mt-1 accent-blue-600" /><span>Single centre letter<span className="block text-neutral-500">Customers choose one letter in South Korea Serif.</span></span></label>
      {draft.centreLetterEnabled && <label className="block">Blank cover artwork <span className="text-neutral-500">(required unless this is the Triumph Card)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { const selected = event.target.files?.[0]; setBlankFile(selected && ["image/jpeg", "image/png", "image/webp"].includes(selected.type) && selected.size <= 5 * 1024 * 1024 ? selected : null); if (selected && selected.size > 5 * 1024 * 1024) setError("Choose an image up to 5 MB."); }} className={`${input} cursor-pointer`} /><span className="mt-1 block text-neutral-500">Upload artwork without a sample letter so the preview can show the customer’s choice.</span></label>}
      <div className="flex flex-wrap gap-1"><button type="submit" className={primary}>{busy ? "Uploading and saving…" : "Add cover design"}</button><button type="button" onClick={clearForm} className={button}>Clear form</button></div>
    </fieldset></form></section>
  </div><AlertPopup open={Boolean(alertMessage)} title={error ? "Something went wrong" : notice.includes("removed") ? "Cover removed" : "Cover added"} message={alertMessage} tone={error ? "error" : "success"} onClose={() => { setError(""); setNotice(""); }} /></>;
}
