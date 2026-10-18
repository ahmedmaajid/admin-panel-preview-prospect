"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { FileText, ImagePlus, Plus, Trash2, X } from "lucide-react";
import AlertPopup from "@/components/ui/AlertPopup";
import { adminFetch } from "@/lib/admin-fetch";

const endpoint = "/api/admin/cover-designs";
const empty = () => ({ name: "", code: "", description: "", image: { url: "", publicId: "" }, sourceFile: { url: "", publicId: "" }, priceAdd: 0, order: 0, allowsColour: false, colours: [], isActive: true });
const input = "mt-1 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50";
const button = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm px-3 py-1.5 text-sm transition hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-40";
const primary = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm bg-blue-600 px-3 py-1.5 text-sm text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-40";

async function request(url, options = {}) {
  const response = await adminFetch(url, { cache: "no-store", ...options });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Could not complete the request. Please try again.");
  return data;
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

export default function CoverDesignManager() {
  const [covers, setCovers] = useState([]);
  const [draft, setDraft] = useState(empty);
  const [file, setFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [removing, setRemoving] = useState(null);
  const [reload, setReload] = useState(0);
  const fileRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    request(endpoint, { signal: controller.signal }).then((data) => setCovers(Array.isArray(data.coverDesigns) ? data.coverDesigns : [])).catch((err) => { if (!controller.signal.aborted) setError(err.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);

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
    setDraft(empty()); setFile(null); setLocalPreview(""); setRemoving(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function save(event) {
    event.preventDefault();
    if (!file) return setError("Choose the cover PDF or preview image.");
    if (!draft.name.trim()) return setError("Enter the cover name.");
    setBusy(true); setError(""); setNotice("");
    try {
      const uploaded = await uploadCover(file);
      const image = uploaded.kind === "pdf" ? { url: pdfPreview(uploaded.url), publicId: uploaded.publicId } : { url: uploaded.url, publicId: uploaded.publicId };
      const sourceFile = uploaded.kind === "pdf" ? { url: uploaded.url, publicId: uploaded.publicId, format: "pdf" } : { url: "", publicId: "", format: "" };
      const payload = { ...draft, name: draft.name.trim(), code: draft.code.trim().toUpperCase(), description: draft.description.trim(), image, sourceFile, priceAdd: Number(draft.priceAdd), order: Number(draft.order) };
      const data = await request(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!data.coverDesign?._id) throw new Error("The saved cover design was not returned. Reload and try again.");
      setCovers((current) => [...current, data.coverDesign]);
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

  const visible = covers.filter((cover) => `${cover.name} ${cover.code || ""}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
  const alertMessage = error || notice;

  return <><div className="mt-1 grid items-start gap-1 font-montreal text-sm xl:grid-cols-[minmax(0,1.25fr)_minmax(330px,0.75fr)]">
    <section className="min-w-0 rounded-sm bg-white p-4" aria-labelledby="cover-list-title">
      <div className="flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:justify-between"><div className="min-w-0"><h2 id="cover-list-title" className="font-medium">Cover designs</h2><p className="mt-1 text-neutral-500">Reusable covers that can be assigned to products.</p></div><button type="button" className={`${button} shrink-0`} onClick={() => fileRef.current?.click()}><Plus size={14} />Add new</button></div>
      <input aria-label="Search cover designs" placeholder="Search by name or code" value={search} onChange={(event) => setSearch(event.target.value)} className={`${input} mt-4`} />
      {loading ? <p className="py-8 text-neutral-500" role="status">Loading cover designs…</p> : <><p className="my-3 text-neutral-500">{visible.length} cover design{visible.length === 1 ? "" : "s"}</p><div className="grid grid-cols-2 gap-1 md:grid-cols-5">{visible.map((cover) => {
        const imageUrl = cover.image?.url || cover.thumbnail;
        return <article key={cover._id} className="min-w-0 rounded-sm bg-neutral-50 p-2"><div className="relative aspect-[4/5] overflow-hidden bg-white">{imageUrl ? <Image src={imageUrl} alt={cover.name} fill unoptimized className="object-cover" /> : <div className="grid h-full place-items-center text-neutral-300"><ImagePlus size={28} /></div>}</div><div className="p-1 pt-2"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate font-medium">{cover.name}</h3>{cover.code && <p className="mt-0.5 text-neutral-500">{cover.code}</p>}</div><button type="button" aria-label={`Delete ${cover.name}`} className={`${button} min-h-7 px-2 text-red-700`} disabled={busy} onClick={() => setRemoving(cover._id)}><Trash2 size={14} /></button></div><div className="mt-2 flex flex-wrap gap-x-2 text-neutral-500"><span>{cover.isActive === false ? "Hidden" : "Active"}</span>{Number(cover.priceAdd) > 0 && <span>+ Rs {Number(cover.priceAdd).toLocaleString("en-LK")}</span>}{cover.sourceFile?.url && <span>Print PDF</span>}</div>{removing === cover._id && <div className="mt-2 bg-white p-2"><p>Delete this cover?</p><div className="mt-2 flex gap-1"><button type="button" className={`${button} bg-red-50 text-red-700`} disabled={busy} onClick={() => remove(cover)}>Delete</button><button type="button" className={button} disabled={busy} onClick={() => setRemoving(null)}>Cancel</button></div></div>}</div></article>;
      })}</div>{!visible.length && <p className="py-8 text-neutral-500">No cover designs found.</p>}</>}
    </section>

    <section className="min-w-0 rounded-sm bg-white p-4" aria-labelledby="cover-form-title"><h2 id="cover-form-title" className="font-medium">Add cover design</h2><p className="mt-1 text-neutral-500">Upload the print PDF or a finished cover preview.</p><form onSubmit={save} className="mt-4"><fieldset disabled={busy} className="space-y-4">
      <label className="block">Name <span className="text-neutral-500">(required)</span><input required maxLength={100} value={draft.name} onChange={(event) => change("name", event.target.value)} className={input} placeholder="Sky Canvas" /></label>
      <label className="block">Design code <span className="text-neutral-500">(optional)</span><input maxLength={30} pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*" value={draft.code} onChange={(event) => change("code", event.target.value.toUpperCase())} className={input} placeholder="ABS01" /><span className="mt-1 block text-neutral-500">Use the code printed in the source filename when one is available.</span></label>
      <label className="block">Description<textarea rows={2} maxLength={300} value={draft.description} onChange={(event) => change("description", event.target.value)} className={`${input} resize-y`} placeholder="Soft abstract blue cover" /></label>
      <div><span>Cover file <span className="text-neutral-500">(required)</span></span><div className="mt-1 grid min-h-44 place-items-center overflow-hidden rounded-sm bg-neutral-100">{localPreview ? <div className="relative h-52 w-full"><Image src={localPreview} alt="Selected cover preview" fill unoptimized className="object-contain p-3" /></div> : file ? <div className="grid justify-items-center gap-2 p-5 text-center"><FileText size={30} strokeWidth={1.25} /><span className="break-all">{file.name}</span><span className="text-neutral-500">The first PDF page becomes the preview.</span></div> : <div className="grid justify-items-center gap-2 p-5 text-neutral-400"><ImagePlus size={30} strokeWidth={1.25} /><span>No cover selected</span></div>}</div><div className="mt-1 flex gap-1"><label className={`${button} cursor-pointer bg-neutral-100`}>{file ? "Change file" : "Choose file"}<input ref={fileRef} required={!file} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={selectFile} /></label>{file && <button type="button" className={`${button} text-red-700`} onClick={() => { if (localPreview) URL.revokeObjectURL(localPreview); setFile(null); setLocalPreview(""); }}><X size={14} />Remove</button>}</div><span className="mt-1 block text-neutral-500">PDF up to 10 MB, or JPEG, PNG or WebP up to 5 MB.</span></div>
      <div className="grid gap-3 sm:grid-cols-2"><label className="block">Additional price, Rs<input required type="number" min={0} step={1} value={draft.priceAdd} onChange={(event) => change("priceAdd", event.target.value)} className={input} /></label><label className="block">Display order<input required type="number" min={0} step={1} value={draft.order} onChange={(event) => change("order", event.target.value)} className={input} /></label></div>
      <label className="flex items-start gap-2"><input type="checkbox" checked={draft.isActive} onChange={(event) => change("isActive", event.target.checked)} className="mt-1 accent-blue-600" /><span>Active<span className="block text-neutral-500">Available when creating a product.</span></span></label>
      <div className="flex flex-wrap gap-1"><button type="submit" className={primary}>{busy ? "Uploading and saving…" : "Add cover design"}</button><button type="button" onClick={clearForm} className={button}>Clear form</button></div>
    </fieldset></form></section>
  </div><AlertPopup open={Boolean(alertMessage)} title={error ? "Something went wrong" : notice.includes("removed") ? "Cover removed" : "Cover added"} message={alertMessage} tone={error ? "error" : "success"} onClose={() => { setError(""); setNotice(""); }} /></>;
}
