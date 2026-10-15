"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Plus, Trash2 } from "lucide-react";

const steps = ["Overview", "Pricing & options", "Customisation", "Page details", "Review"];
const control = "min-h-9 w-full min-w-0 rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
const button = "inline-flex min-h-9 items-center justify-center gap-2 rounded-sm bg-neutral-100 px-3 text-sm transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-40";
const blank = () => ({ name: "", slug: "", type: "planner", category: "", shortDescription: "", description: "", images: [], basePrice: 0, quoteOnly: false, layouts: [], coverTypes: ["hardcover", "softcover"], bindings: ["spiral", "hardbound"], innerPages: [], customisation: { coverDesigns: [], allowOwnDesign: false, ownDesignPrice: 0, allowPersonalisation: false, personalisationPrice: 0, maxNameLength: 20, placements: [] }, addOns: [], specs: [], included: [], processingDays: 3, isActive: false, isFeatured: false, isNew: false, tags: [] });
const split = (value) => value.split(",").map((part) => part.trim()).filter(Boolean);

function MediaPreview({ url, alt }) {
  const [failed, setFailed] = useState(false);
  let valid = false;
  try { valid = new URL(url).protocol === "https:"; } catch {}
  if (!valid || failed) return <div className="grid justify-items-center gap-2 p-4 text-center text-neutral-400"><ImagePlus size={32} strokeWidth={1} /><span>{failed ? "Image unavailable. Check the URL." : "Add an image URL below"}</span></div>;
  return <Image src={url} alt={alt} fill unoptimized className="object-contain p-4" onError={() => setFailed(true)} />;
}

