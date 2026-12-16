"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import AlertPopup from "@/components/ui/AlertPopup";
import { adminFetch } from "@/lib/admin-fetch";
import { cloudinaryImageDelivery } from "@/lib/cloudinary-image";

const endpoint = "/api/admin/categories";
const empty = () => ({ name: "", slug: "", description: "", image: { url: "", publicId: "" }, order: 0, isFeatured: false, isActive: true });
const input = "mt-1 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50";
const button = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm px-3 py-1.5 text-sm transition hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-40";
const primaryButton = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm bg-blue-600 px-3 py-1.5 text-sm text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-40";
const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function request(url, options = {}) {
  const response = await adminFetch(url, { cache: "no-store", ...options });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(response.status === 404 ? "The category API is not available yet. Connect the endpoint and retry." : data.error || data.message || "Could not complete the request. Please try again.");
  return data;
}

export default function CategoryManager() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [draft, setDraft] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [customSlug, setCustomSlug] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [pendingPreview, setPendingPreview] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cacheEventId, setCacheEventId] = useState("");
  const [retryingCache, setRetryingCache] = useState(false);
  const [removing, setRemoving] = useState(null);
  const nameRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    request(endpoint, { signal: controller.signal }).then((data) => {
      if (!Array.isArray(data.categories)) throw new Error("The category API returned an invalid list.");
      setCategories(data.categories);
      setLoadError("");
    }).catch((err) => { if (!controller.signal.aborted) setLoadError(err.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);

  function change(key, value) {
    setDraft((previous) => ({ ...previous, [key]: value, ...(key === "name" && !customSlug ? { slug: slugify(value) } : {}) }));
    setError("");
    setNotice("");
  }

  function openForm(category) {
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    setSelectedImage(null);
    setPendingPreview("");
    setEditing(category?._id || null);
    setDraft(category ? { ...empty(), ...category, image: typeof category.image === "string" ? { url: category.image, publicId: "" } : { ...empty().image, ...category.image } } : empty());
    setCustomSlug(Boolean(category));
    setError("");
    setNotice("");
    setRemoving(null);
    nameRef.current?.focus();
  }

  function selectImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size <= 0 || file.size > 5 * 1024 * 1024) return setError("Choose a JPEG, PNG, or WebP image smaller than 5 MB.");
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    const localPreview = URL.createObjectURL(file);
    setSelectedImage(file);
    setPendingPreview(localPreview);
    setError("");
    setNotice("");
  }

  async function save(event) {
    event.preventDefault();
    const payload = { name: draft.name.trim(), slug: draft.slug.trim().toLowerCase(), description: draft.description.trim(), image: { url: draft.image.url.trim(), publicId: draft.image.publicId.trim() }, order: Number(draft.order), isFeatured: draft.isFeatured, isActive: draft.isActive };
    if (!payload.name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) return setError("Enter a name and a slug containing lowercase letters, numbers and hyphens.");
    if (draft.order === "" || !Number.isSafeInteger(payload.order) || payload.order < 0) return setError("Display order must be a whole number of zero or more.");
    if (payload.image.url) {
      try { const url = new URL(payload.image.url); if (url.protocol !== "https:" || url.username || url.password) throw new Error(); }
      catch { return setError("Use a valid HTTPS image URL without credentials."); }
    }
    if (categories.some((category) => category._id !== editing && category.slug === payload.slug)) return setError("This slug is already used by another category.");
    setBusy(true); setError(""); setNotice("");
    try {
      if (selectedImage) {
        setUploading(true);
        const signed = await request("/api/admin/uploads/category-image", { method: "POST" });
        if (!signed.upload?.url || !signed.upload?.apiKey || !signed.upload?.signature) throw new Error("The upload could not be prepared. Please retry.");
        const imageBody = new FormData();
        imageBody.set("file", selectedImage);
        imageBody.set("api_key", signed.upload.apiKey);
        imageBody.set("timestamp", signed.upload.timestamp);
        imageBody.set("folder", signed.upload.folder);
        imageBody.set("allowed_formats", signed.upload.allowedFormats);
        imageBody.set("signature", signed.upload.signature);
        const uploadResponse = await fetch(signed.upload.url, { method: "POST", body: imageBody });
        const uploaded = await uploadResponse.json().catch(() => ({}));
        if (!uploadResponse.ok || typeof uploaded.secure_url !== "string" || typeof uploaded.public_id !== "string") throw new Error("Cloudinary could not upload this image. Please check the file and retry.");
        payload.image = { url: uploaded.secure_url, publicId: uploaded.public_id };
        setDraft((current) => ({ ...current, image: payload.image }));
        setSelectedImage(null);
        if (pendingPreview) URL.revokeObjectURL(pendingPreview);
        setPendingPreview("");
        setUploading(false);
      }
      const data = await request(editing ? `${endpoint}/${encodeURIComponent(editing)}` : endpoint, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!data.category?._id) throw new Error("The API must return the saved category with its _id. Reload the list before retrying.");
      setCategories((previous) => [...previous.filter((category) => category._id !== data.category._id), data.category]);
      setCacheEventId(data.cacheInvalidation?.status === "pending" ? data.cacheInvalidation.eventId : "");
      setNotice(`${editing ? "Category updated." : "Category added."}${data.cacheInvalidation?.status === "pending" ? " Cache refresh is pending." : ""}`);
      setDraft(empty()); setEditing(null); setCustomSlug(false);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); setUploading(false); }
  }

  async function remove(category) {
    setBusy(true); setError(""); setNotice("");
    try {
      const data = await request(`${endpoint}/${encodeURIComponent(category._id)}`, { method: "DELETE" });
      setCategories((previous) => previous.filter((item) => item._id !== category._id));
      if (editing === category._id) { setEditing(null); setDraft(empty()); setCustomSlug(false); }
      setRemoving(null); setCacheEventId(data?.cacheInvalidation?.status === "pending" ? data.cacheInvalidation.eventId : ""); setNotice(`Category removed.${data?.cacheInvalidation?.status === "pending" ? " Cache refresh is pending." : ""}`);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function retryCacheRefresh() {
    setRetryingCache(true);
    try { const response = await adminFetch("/api/admin/cache-invalidation/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId: cacheEventId }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message || "Unable to retry cache refresh."); setNotice(data.status === "complete" ? "Cache refresh complete." : data.message || "Cache refresh is still pending."); if (data.status === "complete") setCacheEventId(""); }
    catch (cause) { setError(cause.message || "Unable to retry cache refresh."); }
    finally { setRetryingCache(false); }
  }

  const visible = categories.filter((category) => `${category.name} ${category.slug}`.toLowerCase().includes(search.toLowerCase()) && (filter === "all" || (filter === "active" ? category.isActive : !category.isActive))).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  const hasActiveFilter = Boolean(search.trim()) || filter !== "all";
  const displayed = showAll || hasActiveFilter ? visible : visible.slice(0, 2);
  const alertMessage = error || notice;
  const alertTitle = error ? "Something went wrong" : notice.includes("removed") ? "Category removed" : notice.includes("updated") ? "Category updated" : "Category added";

  return <><div className="mt-1 grid items-start gap-1 text-sm xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,1fr)]">
    <section className="min-w-0 rounded-sm bg-white p-4" aria-labelledby="category-list-title">
      <div className="flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:justify-between"><div className="min-w-0"><h2 id="category-list-title" className="font-medium">Categories</h2><p className="mt-1 text-sm text-neutral-500">Organise your products and storefront.</p></div><button className={`${button} shrink-0`} disabled={busy} onClick={() => openForm(null)}><Plus size={14} />Add new</button></div>
      <div className="mt-4 flex flex-wrap gap-1"><input aria-label="Search categories" placeholder="Search categories" value={search} onChange={(event) => { setSearch(event.target.value); setShowAll(false); }} className={`${input} mt-0 min-w-0 flex-1`} /><select aria-label="Filter visibility" value={filter} onChange={(event) => { setFilter(event.target.value); setShowAll(false); }} className={`${input} mt-0 w-auto`}><option value="all">All statuses</option><option value="active">Active</option><option value="hidden">Hidden</option></select></div>
      {loading ? <p className="py-8 text-neutral-500" role="status">Loading categories…</p> : loadError ? <div className="py-6"><p role="alert" className="text-red-700">{loadError}</p><button className={`${button} mt-2 bg-neutral-100`} onClick={() => { setLoading(true); setReload((value) => value + 1); }}>Retry</button></div> : <>
        <p className="my-3 text-neutral-500">{visible.length} of {categories.length} categories</p>
        <div className="space-y-1">{displayed.map((category) => <article key={category._id} className={`rounded-sm p-3 transition ${editing === category._id ? "bg-blue-50" : "bg-neutral-50"}`}>
          <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="break-words font-medium">{category.name}</h3><p className="mt-1 break-all text-neutral-500">/{category.slug}</p></div><div className="flex shrink-0"><button className={`${button} px-2`} aria-label={`Edit ${category.name}`} onClick={() => openForm(category)} disabled={busy}><Pencil size={15} /></button><button className={`${button} px-2 text-red-700`} aria-label={`Remove ${category.name}`} onClick={() => setRemoving(category._id)} disabled={busy}><Trash2 size={15} /></button></div></div>
          <div className="mt-3 flex flex-wrap gap-2 text-neutral-500"><span>{category.isActive ? "Active" : "Hidden"}</span><span>Order {category.order}</span>{category.isFeatured && <span className="text-blue-600">Featured</span>}</div>
          {removing === category._id && <div className="mt-3" role="group" aria-label={`Confirm removal of ${category.name}`}><p>Remove this category? You can hide it by editing its visibility instead.</p><div className="mt-2 flex gap-1"><button disabled={busy} onClick={() => remove(category)} className={`${button} bg-red-50 text-red-700`}>{busy ? "Removing…" : "Confirm removal"}</button><button disabled={busy} onClick={() => setRemoving(null)} className={button}>Cancel</button></div></div>}
        </article>)}</div>
        {!hasActiveFilter && visible.length > 2 && <button type="button" className={`${button} mt-2 w-full bg-neutral-50`} aria-expanded={showAll} onClick={() => setShowAll((value) => !value)}>{showAll ? "Show less" : `Show more (${visible.length - 2})`}</button>}
        {!visible.length && <p className="py-8 text-neutral-500">{categories.length ? "No categories match your search." : "No categories yet. Add your first category using the form."}</p>}
      </>}
    </section>
    <section className="min-w-0 rounded-sm bg-white p-4" aria-labelledby="category-form-title">
      <h2 id="category-form-title" className="font-medium">{editing ? "Edit category" : "Add category"}</h2><p className="mt-1 text-neutral-500">Details, image and storefront visibility.</p>
      <form onSubmit={save} className="mt-4">
        <fieldset disabled={busy || uploading} className="space-y-4">
          <label className="block">Name <span className="text-neutral-500">(required)</span><input ref={nameRef} required maxLength={120} value={draft.name} onChange={(event) => change("name", event.target.value)} className={input} placeholder="2027 Year Planners" /></label>
          <label className="block">Slug <span className="text-neutral-500">(required)</span><input required maxLength={140} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Use lowercase letters, numbers and single hyphens." value={draft.slug} onChange={(event) => { setCustomSlug(true); change("slug", event.target.value); }} className={input} placeholder="2027-year-planners" /><span className="mt-1 block text-neutral-500">Unique address. Generated from the name; editable.</span></label>
          <label className="block">Description<textarea rows={3} maxLength={2000} value={draft.description} onChange={(event) => change("description", event.target.value)} className={`${input} resize-y`} /><span className="mt-1 block text-neutral-500">{draft.description.length}/2000 characters</span></label>
          <div><span className="block">Category image</span><div className="mt-1 grid min-h-36 place-items-center overflow-hidden rounded-sm bg-neutral-100">
            {draft.image.url || pendingPreview ? <div className="relative h-44 w-full"><Image src={cloudinaryImageDelivery(pendingPreview || draft.image.url, 320)} alt={draft.name ? `${draft.name} preview` : "Category image preview"} fill unoptimized sizes="320px" className={`object-contain p-2 ${uploading ? "opacity-60" : ""}`} />{uploading && <span className="absolute inset-x-0 bottom-2 text-center text-neutral-600">Uploading…</span>}</div> : <div className="grid justify-items-center gap-2 p-4 text-neutral-400"><ImagePlus size={28} strokeWidth={1.25} /><span>No image selected</span></div>}
          </div><div className="mt-1 flex flex-wrap gap-1"><label className={`${button} cursor-pointer bg-neutral-100`}>{pendingPreview ? "Change selected image" : draft.image.url ? "Replace image" : "Choose image"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={selectImage} /></label>{(draft.image.url || pendingPreview) && <button type="button" className={`${button} text-red-700`} onClick={() => { if (pendingPreview) URL.revokeObjectURL(pendingPreview); setSelectedImage(null); setPendingPreview(""); change("image", empty().image); }}><X size={14} />Remove</button>}</div><span className="mt-1 block text-neutral-500">JPEG, PNG or WebP, up to 5 MB. Upload begins when you save the category.</span></div>
          <label className="block">Display order<input type="number" required min={0} max={2147483647} step={1} value={draft.order} onChange={(event) => change("order", event.target.value)} className={input} /><span className="mt-1 block text-neutral-500">Lower numbers appear first.</span></label>
          <label className="flex items-start gap-2"><input type="checkbox" checked={draft.isFeatured} onChange={(event) => change("isFeatured", event.target.checked)} className="mt-1 accent-blue-600" /><span>Featured category<span className="block text-neutral-500">Highlight this category on the storefront.</span></span></label>
          <label className="flex items-start gap-2"><input type="checkbox" checked={draft.isActive} onChange={(event) => change("isActive", event.target.checked)} className="mt-1 accent-blue-600" /><span>Active<span className="block text-neutral-500">Show this category to customers.</span></span></label>
          <div className="flex flex-wrap gap-1"><button type="submit" className={primaryButton}>{uploading ? "Uploading image…" : busy ? "Saving…" : editing ? "Save changes" : "Add category"}</button><button type="button" onClick={() => openForm(null)} className={button}>{editing ? "Cancel editing" : "Clear form"}</button></div>
        </fieldset>
      </form>
    </section>
  </div>{cacheEventId && <div className="mt-2 rounded-sm bg-amber-50 p-3 text-sm text-amber-900"><p>Catalogue saved, but cache refresh is pending.</p><button type="button" onClick={retryCacheRefresh} disabled={retryingCache} className="mt-2 rounded-sm bg-amber-200 px-3 py-1.5 disabled:opacity-50">{retryingCache ? "Refreshing…" : "Retry cache refresh"}</button></div>}<AlertPopup open={Boolean(alertMessage)} title={alertTitle} message={alertMessage} tone={error ? "error" : "success"} onClose={() => { setError(""); setNotice(""); }} /></>;
}
