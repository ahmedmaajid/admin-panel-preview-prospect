"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import AlertPopup from "@/components/ui/AlertPopup";
import { adminFetch } from "@/lib/admin-fetch";
import { cloudinaryImageDelivery } from "@/lib/cloudinary-image";

const endpoint = "/api/admin/addons";
const empty = () => ({ name: "", slug: "", price: "", image: "", description: "", showAtCheckout: true, isActive: true, order: 0 });
const input = "mt-1 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50";
const button = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm px-3 py-1.5 text-sm transition hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:opacity-40";
const primaryButton = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm bg-blue-600 px-3 py-1.5 text-sm text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-40";
const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const priceLabel = (item) => `Rs ${Number(item.price).toLocaleString("en-LK")}`;

async function request(url, options = {}) {
  const response = await adminFetch(url, { cache: "no-store", ...options });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Could not complete the request. Please try again.");
  return data;
}

export default function AddOnManager() {
  const [addOns, setAddOns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [draft, setDraft] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [customSlug, setCustomSlug] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [pendingPreview, setPendingPreview] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [removing, setRemoving] = useState(null);
  const nameRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    request(endpoint, { signal: controller.signal }).then((data) => {
      if (!Array.isArray(data.addOns)) throw new Error("The add-on API returned an invalid list.");
      setAddOns(data.addOns);
      setLoadError("");
    }).catch((err) => { if (!controller.signal.aborted) setLoadError(err.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);

  function change(key, value) {
    setDraft((previous) => ({ ...previous, [key]: value, ...(key === "name" && !customSlug ? { slug: slugify(value) } : {}) }));
    setError("");
    setNotice("");
  }

  function openForm(addOn) {
    if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    setSelectedImage(null);
    setPendingPreview("");
    setEditing(addOn?._id || null);
    setDraft(addOn ? { ...empty(), ...addOn, price: addOn.price ?? "", image: addOn.image || "", description: addOn.description || "" } : empty());
    setCustomSlug(Boolean(addOn));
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
    setSelectedImage(file);
    setPendingPreview(URL.createObjectURL(file));
    setError("");
    setNotice("");
  }

  async function save(event) {
    event.preventDefault();
    const payload = {
      name: draft.name.trim(),
      slug: draft.slug.trim().toLowerCase(),
      price: Number(draft.price),
      image: draft.image.trim(),
      description: draft.description.trim(),
      showAtCheckout: draft.showAtCheckout,
      isActive: draft.isActive,
      order: Number(draft.order),
    };
    if (!payload.name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) return setError("Enter a name and a slug containing lowercase letters, numbers and hyphens.");
    if (!Number.isSafeInteger(payload.price) || payload.price < 0) return setError("Enter a price in whole rupees.");
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (selectedImage) {
        setUploading(true);
        const signed = await request("/api/admin/uploads/addon-image", { method: "POST" });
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
        if (!uploadResponse.ok || typeof uploaded.secure_url !== "string") throw new Error("Cloudinary could not upload this image. Please check the file and retry.");
        payload.image = uploaded.secure_url;
        setDraft((current) => ({ ...current, image: uploaded.secure_url }));
        setSelectedImage(null);
        if (pendingPreview) URL.revokeObjectURL(pendingPreview);
        setPendingPreview("");
        setUploading(false);
      }
      const data = await request(editing ? `${endpoint}/${encodeURIComponent(editing)}` : endpoint, { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!data.addOn?._id) throw new Error("The saved add-on was not returned. Reload and try again.");
      setAddOns((previous) => [...previous.filter((item) => item._id !== data.addOn._id), data.addOn]);
      setNotice(editing ? "Add-on updated." : "Add-on added.");
      setDraft(empty());
      setEditing(null);
      setCustomSlug(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setUploading(false);
    }
  }

  async function remove(addOn) {
    setBusy(true);
    try {
      await request(`${endpoint}/${encodeURIComponent(addOn._id)}`, { method: "DELETE" });
      setAddOns((previous) => previous.filter((item) => item._id !== addOn._id));
      if (editing === addOn._id) openForm(null);
      setRemoving(null);
      setNotice("Add-on removed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const visible = addOns.filter((item) => `${item.name} ${item.slug}`.toLowerCase().includes(search.toLowerCase()) && (filter === "all" || (filter === "active" ? item.isActive : !item.isActive))).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  const alertMessage = error || notice;
  const alertTitle = error ? "Something went wrong" : notice.includes("removed") ? "Add-on removed" : notice.includes("updated") ? "Add-on updated" : "Add-on added";

  return <><div className="mt-1 grid items-start gap-1 text-sm xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,1fr)]">
    <section className="min-w-0 rounded-sm bg-white p-4" aria-labelledby="addon-list-title">
      <div className="flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:justify-between"><div className="min-w-0"><h2 id="addon-list-title" className="font-medium">Add-ons</h2><p className="mt-1 text-sm text-neutral-500">Optional extras customers can add to an order.</p></div><button type="button" className={`${button} shrink-0`} disabled={busy} onClick={() => openForm(null)}><Plus size={14} />Add new</button></div>
      <div className="mt-4 flex flex-wrap gap-1"><input aria-label="Search add-ons" placeholder="Search add-ons" value={search} onChange={(event) => setSearch(event.target.value)} className={`${input} mt-0 min-w-0 flex-1`} /><select aria-label="Filter visibility" value={filter} onChange={(event) => setFilter(event.target.value)} className={`${input} mt-0 w-auto`}><option value="all">All statuses</option><option value="active">Active</option><option value="hidden">Hidden</option></select></div>
      {loading ? <p className="py-8 text-neutral-500" role="status">Loading add-ons…</p> : loadError ? <div className="py-6"><p role="alert" className="text-red-700">{loadError}</p><button type="button" className={`${button} mt-2 bg-neutral-100`} onClick={() => { setLoading(true); setReload((value) => value + 1); }}>Retry</button></div> : <>
        <p className="my-3 text-neutral-500">{visible.length} of {addOns.length} add-ons</p>
        <div className="space-y-1">{visible.map((item) => <article key={item._id} className={`rounded-sm p-3 transition ${editing === item._id ? "bg-blue-50" : "bg-neutral-50"}`}>
          <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="break-words font-medium">{item.name}</h3><p className="mt-1 break-all text-neutral-500">{priceLabel(item)}</p></div><div className="flex shrink-0"><button type="button" className={`${button} px-2`} aria-label={`Edit ${item.name}`} onClick={() => openForm(item)} disabled={busy}><Pencil size={15} /></button><button type="button" className={`${button} px-2 text-red-700`} aria-label={`Remove ${item.name}`} onClick={() => setRemoving(item._id)} disabled={busy}><Trash2 size={15} /></button></div></div>
          <div className="mt-3 flex flex-wrap gap-2 text-neutral-500"><span>{item.isActive ? "Active" : "Hidden"}</span><span>Order {item.order}</span>{item.showAtCheckout && <span className="text-blue-600">Shown at checkout</span>}</div>
          {removing === item._id && <div className="mt-3" role="group" aria-label={`Confirm removal of ${item.name}`}><p>Remove this add-on? You can hide it by editing its visibility instead.</p><div className="mt-2 flex gap-1"><button type="button" disabled={busy} onClick={() => remove(item)} className={`${button} bg-red-50 text-red-700`}>{busy ? "Removing…" : "Confirm removal"}</button><button type="button" disabled={busy} onClick={() => setRemoving(null)} className={button}>Cancel</button></div></div>}
        </article>)}</div>
        {!visible.length && <p className="py-8 text-neutral-500">{addOns.length ? "No add-ons match your search." : "No add-ons yet. Add your first add-on using the form."}</p>}
      </>}
    </section>
    <section className="min-w-0 rounded-sm bg-white p-4" aria-labelledby="addon-form-title">
      <h2 id="addon-form-title" className="font-medium">{editing ? "Edit add-on" : "Add add-on"}</h2><p className="mt-1 text-neutral-500">Details, price and storefront visibility.</p>
      <form onSubmit={save} className="mt-4">
        <fieldset disabled={busy || uploading} className="space-y-4">
          <label className="block">Name <span className="text-neutral-500">(required)</span><input ref={nameRef} required maxLength={80} value={draft.name} onChange={(event) => change("name", event.target.value)} className={input} placeholder="Gift wrap" /></label>
          <label className="block">Slug <span className="text-neutral-500">(required)</span><input required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Use lowercase letters, numbers and single hyphens." value={draft.slug} onChange={(event) => { setCustomSlug(true); change("slug", event.target.value); }} className={input} placeholder="gift-wrap" /><span className="mt-1 block text-neutral-500">Unique address. Generated from the name; editable.</span></label>
          <label className="block">Price, Rs <span className="text-neutral-500">(required)</span><input required type="number" min={0} step={1} value={draft.price} onChange={(event) => change("price", event.target.value)} className={input} placeholder="500" /><span className="mt-1 block text-neutral-500">One fixed price, in whole rupees.</span></label>
          <label className="block">Description<textarea rows={3} maxLength={300} value={draft.description} onChange={(event) => change("description", event.target.value)} className={`${input} resize-y`} placeholder="Wrapped in Colour Press paper" /><span className="mt-1 block text-neutral-500">{draft.description.length}/300 characters</span></label>
          <div><span className="block">Add-on image</span><div className="mt-1 grid min-h-36 place-items-center overflow-hidden rounded-sm bg-neutral-100">
            {draft.image || pendingPreview ? <div className="relative h-44 w-full"><Image src={cloudinaryImageDelivery(pendingPreview || draft.image, 320)} alt={draft.name ? `${draft.name} preview` : "Add-on image preview"} fill unoptimized sizes="320px" className={`object-contain p-2 ${uploading ? "opacity-60" : ""}`} />{uploading && <span className="absolute inset-x-0 bottom-2 text-center text-neutral-600">Uploading…</span>}</div> : <div className="grid justify-items-center gap-2 p-4 text-neutral-400"><ImagePlus size={28} strokeWidth={1.25} /><span>No image selected</span></div>}
          </div><div className="mt-1 flex flex-wrap gap-1"><label className={`${button} cursor-pointer bg-neutral-100`}>{pendingPreview ? "Change selected image" : draft.image ? "Replace image" : "Choose image"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={selectImage} /></label>{(draft.image || pendingPreview) && <button type="button" className={`${button} text-red-700`} onClick={() => { if (pendingPreview) URL.revokeObjectURL(pendingPreview); setSelectedImage(null); setPendingPreview(""); change("image", ""); }}><X size={14} />Remove</button>}</div><span className="mt-1 block text-neutral-500">JPEG, PNG or WebP, up to 5 MB. Upload begins when you save the add-on.</span></div>
          <label className="block">Display order<input type="number" required min={0} max={2147483647} step={1} value={draft.order} onChange={(event) => change("order", event.target.value)} className={input} /><span className="mt-1 block text-neutral-500">Lower numbers appear first.</span></label>
          <label className="flex items-start gap-2"><input type="checkbox" checked={draft.showAtCheckout} onChange={(event) => change("showAtCheckout", event.target.checked)} className="mt-1 accent-blue-600" /><span>Suggest at checkout<span className="block text-neutral-500">Offer this extra while the customer pays.</span></span></label>
          <label className="flex items-start gap-2"><input type="checkbox" checked={draft.isActive} onChange={(event) => change("isActive", event.target.checked)} className="mt-1 accent-blue-600" /><span>Active<span className="block text-neutral-500">Show this add-on to customers.</span></span></label>
          <div className="flex flex-wrap gap-1"><button type="submit" className={primaryButton}>{uploading ? "Uploading image…" : busy ? "Saving…" : editing ? "Save changes" : "Add add-on"}</button><button type="button" onClick={() => openForm(null)} className={button}>{editing ? "Cancel editing" : "Clear form"}</button></div>
        </fieldset>
      </form>
    </section>
  </div><AlertPopup open={Boolean(alertMessage)} title={alertTitle} message={alertMessage} tone={error ? "error" : "success"} onClose={() => { setError(""); setNotice(""); }} /></>;
}