function Field({ label, value, onChange, type = "text", ...props }) {
  return <label className="grid min-w-0 gap-1.5 text-sm"><span>{label}</span><input className={control} type={type} value={value ?? ""} onChange={(event) => onChange(type === "number" ? (event.target.value === "" ? "" : Number(event.target.value)) : event.target.value)} {...props} /></label>;
}
function Toggle({ label, checked, onChange }) {
  return <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-blue-600" checked={checked} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
}
function Panel({ title, subtitle, children }) {
  return <section className="rounded-sm bg-white p-4"><h2 className="text-base font-medium">{title}</h2><p className="mt-1 mb-4 text-sm text-neutral-500">{subtitle}</p>{children}</section>;
}
function Rows({ title, subtitle, value, onChange, columns, defaults }) {
  return <Panel title={title} subtitle={subtitle}><div className="grid gap-3">{value.map((row, index) => <div key={index} className="grid gap-2 bg-neutral-50 p-3">
    <div className="flex items-center justify-between"><span className="text-sm text-neutral-500">{title} {index + 1}</span><button type="button" className={button} aria-label={`Remove ${title.toLowerCase()} ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}><Trash2 size={14} /></button></div>
    <div className="grid gap-3 min-[900px]:grid-cols-2">{columns.map(([key, label, type]) => <Field key={key} label={label} type={type} value={row[key]} required={key === "label" || key === "value" || key === "url"} min={type === "number" ? 0 : undefined} step={type === "number" ? "any" : undefined} onChange={(next) => onChange(value.map((item, i) => i === index ? { ...item, [key]: next } : item))} />)}</div>
  </div>)}<button type="button" className={`${button} justify-self-start`} onClick={() => onChange([...value, { ...defaults }])}><Plus size={14} />Add {title.toLowerCase()}</button></div></Panel>;
}

export default function AddProduct() {
  const [product, setProduct] = useState(blank);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [options, setOptions] = useState({ categories: [], covers: [], addOns: [] });
  const [optionError, setOptionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reload, setReload] = useState(0);
  const form = useRef(null);
  const heading = useRef(null);
  const touch = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/products", { signal: controller.signal }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setOptions(data); setOptionError("");
    }).catch((error) => { if (error.name !== "AbortError") setOptionError(error.message || "Unable to load options."); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);

  function update(key, value) { setProduct((current) => ({ ...current, [key]: value })); setSaved(false); setMessage(""); }
  function custom(key, value) { update("customisation", { ...product.customisation, [key]: value }); }
  function go(next) {
    if (saving || next < 0 || next >= steps.length || next === step) return;
    if (next > step && !form.current.reportValidity()) return;
    if (next > step && (!product.name.trim() || !product.slug || !product.category)) { setMessage("Complete the name, slug and category first."); setStep(0); return; }
    setDirection(next > step ? 1 : -1); setStep(next); setMessage("");
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  function draft() {
    try { localStorage.setItem("colourpress-product-draft", JSON.stringify(product)); setMessage("Draft saved on this browser."); }
    catch { setMessage("This browser could not save the draft."); }
  }
  function restore() {
    try {
      const raw = localStorage.getItem("colourpress-product-draft");
      if (!raw) { setMessage("No saved draft on this browser."); return; }
      const value = JSON.parse(raw);
      if (!value || typeof value.name !== "string" || !Array.isArray(value.images)) throw new Error();
      setProduct({ ...blank(), ...value, customisation: { ...blank().customisation, ...value.customisation } }); setStep(0); setSaved(false); setMessage("Draft restored.");
    } catch { setMessage("Unable to restore this draft."); }
  }
  async function submit(event) {
    event.preventDefault();
    if (step < 4) { go(step + 1); return; }
    if (saving || saved) return;
    setSaving(true); setMessage("");
    try {
      const payload = { ...product, tags: split(product.tags.join(",")), included: product.included.map((value) => value.trim()).filter(Boolean), customisation: { ...product.customisation, placements: split(product.customisation.placements.join(",")) } };
      const response = await fetch("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setSaved(true); setMessage(`${data.name} was created${product.isActive ? " and marked active" : " as an inactive product"}.`);
    } catch (error) { setMessage(error.message || "Unable to save. Please retry."); }
    finally { setSaving(false); }
  }
  const selection = (key, values) => <div className="flex flex-wrap gap-x-5 gap-y-1">{values.map((value) => <Toggle key={value} label={value} checked={product[key].includes(value)} onChange={(checked) => update(key, checked ? [...product[key], value] : product[key].filter((item) => item !== value))} />)}</div>;
  const references = (label, rows, selected, onChange) => <div className="grid gap-1"><p className="text-sm font-medium">{label}</p>{rows.length ? rows.map((row) => <Toggle key={row._id} label={row.name} checked={selected.includes(row._id)} onChange={(checked) => onChange(checked ? [...selected, row._id] : selected.filter((id) => id !== row._id))} />) : <p className="text-sm text-neutral-500">No {label.toLowerCase()} available yet.</p>}</div>;

  return <form ref={form} onSubmit={submit} className="mt-1 grid gap-1 font-montreal text-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-white p-3"><p className="text-neutral-500">Create a product, one detail at a time.</p><div className="flex gap-1"><button type="button" className={button} onClick={restore} disabled={saving}>Restore draft</button><button type="button" className={button} onClick={draft} disabled={saving}>Save local draft</button></div></div>
    {message && <p role="status" className={`rounded-sm p-3 ${saved ? "bg-green-50 text-green-800" : "bg-blue-50 text-blue-800"}`}>{message}</p>}
    {optionError && <div role="alert" className="flex flex-wrap items-center gap-3 bg-amber-50 p-3"><p>{optionError}</p><button type="button" className={button} onClick={() => { setLoading(true); setReload(reload + 1); }}>Retry</button></div>}
    <div className="grid min-w-0 items-start gap-1 min-[1100px]:grid-cols-[minmax(0,1fr)_300px]">
      <div className="grid min-w-0 gap-1">
        <nav aria-label="Product creation steps" className="overflow-x-auto rounded-sm bg-white p-4"><ol className="flex min-w-[520px]">{steps.map((label, index) => <li key={label} className="relative flex-1 text-center">
          {index < 4 && <span aria-hidden="true" className={`absolute top-3.5 left-1/2 h-px w-full ${index < step ? "bg-blue-600" : "bg-neutral-200"}`} />}
          <button type="button" onClick={() => go(index)} aria-current={step === index ? "step" : undefined} className="relative flex w-full flex-col items-center gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-blue-500"><span className={`grid size-7 place-items-center rounded-full ${index <= step ? "bg-blue-600 text-white" : "bg-neutral-100 text-neutral-500"}`}>{index < step ? <Check size={14} /> : index + 1}</span><span className={step === index ? "text-blue-700" : "text-neutral-500"}>{label}</span></button>
        </li>)}</ol></nav>
        <div className="overflow-hidden" onTouchStart={(event) => { if (!event.target.closest("input, textarea, select, button")) touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }} onTouchEnd={(event) => { if (!touch.current) return; const dx = event.changedTouches[0].clientX - touch.current.x; const dy = event.changedTouches[0].clientY - touch.current.y; touch.current = null; if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) go(step + (dx < 0 ? 1 : -1)); }}>
          <div key={step} className={`grid gap-1 motion-reduce:animate-none ${direction > 0 ? "animate-[admin-step-right_260ms_ease-out_both]" : "animate-[admin-step-left_260ms_ease-out_both]"}`}>
            <h2 ref={heading} tabIndex={-1} className="sr-only">{steps[step]}</h2>
            {step === 0 && <Panel title="Basic information" subtitle="The details customers see first."><div className="grid gap-4">
              <Field label="Product name" value={product.name} required maxLength={200} onChange={(value) => update("name", value)} />
              <Field label="URL slug" value={product.slug} required maxLength={200} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="2027-weekly-planner" onChange={(value) => update("slug", value)} />
              <div className="grid gap-3 min-[600px]:grid-cols-2"><label className="grid gap-1.5">Product type<select className={control} value={product.type} onChange={(e) => update("type", e.target.value)}>{["planner", "notebook", "stationery", "gift-set", "corporate"].map((value) => <option key={value}>{value}</option>)}</select></label><label className="grid gap-1.5">Category<select className={control} value={product.category} required onChange={(e) => update("category", e.target.value)}><option value="">{loading ? "Loading…" : "Select category"}</option>{options.categories.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}</select></label></div>
              {!loading && !options.categories.length && <p className="text-neutral-500">Create a category in your catalogue before adding a product.</p>}
              <Field label="Short description" value={product.shortDescription} onChange={(value) => update("shortDescription", value)} maxLength={400} />
              <label className="grid gap-1.5">Description<textarea rows={5} className={control} value={product.description} maxLength={10000} onChange={(e) => update("description", e.target.value)} /></label>
            </div></Panel>}
            {step === 1 && <><Panel title="Pricing" subtitle="All prices are in LKR."><div className="grid gap-3"><Field label="Base price" type="number" min={0} step={1} required value={product.basePrice} onChange={(value) => update("basePrice", value)} /><Toggle label="Quote only — customers request a price" checked={product.quoteOnly} onChange={(value) => update("quoteOnly", value)} /><p className="text-neutral-500">Cover types</p>{selection("coverTypes", ["hardcover", "softcover"])}<p className="text-neutral-500">Bindings</p>{selection("bindings", ["spiral", "hardbound"])}</div></Panel>
              <Rows title="Layouts" subtitle="Set a price for each cover type." value={product.layouts} onChange={(value) => update("layouts", value)} columns={[["label", "Label"], ["value", "Value"], ["hardcoverPrice", "Hardcover price", "number"], ["softcoverPrice", "Softcover price", "number"]]} defaults={{ label: "", value: "", hardcoverPrice: 0, softcoverPrice: 0 }} />
              <Rows title="Inner pages" subtitle="Optional page choices and additional prices." value={product.innerPages} onChange={(value) => update("innerPages", value)} columns={[["label", "Label"], ["value", "Value"], ["priceAdd", "Additional price", "number"], ["image", "Preview URL", "url"]]} defaults={{ label: "", value: "", priceAdd: 0, image: "" }} /></>}
            {step === 2 && <><Panel title="Customisation" subtitle="Choose what customers can personalise."><div className="grid gap-3"><Toggle label="Allow customers to upload their own design" checked={product.customisation.allowOwnDesign} onChange={(value) => custom("allowOwnDesign", value)} /><Field label="Own design price" type="number" min={0} value={product.customisation.ownDesignPrice} onChange={(value) => custom("ownDesignPrice", value)} /><Toggle label="Allow personalisation" checked={product.customisation.allowPersonalisation} onChange={(value) => custom("allowPersonalisation", value)} /><div className="grid gap-3 min-[600px]:grid-cols-2"><Field label="Personalisation price" type="number" min={0} value={product.customisation.personalisationPrice} onChange={(value) => custom("personalisationPrice", value)} /><Field label="Maximum name length" type="number" min={1} step={1} required value={product.customisation.maxNameLength} onChange={(value) => custom("maxNameLength", value)} /></div><Field label="Placements (comma-separated)" value={product.customisation.placements.join(",")} onChange={(value) => custom("placements", value.split(","))} placeholder="top-right,bottom-centre" /></div></Panel><Panel title="Designs & extras" subtitle="Select from your existing catalogue."><div className="grid gap-4">{references("Cover designs", options.covers, product.customisation.coverDesigns, (value) => custom("coverDesigns", value))}{references("Add-ons", options.addOns, product.addOns, (value) => update("addOns", value))}</div></Panel></>}
            {step === 3 && <><Rows title="Specifications" subtitle="Flexible details such as paper weight and dimensions." value={product.specs} onChange={(value) => update("specs", value)} columns={[["label", "Label"], ["value", "Value"]]} defaults={{ label: "", value: "" }} /><Panel title="Product page & visibility" subtitle="Finish the details and choose where this product appears."><div className="grid gap-3"><label className="grid gap-1.5">What’s included (one item per line)<textarea rows={3} className={control} value={product.included.join("\n")} onChange={(e) => update("included", e.target.value.split("\n"))} /></label><Field label="Processing days" type="number" min={0} step={1} required value={product.processingDays} onChange={(value) => update("processingDays", value)} /><Field label="Tags (comma-separated)" value={product.tags.join(",")} onChange={(value) => update("tags", value.split(","))} /><Toggle label="Active — available for display in the shop" checked={product.isActive} onChange={(value) => update("isActive", value)} /><Toggle label="Featured product" checked={product.isFeatured} onChange={(value) => update("isFeatured", value)} /><Toggle label="Show as new" checked={product.isNew} onChange={(value) => update("isNew", value)} /></div></Panel></>}
            {step === 4 && <Panel title="Ready for a final look?" subtitle="Review your product before saving it."><dl className="grid gap-3">{Object.entries({ Name: product.name, Slug: product.slug, Type: product.type, Category: options.categories.find((row) => row._id === product.category)?.name || "Not selected", Price: product.quoteOnly ? "Request a quote" : `LKR ${product.basePrice}`, Visibility: product.isActive ? "Active" : "Inactive", Layouts: product.layouts.length, "Inner page choices": product.innerPages.length, "Cover types": product.coverTypes.join(", "), Bindings: product.bindings.join(", "), "Own design": product.customisation.allowOwnDesign ? "Allowed" : "Disabled", Personalisation: product.customisation.allowPersonalisation ? "Allowed" : "Disabled", "Cover designs": product.customisation.coverDesigns.length, "Add-ons": product.addOns.length, Specifications: product.specs.length, "Processing days": product.processingDays }).map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-neutral-500">{label}</dt><dd className="max-w-[65%] break-words text-right">{value}</dd></div>)}</dl><p className="mt-4 whitespace-pre-wrap text-neutral-500">{product.description || "No description added."}</p></Panel>}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-sm bg-white p-3"><button type="button" className={button} disabled={step === 0 || saving} onClick={() => go(step - 1)}><ArrowLeft size={14} />Back</button><span className="text-neutral-500">{step + 1} of 5</span><button type="submit" disabled={saving || saved || loading || Boolean(optionError)} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>{saving ? "Saving…" : saved ? "Created" : step === 4 ? "Create product" : "Continue"}{step < 4 && <ArrowRight size={14} />}</button></div>
      </div>
      <aside className="grid min-w-0 gap-1 min-[1100px]:sticky min-[1100px]:top-2">
        <Panel title="Product media" subtitle="The first image is the cover image."><div className="relative grid aspect-square place-items-center overflow-hidden rounded-sm bg-neutral-50"><MediaPreview key={product.images[0]?.url || "empty"} url={product.images[0]?.url} alt={product.images[0]?.alt || product.name || "Product preview"} /></div><p className="mt-3 text-neutral-500">Use an HTTPS image URL from your media library. File uploads are not connected yet.</p></Panel>
        <Rows title="Images" subtitle="Add image URLs and accessible descriptions." value={product.images} onChange={(value) => update("images", value)} columns={[["url", "Image URL", "url"], ["alt", "Alternative text"]]} defaults={{ url: "", alt: "" }} />
      </aside>
    </div>
  </form>;
}
