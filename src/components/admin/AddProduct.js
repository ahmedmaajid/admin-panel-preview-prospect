"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Plus, Trash2 } from "lucide-react";
import { deleteProductDraft, loadProductDraft, saveProductDraft } from "@/lib/product-draft";
import { adminFetch } from "@/lib/admin-fetch";
import AlertPopup from "@/components/ui/AlertPopup";
import { cloudinaryImageDelivery, isCloudinaryImage } from "@/lib/cloudinary-image";

const steps = ["Overview", "Pricing & options", "Customisation", "Page details", "Review"];
const letteringMethodOptions = [{ value: "gold-foil", label: "Gold Foil" }, { value: "debossing", label: "Debossing" }];
const placements = [{ value: "top-left", label: "Top left", dot: "top-2 left-2" }, { value: "top-centre", label: "Top centre", dot: "top-2 left-1/2 -translate-x-1/2" }, { value: "top-right", label: "Top right", dot: "top-2 right-2" }, { value: "bottom-left", label: "Bottom left", dot: "bottom-2 left-2" }, { value: "bottom-centre", label: "Bottom centre", dot: "bottom-2 left-1/2 -translate-x-1/2" }, { value: "bottom-right", label: "Bottom right", dot: "right-2 bottom-2" }];
const control = "min-h-9 w-full min-w-0 rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
const button = "inline-flex min-h-9 items-center justify-center gap-2 rounded-sm bg-neutral-100 px-3 text-sm transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-40";
const primaryButton = "inline-flex min-h-9 items-center justify-center gap-2 rounded-sm bg-blue-600 px-3 text-sm text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";
const blank = () => ({ name: "", slug: "", sku: "", type: "planner", category: "", shortDescription: "", description: "", images: [], plannerCard: { enabled: false, order: 100, title: "", shortTitle: "", caption: "", image: "" }, basePrice: "", quoteOnly: false, acceptingOrders: true, layouts: [], coverTypes: ["hardcover", "softcover"], bindings: [], spiralColours: [], paperOptions: [], finishOptions: [], optionGroups: [], innerPages: [], customisation: { coverDesigns: [], allowOwnDesign: true, ownDesignPrice: 0, allowPersonalisation: false, personalisationPrice: 0, maxNameLength: 20, initialsOnly: false, letteringMethods: [], placements: [], fontIds: [] }, addOns: [], specs: [], included: [], processingDays: 3, isActive: false, isFeatured: false, isNew: false, tags: [] });
const split = (value) => value.split(",").map((part) => part.trim()).filter(Boolean);
const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function uploadImageFile(file, signatureEndpoint) {
  const signatureResponse = await adminFetch(signatureEndpoint, { method: "POST" });
  const signed = await signatureResponse.json().catch(() => ({}));
  if (!signatureResponse.ok) throw new Error(signed.message || "Unable to prepare the image upload.");
  if (!signed.upload?.url || !signed.upload?.apiKey || !signed.upload?.signature) throw new Error("The image upload could not be prepared.");
  const body = new FormData();
  body.set("file", file);
  body.set("api_key", signed.upload.apiKey);
  body.set("timestamp", signed.upload.timestamp);
  body.set("folder", signed.upload.folder);
  body.set("allowed_formats", signed.upload.allowedFormats);
  body.set("signature", signed.upload.signature);
  const response = await fetch(signed.upload.url, { method: "POST", body });
  const uploaded = await response.json().catch(() => ({}));
  if (!response.ok || typeof uploaded.secure_url !== "string") throw new Error("Cloudinary could not upload this image. Please retry.");
  return uploaded.secure_url;
}

function MediaPreview({ url, alt }) {
  const [failed, setFailed] = useState(false);
  let valid = false;
  try { valid = new URL(url).protocol === "https:"; } catch {}
  if (!valid || failed) return <div className="grid justify-items-center gap-2 p-4 text-center text-neutral-400"><ImagePlus size={32} strokeWidth={1} /><span>{failed ? "Image unavailable." : "Add a product image below"}</span></div>;
  return <Image src={cloudinaryImageDelivery(url, 1200)} alt={alt} fill unoptimized className="object-contain p-4" onError={() => setFailed(true)} />;
}

function Field({ label, value, onChange, type = "text", ...props }) {
  return <label className="grid min-w-0 gap-1.5 text-sm"><span>{label}</span><input className={control} type={type} value={value ?? ""} onChange={(event) => onChange(type === "number" ? (event.target.value === "" ? "" : Number(event.target.value)) : event.target.value)} {...props} /></label>;
}
function Toggle({ label, checked, onChange }) {
  return <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-blue-600" checked={checked} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
}
function ChoiceChip({ label, checked, onChange }) {
  return <label className="cursor-pointer"><input type="checkbox" className="peer sr-only" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span className="inline-flex min-h-8 items-center gap-1.5 rounded-sm bg-neutral-100 px-3 text-sm text-neutral-700 transition-colors hover:bg-neutral-200 peer-checked:bg-blue-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600">{checked && <Check size={13} />}{label}</span></label>;
}
function PlacementChip({ option, checked, onChange }) {
  return <label className="cursor-pointer"><input type="checkbox" className="peer sr-only" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span className="relative flex size-16 items-center justify-center rounded-sm bg-neutral-100 p-1 text-center text-xs leading-4 text-neutral-600 transition-colors hover:bg-neutral-200 peer-checked:bg-blue-600 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600"><span className={`absolute size-1.5 rounded-full ${option.dot} ${checked ? "bg-white" : "bg-blue-500"}`} />{option.label}</span></label>;
}
function Panel({ title, subtitle, children }) {
  return <section className="rounded-sm bg-white p-4"><h2 className="text-base font-medium">{title}</h2><p className="mt-1 mb-4 text-sm text-neutral-500">{subtitle}</p>{children}</section>;
}
function Rows({ title, subtitle, value, onChange, columns, defaults }) {
  return <Panel title={title} subtitle={subtitle}><div className="grid gap-3">{value.map((row, index) => <div key={index} className="grid gap-2 bg-neutral-50 p-3">
    <div className="flex items-center justify-between"><span className="text-sm text-neutral-500">{title} {index + 1}</span><button type="button" className={button} aria-label={`Remove ${title.toLowerCase()} ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}><Trash2 size={14} /></button></div>
    <div className="grid gap-3 min-[900px]:grid-cols-2">{columns.map(([key, label, type, placeholder]) => <Field key={key} label={label} type={type} value={row[key]} placeholder={placeholder} required={key === "label" || key === "value" || key === "url"} min={type === "number" ? 0 : undefined} step={type === "number" ? "any" : undefined} onChange={(next) => onChange(value.map((item, i) => i === index ? { ...item, [key]: next } : item))} />)}</div>
  </div>)}<button type="button" className={`${button} justify-self-start`} onClick={() => onChange([...value, { ...defaults }])}><Plus size={14} />Add {title.toLowerCase()}</button></div></Panel>;
}
function InnerPageRows({ value, previews, onChange, onAdd, onRemove, onSelect }) {
  return <Panel title="Inner pages" subtitle="For notebooks, each row becomes a Shop Notebooks card and a choice in the customiser. Dragging is not needed; cards appear in this order."><div className="grid gap-3">{value.map((row, index) => <div key={index} className="grid gap-2 bg-neutral-50 p-3">
    <div className="flex items-center justify-between"><span className="text-neutral-500">Inner pages {index + 1}</span><button type="button" className={button} aria-label={`Remove inner pages ${index + 1}`} onClick={() => onRemove(index)}><Trash2 size={14} /></button></div>
    <div className="grid gap-3 min-[900px]:grid-cols-2"><Field label="Label" value={row.label} placeholder="Ruled pages" required onChange={(next) => onChange(index, "label", next)} /><Field label="Value" value={row.value} placeholder="ruled" required onChange={(next) => onChange(index, "value", next)} /><Field label="Additional price" type="number" min={0} step="any" value={row.priceAdd} placeholder="250" onChange={(next) => onChange(index, "priceAdd", next)} /><div className="grid gap-1.5"><span>Preview image · also shown on the shop card</span><div className="relative grid h-28 place-items-center overflow-hidden rounded-sm bg-white">{previews[index] || row.image ? <Image src={cloudinaryImageDelivery(previews[index] || row.image, 320)} alt={`${row.label || `Inner page ${index + 1}`} preview`} fill unoptimized sizes="320px" className="object-contain p-2" /> : <ImagePlus size={24} className="text-neutral-300" />}</div><label className={`${button} cursor-pointer justify-self-start`}>{previews[index] || row.image ? "Replace image" : "Choose image"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => onSelect(index, event)} /></label><span className="text-neutral-500">JPEG, PNG or WebP, up to 5 MB.</span></div></div>
    <label className="grid gap-1.5 text-sm"><span>Page-style description · shown on the shop card and its detail page</span><textarea rows={2} maxLength={400} value={row.description || ""} placeholder="What makes this page style useful?" onChange={(event) => onChange(index, "description", event.target.value)} className={control} /></label>
  </div>)}<button type="button" className={`${button} justify-self-start`} onClick={onAdd}><Plus size={14} />Add inner pages</button></div></Panel>;
}
function ProductImageRows({ value, previews, onChange, onAdd, onRemove, onSelect }) {
  return <Panel title="Product images" subtitle="The first image becomes the main product image."><div className="grid gap-3">{value.map((row, index) => <div key={index} className="grid gap-2 bg-neutral-50 p-3">
    <div className="flex items-center justify-between"><span className="text-neutral-500">Image {index + 1}{index === 0 ? " · Main" : ""}</span><button type="button" className={button} aria-label={`Remove product image ${index + 1}`} onClick={() => onRemove(index)}><Trash2 size={14} /></button></div>
    <div className="relative grid h-36 place-items-center overflow-hidden rounded-sm bg-white">{previews[index] || row.url ? <Image src={cloudinaryImageDelivery(previews[index] || row.url, 320)} alt={row.alt || `Product image ${index + 1}`} fill unoptimized sizes="320px" className="object-contain p-2" /> : <ImagePlus size={28} className="text-neutral-300" />}</div>
    <label className={`${button} cursor-pointer justify-self-start`}>{previews[index] || row.url ? "Replace image" : "Choose image"}<input type="file" accept="image/jpeg,image/png,image/webp" required={!row.url && !previews[index]} className="sr-only" onChange={(event) => onSelect(index, event)} /></label>
    <Field label="Alternative text" value={row.alt} maxLength={300} placeholder="Blue weekly planner shown from the front" onChange={(next) => onChange(index, "alt", next)} />
  </div>)}<button type="button" className={`${button} justify-self-start`} onClick={onAdd}><Plus size={14} />Add image</button><p className="text-neutral-500">JPEG, PNG or WebP, up to 5 MB each. Images upload when you save the product.</p></div></Panel>;
}

function OptionGroupRows({ value = [], onChange, imagePreviews = {}, onImageSelect }) {
  const updateGroup = (index, patch) => onChange(value.map((group, i) => i === index ? { ...group, ...patch } : group));
  const updateChoice = (groupIndex, choiceIndex, patch) => onChange(value.map((group, i) => i !== groupIndex ? group : ({ ...group, options: group.options.map((choice, j) => j === choiceIndex ? { ...choice, ...patch } : choice) })));
  return <Panel title="Flexible option groups" subtitle="Add choices customers can select when they customise this product. Any extra prices are added per item.">
    <div className="grid gap-4">{value.map((group, gi) => <section key={`option-group-${gi}`} className="grid gap-3 rounded-md border border-neutral-200 bg-neutral-50 p-4 shadow-sm">
      <div className="flex items-center justify-between"><strong className="text-sm">Group {gi + 1}</strong><div className="flex gap-2"><button type="button" disabled={gi === 0} className={button} aria-label="Move group up" onClick={() => { const next = [...value]; [next[gi - 1], next[gi]] = [next[gi], next[gi - 1]]; onChange(next); }}>↑</button><button type="button" disabled={gi === value.length - 1} className={button} aria-label="Move group down" onClick={() => { const next = [...value]; [next[gi + 1], next[gi]] = [next[gi], next[gi + 1]]; onChange(next); }}>↓</button><button type="button" className={button} onClick={() => onChange(value.filter((_, i) => i !== gi))}><Trash2 size={14} />Remove</button></div></div>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Group name" required value={group.name} onChange={(name) => updateGroup(gi, { name, key: slugify(name) })} /><label className="grid gap-1.5 text-sm">Display style<select className={control} value={group.displayType} onChange={(e) => updateGroup(gi, { displayType: e.target.value })}>{[["buttons", "Buttons"], ["swatches", "Colour swatches"], ["cards", "Cards"], ["dropdown", "Dropdown"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="grid gap-1.5 text-sm">Selection<select className={control} value={group.selectionMode} onChange={(e) => updateGroup(gi, { selectionMode: e.target.value })}><option value="single">Choose one</option><option value="multiple">Choose multiple</option></select></label><Toggle label="Customer must choose" checked={group.required} onChange={(required) => updateGroup(gi, { required })} /><Toggle label="Track stock for selections in this group" checked={group.tracksStock || false} onChange={(tracksStock) => updateGroup(gi, { tracksStock })} /></div>
      <div className="grid gap-3">{group.options.map((choice, ci) => <div key={`option-choice-${ci}`} className="grid gap-2 rounded-md border border-neutral-200 bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-between"><span className="text-xs text-neutral-500">Choice {ci + 1}</span><div className="flex gap-2"><button type="button" disabled={ci === 0} className={button} onClick={() => { const options = [...group.options]; [options[ci - 1], options[ci]] = [options[ci], options[ci - 1]]; updateGroup(gi, { options }); }}>↑</button><button type="button" disabled={ci === group.options.length - 1} className={button} onClick={() => { const options = [...group.options]; [options[ci + 1], options[ci]] = [options[ci], options[ci + 1]]; updateGroup(gi, { options }); }}>↓</button><button type="button" className={button} onClick={() => updateGroup(gi, { options: group.options.filter((_, j) => j !== ci) })}><Trash2 size={14} /></button></div></div>
        <div className="grid gap-2 sm:grid-cols-2"><Field label="Name" required value={choice.name} onChange={(name) => updateChoice(gi, ci, { name, key: slugify(name) })} /><Field label="Additional price (LKR)" type="number" min={0} step="any" value={choice.priceAdd} onChange={(priceAdd) => updateChoice(gi, ci, { priceAdd })} /><div className="grid gap-2"><span className="text-sm">Choice image</span><div className="relative grid h-28 w-28 place-items-center overflow-hidden rounded-sm bg-white">{imagePreviews[choice.clientId] || choice.image ? <Image src={imagePreviews[choice.clientId] || choice.image} alt={`${choice.name || "Choice"} preview`} fill unoptimized sizes="112px" className="object-contain p-2" /> : <ImagePlus size={24} className="text-neutral-300" />}</div><label className={`${button} cursor-pointer justify-self-start`}>{imagePreviews[choice.clientId] || choice.image ? "Replace image" : "Upload image"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => onImageSelect(choice.clientId, event)} /></label><span className="text-xs text-neutral-500">JPEG, PNG or WebP, up to 5 MB.</span><span className="text-xs text-neutral-500">For the live preview, use a clear portrait cover image with the same shape as your other planner covers.</span></div><Field label="Swatch colour (hex, optional)" value={choice.hex} placeholder="#aabbcc" onChange={(hex) => updateChoice(gi, ci, { hex })} /></div><label className="grid gap-1.5 text-sm">Description<textarea rows={2} maxLength={400} className={control} value={choice.description} onChange={(e) => updateChoice(gi, ci, { description: e.target.value })} /></label><Toggle label="Track stock for this choice" checked={choice.tracksStock || false} onChange={(tracksStock) => updateChoice(gi, ci, { tracksStock })} />{choice.tracksStock && <div><Field label="Starting stock quantity" type="number" min={0} step={1} value={choice.stockQuantity ?? 0} onChange={(stockQuantity) => updateChoice(gi, ci, { stockQuantity })} /><p className="mt-1 text-xs text-neutral-600">Stock goes down after payment is confirmed. You can update the quantity here when stock changes.</p></div>}
      </div>)}<button type="button" className={`${button} justify-self-start`} onClick={() => updateGroup(gi, { options: [...group.options, { clientId: crypto.randomUUID(), key: "", name: "", image: "", description: "", priceAdd: 0, order: group.options.length, isActive: true }] })}><Plus size={14} />Add choice</button></div>
    </section>)}<button type="button" className={`${button} justify-self-start`} onClick={() => onChange([...value, { key: "", name: "", required: false, selectionMode: "single", displayType: "buttons", order: value.length, options: [] }])}><Plus size={14} />Add option group</button></div>
  </Panel>;
}

function PlannerCardFields({ card, preview, fallbackImage, onChange, onSelect, onClear }) {
  const image = preview || card.image || fallbackImage;
  return <Panel title="Planner shop card" subtitle="Choose whether this product appears as a layout in the guided planner shop. The remaining fields customize that card.">
    <div className="grid gap-4">
      <Toggle label="Show this product as a layout in Shop Planners" checked={card.enabled} onChange={(value) => onChange("enabled", value)} />
      {card.enabled && <>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Display order" type="number" min={0} step={1} value={card.order} onChange={(value) => onChange("order", value)} />
          <Field label="Card title" value={card.title} maxLength={100} placeholder="Uses the product name if blank" onChange={(value) => onChange("title", value)} />
          <Field label="Short title" value={card.shortTitle} maxLength={100} placeholder="Optional, for a long diary name" onChange={(value) => onChange("shortTitle", value)} />
        </div>
        <label className="grid gap-1.5 text-sm"><span>Card caption</span><textarea rows={2} maxLength={400} value={card.caption} placeholder="A short line explaining this planner layout" onChange={(event) => onChange("caption", event.target.value)} className={control} /></label>
        <div className="grid gap-2 text-sm"><span>Card image</span><div className="relative grid aspect-[4/3] max-w-72 place-items-center overflow-hidden bg-neutral-50">{image ? <Image src={cloudinaryImageDelivery(image, 320)} alt="Planner card preview" fill unoptimized sizes="320px" className="object-contain p-2" /> : <ImagePlus size={28} className="text-neutral-300" />}</div><div className="flex flex-wrap gap-2"><label className={`${button} cursor-pointer`}>{card.image || preview ? "Replace card image" : "Choose card image"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onSelect} /></label>{(card.image || preview) && <button type="button" className={button} onClick={onClear}>Use main product image</button>}</div><p className="text-neutral-500">JPEG, PNG or WebP, up to 5 MB. If no card image is set, the main product image appears.</p></div>
      </>}
    </div>
  </Panel>;
}

export default function AddProduct({ editId = null, onDone }) {
  const [product, setProduct] = useState(blank);
  const [originalName, setOriginalName] = useState("");
  const [customSlug, setCustomSlug] = useState(false);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [options, setOptions] = useState({ categories: [], covers: [], addOns: [], fonts: [], bindingPricing: { bindings: [], spiralColours: [] } });
  const [optionError, setOptionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [cacheEventId, setCacheEventId] = useState("");
  const [retryingCache, setRetryingCache] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drafting, setDrafting] = useState("");
  const [saved, setSaved] = useState(false);
  const [productImageFiles, setProductImageFiles] = useState([]);
  const [productImagePreviews, setProductImagePreviews] = useState([]);
  const [innerPageFiles, setInnerPageFiles] = useState([]);
  const [innerPagePreviews, setInnerPagePreviews] = useState([]);
  const [plannerCardFile, setPlannerCardFile] = useState(null);
  const [plannerCardPreview, setPlannerCardPreview] = useState("");
  const [optionImageFiles, setOptionImageFiles] = useState({});
  const [optionImagePreviews, setOptionImagePreviews] = useState({});
  const [reload, setReload] = useState(0);
  const [editLoading, setEditLoading] = useState(Boolean(editId));
  const [editError, setEditError] = useState("");
  const [successPopup, setSuccessPopup] = useState("");
  const form = useRef(null);
  const heading = useRef(null);
  const touch = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    adminFetch(`/api/admin/products${editId ? "?includeInactive=1" : ""}`, { signal: controller.signal }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setOptions(data); setOptionError("");
      if (!editId) setProduct((current) => ({ ...current, bindings: current.bindings.filter((value) => data.bindingPricing.bindings.some((item) => item.value === value && item.active)), spiralColours: current.spiralColours.filter((value) => data.bindingPricing.spiralColours.some((item) => item.value === value && item.active)) }));
    }).catch((error) => { if (error.name !== "AbortError") setOptionError(error.message || "Unable to load options."); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload, editId]);

  useEffect(() => {
    if (!editId) return;
    const controller = new AbortController();
    adminFetch(`/api/admin/products/${editId}`, { signal: controller.signal }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to load this product.");
      const value = data.product;
      setProduct({ ...blank(), ...value, optionGroups: (value.optionGroups || []).map((group) => ({ ...group, options: (group.options || []).map((choice) => ({ ...choice, clientId: crypto.randomUUID() })) })), plannerCard: { ...blank().plannerCard, ...value.plannerCard }, customisation: { ...blank().customisation, ...value.customisation } });
      setOriginalName(value.name || "");
      setCustomSlug(true);
      setEditError("");
    }).catch((error) => { if (!controller.signal.aborted) setEditError(error.message || "Unable to load this product."); })
      .finally(() => { if (!controller.signal.aborted) setEditLoading(false); });
    return () => controller.abort();
  }, [editId, reload]);

  function update(key, value) {
    setProduct((current) => ({ ...current, [key]: value, ...(key === "name" && !customSlug ? { slug: slugify(value) } : {}) }));
    setSaved(false); setMessage("");
  }
  function custom(key, value) { update("customisation", { ...product.customisation, [key]: value }); }
  function selectOptionImage(clientId, event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) { setMessage("Choose a JPEG, PNG or WebP image up to 5 MB."); return; }
    setMessage("");
    setOptionImageFiles((current) => ({ ...current, [clientId]: file }));
    setOptionImagePreviews((current) => { if (current[clientId]) URL.revokeObjectURL(current[clientId]); return { ...current, [clientId]: URL.createObjectURL(file) }; });
  }
  function addProductImage() {
    update("images", [...product.images, { url: "", alt: "" }]);
    setProductImageFiles((current) => [...current, null]);
    setProductImagePreviews((current) => [...current, ""]);
  }
  function changeProductImage(index, key, value) { update("images", product.images.map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row)); }
  function removeProductImage(index) {
    if (productImagePreviews[index]) URL.revokeObjectURL(productImagePreviews[index]);
    update("images", product.images.filter((_, rowIndex) => rowIndex !== index));
    setProductImageFiles((current) => current.filter((_, rowIndex) => rowIndex !== index));
    setProductImagePreviews((current) => current.filter((_, rowIndex) => rowIndex !== index));
  }
  function selectProductImage(index, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size <= 0 || file.size > 5 * 1024 * 1024) { setMessage("Choose a JPEG, PNG, or WebP image smaller than 5 MB."); return; }
    if (productImagePreviews[index]) URL.revokeObjectURL(productImagePreviews[index]);
    const preview = URL.createObjectURL(file);
    setProductImageFiles((current) => product.images.map((_, rowIndex) => rowIndex === index ? file : current[rowIndex] || null));
    setProductImagePreviews((current) => product.images.map((_, rowIndex) => rowIndex === index ? preview : current[rowIndex] || ""));
    changeProductImage(index, "url", "");
  }
  function addInnerPage() {
    update("innerPages", [...product.innerPages, { label: "", value: "", priceAdd: "", image: "", description: "" }]);
    setInnerPageFiles((current) => [...current, null]);
    setInnerPagePreviews((current) => [...current, ""]);
  }
  function changeInnerPage(index, key, value) { update("innerPages", product.innerPages.map((row, rowIndex) => rowIndex === index ? { ...row, [key]: value } : row)); }
  function removeInnerPage(index) {
    if (innerPagePreviews[index]) URL.revokeObjectURL(innerPagePreviews[index]);
    update("innerPages", product.innerPages.filter((_, rowIndex) => rowIndex !== index));
    setInnerPageFiles((current) => current.filter((_, rowIndex) => rowIndex !== index));
    setInnerPagePreviews((current) => current.filter((_, rowIndex) => rowIndex !== index));
  }
  function selectInnerPageImage(index, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size <= 0 || file.size > 5 * 1024 * 1024) { setMessage("Choose a JPEG, PNG, or WebP image smaller than 5 MB."); return; }
    if (innerPagePreviews[index]) URL.revokeObjectURL(innerPagePreviews[index]);
    const preview = URL.createObjectURL(file);
    setInnerPageFiles((current) => product.innerPages.map((_, rowIndex) => rowIndex === index ? file : current[rowIndex] || null));
    setInnerPagePreviews((current) => product.innerPages.map((_, rowIndex) => rowIndex === index ? preview : current[rowIndex] || ""));
    changeInnerPage(index, "image", "");
  }
  function changePlannerCard(key, value) { update("plannerCard", { ...product.plannerCard, [key]: value }); }
  function selectPlannerCardImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size <= 0 || file.size > 5 * 1024 * 1024) { setMessage("Choose a JPEG, PNG, or WebP image smaller than 5 MB."); return; }
    if (plannerCardPreview) URL.revokeObjectURL(plannerCardPreview);
    setPlannerCardFile(file);
    setPlannerCardPreview(URL.createObjectURL(file));
    changePlannerCard("image", "");
  }
  function clearPlannerCardImage() {
    if (plannerCardPreview) URL.revokeObjectURL(plannerCardPreview);
    setPlannerCardFile(null); setPlannerCardPreview("");
    changePlannerCard("image", "");
  }
  function go(next) {
    if (saving || next < 0 || next >= steps.length || next === step) return;
    if (next > step && !form.current.reportValidity()) return;
    if (next > step && (!product.name.trim() || !product.slug || !product.category)) { setMessage("Complete the name, slug and category first."); setStep(0); return; }
    setDirection(next > step ? 1 : -1); setStep(next); setMessage("");
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  async function draft() {
    if (drafting) return;
    setDrafting("save");
    try {
      await saveProductDraft({ product, productImageFiles, innerPageFiles, plannerCardFile });
      localStorage.removeItem("colourpress-product-draft");
      setMessage("Draft saved on this browser, including selected images.");
    } catch {
      try {
        localStorage.setItem("colourpress-product-draft", JSON.stringify(product));
        setMessage("Draft saved, but this browser could not keep the selected image files.");
      } catch {
        setMessage("This browser could not save the draft.");
      }
    } finally {
      setDrafting("");
    }
  }
  async function restore() {
    if (drafting) return;
    setDrafting("restore");
    try {
      let savedDraft = null;
      try { savedDraft = await loadProductDraft(); } catch {}
      if (!savedDraft) {
        const oldDraft = localStorage.getItem("colourpress-product-draft");
        if (oldDraft) savedDraft = { product: JSON.parse(oldDraft) };
      }
      if (!savedDraft) { setMessage("No saved draft on this browser."); return; }

      const value = savedDraft.product;
      if (!value || typeof value.name !== "string" || !Array.isArray(value.images)) throw new Error();
      const restoredProduct = {
        ...blank(),
        ...value,
        innerPages: Array.isArray(value.innerPages) ? value.innerPages : [],
        plannerCard: { ...blank().plannerCard, ...value.plannerCard },
        customisation: { ...blank().customisation, ...value.customisation },
      };
      innerPagePreviews.forEach((preview) => { if (preview) URL.revokeObjectURL(preview); });
      productImagePreviews.forEach((preview) => { if (preview) URL.revokeObjectURL(preview); });
      if (plannerCardPreview) URL.revokeObjectURL(plannerCardPreview);

      const restoredProductFiles = restoredProduct.images.map((_, index) => savedDraft.productImageFiles?.[index] instanceof Blob ? savedDraft.productImageFiles[index] : null);
      const restoredInnerPageFiles = restoredProduct.innerPages.map((_, index) => savedDraft.innerPageFiles?.[index] instanceof Blob ? savedDraft.innerPageFiles[index] : null);
      setProductImageFiles(restoredProductFiles);
      setProductImagePreviews(restoredProductFiles.map((file) => file ? URL.createObjectURL(file) : ""));
      setInnerPageFiles(restoredInnerPageFiles);
      setInnerPagePreviews(restoredInnerPageFiles.map((file) => file ? URL.createObjectURL(file) : ""));
      const restoredCardFile = savedDraft.plannerCardFile instanceof Blob ? savedDraft.plannerCardFile : null;
      setPlannerCardFile(restoredCardFile);
      setPlannerCardPreview(restoredCardFile ? URL.createObjectURL(restoredCardFile) : "");
      setProduct(restoredProduct); setCustomSlug(Boolean(value.slug && value.slug !== slugify(value.name))); setStep(0); setSaved(false); setMessage("Draft restored.");
    } catch { setMessage("Unable to restore this draft."); }
    finally { setDrafting(""); }
  }
  async function submit(event) {
    event.preventDefault();
    if (step < 4) { go(step + 1); return; }
    if (saving || saved) return;
    setSaving(true); setMessage("");
    try {
      const [uploadedProductImages, uploadedInnerPageImages, uploadedPlannerCardImage, uploadedOptionImages] = await Promise.all([
        Promise.all(productImageFiles.map((file) => file ? uploadImageFile(file, "/api/admin/uploads/product-image") : null)),
        Promise.all(innerPageFiles.map((file) => file ? uploadImageFile(file, "/api/admin/uploads/inner-page-image") : null)),
        plannerCardFile ? uploadImageFile(plannerCardFile, "/api/admin/uploads/product-image") : Promise.resolve(null),
        Promise.all(Object.entries(optionImageFiles).map(async ([clientId, file]) => [clientId, await uploadImageFile(file, "/api/admin/uploads/product-image")])),
      ]);
      const optionImageUrls = Object.fromEntries(uploadedOptionImages);
      const resolvedOptionGroups = (product.optionGroups || []).map((group) => ({ ...group, options: (group.options || []).map((choice) => ({ ...choice, image: optionImageUrls[choice.clientId] || choice.image || "" })) }));
      const resolvedImages = product.images.map((row, index) => ({ ...row, url: uploadedProductImages[index] || row.url || "" }));
      const resolvedInnerPages = product.innerPages.map((row, index) => ({ ...row, image: uploadedInnerPageImages[index] || row.image || "" }));
      const resolvedPlannerCard = { ...product.plannerCard, image: uploadedPlannerCardImage || product.plannerCard.image || "" };
      if (productImageFiles.some(Boolean)) {
        setProduct((current) => ({ ...current, images: resolvedImages }));
        productImagePreviews.forEach((preview) => { if (preview) URL.revokeObjectURL(preview); });
        setProductImageFiles([]); setProductImagePreviews([]);
      }
      if (innerPageFiles.some(Boolean)) {
        setProduct((current) => ({ ...current, innerPages: resolvedInnerPages }));
        innerPagePreviews.forEach((preview) => { if (preview) URL.revokeObjectURL(preview); });
        setInnerPageFiles([]); setInnerPagePreviews([]);
      }
      if (plannerCardFile) {
        setProduct((current) => ({ ...current, plannerCard: resolvedPlannerCard }));
        if (plannerCardPreview) URL.revokeObjectURL(plannerCardPreview);
        setPlannerCardFile(null); setPlannerCardPreview("");
      }
      Object.values(optionImagePreviews).forEach((preview) => URL.revokeObjectURL(preview));
      setOptionImageFiles({}); setOptionImagePreviews({});
      const payload = { ...product, optionGroups: resolvedOptionGroups, paperOptions: (product.paperOptions || []).map(value => value.trim()).filter(Boolean), finishOptions: (product.finishOptions || []).map(value => value.trim()).filter(Boolean), images: resolvedImages, innerPages: resolvedInnerPages, plannerCard: resolvedPlannerCard, tags: split(product.tags.join(",")), included: product.included.map((value) => value.trim()).filter(Boolean), customisation: { ...product.customisation, placements: split(product.customisation.placements.join(",")) } };
      const response = await adminFetch(editId ? `/api/admin/products/${editId}` : "/api/admin/products", { method: editId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      if (editId) setProduct((current) => ({ ...current, updatedAt: data.product.updatedAt }));
      if (!editId) {
        await deleteProductDraft().catch(() => {});
        localStorage.removeItem("colourpress-product-draft");
      }
      setSaved(true);
      setCacheEventId(data.cacheInvalidation?.status === "pending" ? data.cacheInvalidation.eventId : "");
      if (editId) {
        setMessage("");
        setSuccessPopup(`${data.product.name} has been updated.`);
      } else {
        setMessage(`${data.product.name} was created${data.product.isActive ? " and marked active" : " as an inactive product"}.${data.cacheInvalidation?.status === "pending" ? " Cache refresh is pending." : ""}`);
      }
    } catch (error) { setMessage(error.message || "Unable to save. Please retry."); }
    finally { setSaving(false); }
  }
  async function retryCacheRefresh() {
    setRetryingCache(true);
    try {
      const response = await adminFetch("/api/admin/cache-invalidation/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId: cacheEventId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to retry cache refresh.");
      setMessage(data.status === "complete" ? "Cache refresh complete." : data.message || "Cache refresh is still pending.");
      if (data.status === "complete") setCacheEventId("");
    } catch (error) { setMessage(error.message || "Unable to retry cache refresh."); }
    finally { setRetryingCache(false); }
  }
  const selection = (key, values) => <div className="flex flex-wrap gap-1">{values.map((option) => { const value = typeof option === "string" ? option : option.value; const label = typeof option === "string" ? option.replace(/(^|-)([a-z])/g, (_, space, letter) => `${space ? " " : ""}${letter.toUpperCase()}`) : option.label; return <ChoiceChip key={value} label={label} checked={product[key].includes(value)} onChange={(checked) => update(key, checked ? [...product[key], value] : product[key].filter((item) => item !== value))} />; })}</div>;
  const references = (label, rows, selected, onChange) => <div className="grid gap-1"><p className="text-sm font-medium">{label}</p>{rows.length ? rows.map((row) => <Toggle key={row._id} label={`${row.name}${row.isActive === false ? " (inactive)" : ""}`} checked={selected.includes(row._id)} onChange={(checked) => onChange(checked ? [...selected, row._id] : selected.filter((id) => id !== row._id))} />) : <p className="text-sm text-neutral-500">No {label.toLowerCase()} available yet.</p>}</div>;
  const coverReferences = (rows, selected, onChange) => <div className="grid gap-1.5"><div className="flex items-center justify-between gap-3"><p className="text-sm font-medium">Cover designs</p><span className="text-neutral-500">{selected.length} selected</span></div>{rows.length ? <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-4">{rows.map((row) => {
    const checked = selected.includes(row._id);
    const preview = row.image?.url || row.thumbnail;
    return <label key={row._id} className="cursor-pointer"><input type="checkbox" className="peer sr-only" checked={checked} onChange={(event) => onChange(event.target.checked ? [...selected, row._id] : selected.filter((id) => id !== row._id))} /><span className="block rounded-sm bg-neutral-50 p-1.5 transition-colors hover:bg-neutral-100 peer-checked:bg-blue-50 peer-focus-visible:outline-2 peer-focus-visible:outline-blue-600"><span className="relative block aspect-[4/5] overflow-hidden bg-white">{preview ? <Image src={cloudinaryImageDelivery(preview, 160)} alt="" fill unoptimized={isCloudinaryImage(preview)} sizes="160px" className="object-contain p-1" /> : <span className="grid h-full place-items-center text-neutral-300"><ImagePlus size={22} /></span>}{checked && <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-blue-600 text-white"><Check size={12} /></span>}</span><span className="mt-1.5 block truncate text-sm">{row.name}</span><span className="block truncate text-xs text-neutral-500">{row.code || (Number(row.priceAdd) > 0 ? `+ Rs ${Number(row.priceAdd).toLocaleString("en-LK")}` : "Included")}</span></span></label>;
  })}</div> : <p className="text-sm text-neutral-500">No cover designs available yet. Add them from Products → Cover Designs.</p>}</div>;

  if (editLoading) return <p role="status" className="mt-1 rounded-sm bg-white p-4 text-neutral-500">Loading product…</p>;
  if (editError) return <div className="mt-1 rounded-sm bg-white p-4"><p role="alert">{editError}</p><button type="button" className={`${button} mt-3`} onClick={() => { setEditLoading(true); setReload((value) => value + 1); }}>Retry</button><button type="button" className={`${button} mt-3 ml-2`} onClick={onDone}>Back to products</button></div>;

  return <form ref={form} onSubmit={submit} className="mt-1 grid gap-1 font-montreal text-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-white p-3"><p className="text-neutral-500">{editId ? "Update this product, then review and save your changes." : "Create a product, one detail at a time."}</p>{editId ? <button type="button" className={button} onClick={onDone} disabled={saving}>Back to products</button> : <div className="flex gap-1"><button type="button" className={button} onClick={restore} disabled={saving || Boolean(drafting)}>{drafting === "restore" ? "Restoring…" : "Restore draft"}</button><button type="button" className={button} onClick={draft} disabled={saving || Boolean(drafting)}>{drafting === "save" ? "Saving…" : "Save local draft"}</button></div>}</div>
    {message && <div className={`rounded-sm p-3 ${cacheEventId ? "bg-amber-50 text-amber-900" : saved ? "bg-green-50 text-green-800" : "bg-blue-50 text-blue-800"}`}><p role="status">{message}</p>{cacheEventId && <button type="button" onClick={retryCacheRefresh} disabled={retryingCache} className="mt-2 rounded-sm bg-amber-200 px-3 py-1.5 text-sm disabled:opacity-50">{retryingCache ? "Refreshing…" : "Retry cache refresh"}</button>}</div>}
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
              <Field label="Product name" value={product.name} required maxLength={200} placeholder="2027 Colour Press Year Planner" onChange={(value) => update("name", value)} />
              {editId && product.name.trim() !== originalName.trim() && <div className="flex flex-wrap items-center gap-2 rounded-sm bg-blue-50 px-3 py-2 text-sm text-blue-900"><span>Hmm, the product name has changed. Would you like to update the URL slug too?</span><button type="button" className={button} onClick={() => { setCustomSlug(true); update("slug", slugify(product.name)); }}>Generate slug</button></div>}
              <div><Field label="URL slug" value={product.slug} required maxLength={200} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="2027-weekly-planner" onChange={(value) => { setCustomSlug(true); update("slug", value.toLowerCase()); }} /><p className="mt-1 text-sm text-neutral-500">{editId ? "Changing this updates the address; the previous address redirects automatically." : "Generated from the product name. You can edit it."}</p></div>
              <div><Field label="Product code / SKU" value={product.sku || ""} maxLength={80} placeholder="CP-DP-2027-001" onChange={(value) => update("sku", value)} /><p className="mt-1 text-sm text-neutral-500">Used in WhatsApp order messages. The URL slug is used until a code is entered.</p></div>
              <div className="grid gap-3 min-[600px]:grid-cols-2"><label className="grid gap-1.5">Product type<select className={control} value={product.type} onChange={(e) => update("type", e.target.value)}>{["planner", "notebook", "stationery", "gift-set", "corporate"].map((value) => <option key={value}>{value}</option>)}</select></label><label className="grid gap-1.5">Category<select className={control} value={product.category} required onChange={(e) => update("category", e.target.value)}><option value="">{loading ? "Loading…" : "Select category"}</option>{options.categories.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}</select></label></div>
              {!loading && !options.categories.length && <p className="text-neutral-500">Create a category in your catalogue before adding a product.</p>}
              <Field label="Short description" value={product.shortDescription} onChange={(value) => update("shortDescription", value)} maxLength={400} placeholder="A thoughtfully designed weekly planner for an organised 2027." />
              <label className="grid gap-1.5">Description<textarea rows={5} className={control} value={product.description} maxLength={10000} placeholder="Describe the materials, layout, finish and who this product is designed for." onChange={(e) => update("description", e.target.value)} /></label>
            </div></Panel>}
            {step === 1 && <><Panel title="Pricing" subtitle="All prices are in LKR."><div className="grid gap-3"><Field label="Base price" type="number" min={0} step={1} required value={product.basePrice} placeholder="3500" onChange={(value) => update("basePrice", value)} /><Toggle label="Quote only — customers request a price" checked={product.quoteOnly} onChange={(value) => update("quoteOnly", value)} /><label className="grid gap-1.5">Paper options (one per line)<textarea rows={2} className={control} value={(product.paperOptions || []).join("\n")} onChange={event => update("paperOptions", event.target.value.split("\n"))} /></label><label className="grid gap-1.5">Cover finishes (one per line)<textarea rows={2} className={control} value={(product.finishOptions || []).join("\n")} onChange={event => update("finishOptions", event.target.value.split("\n"))} /></label><p className="text-neutral-500">Cover types</p>{selection("coverTypes", ["hardcover", "softcover"])}<p className="text-neutral-500">Bindings</p>{selection("bindings", options.bindingPricing.bindings.filter((item) => item.active))}{product.bindings.includes("spiral") && <><p className="text-neutral-500">Spiral colours</p>{selection("spiralColours", options.bindingPricing.spiralColours.filter((item) => item.active))}</>}</div></Panel>
              <Rows title="Layouts" subtitle="Set a price for each cover type." value={product.layouts} onChange={(value) => update("layouts", value)} columns={[["label", "Label", "text", "Weekly planner"], ["value", "Value", "text", "weekly"], ["hardcoverPrice", "Hardcover price", "number", "4500"], ["softcoverPrice", "Softcover price", "number", "3500"]]} defaults={{ label: "", value: "", hardcoverPrice: "", softcoverPrice: "" }} />
              <InnerPageRows value={product.innerPages} previews={innerPagePreviews} onChange={changeInnerPage} onAdd={addInnerPage} onRemove={removeInnerPage} onSelect={selectInnerPageImage} /></>}
            {step === 2 && <><Panel title="Customisation" subtitle="Choose what customers can personalise."><div className="grid gap-3"><Toggle label="Allow customers to upload their own design" checked={product.customisation.allowOwnDesign} onChange={(value) => custom("allowOwnDesign", value)} /><Field label="Own design price" type="number" min={0} value={product.customisation.ownDesignPrice} onChange={(value) => custom("ownDesignPrice", value)} /><Toggle label="Allow personalisation" checked={product.customisation.allowPersonalisation} onChange={(value) => custom("allowPersonalisation", value)} /><div className="grid gap-3 min-[600px]:grid-cols-2"><Field label="Personalisation price" type="number" min={0} value={product.customisation.personalisationPrice} onChange={(value) => custom("personalisationPrice", value)} /><Field label="Maximum name length" type="number" min={1} step={1} required value={product.customisation.maxNameLength} onChange={(value) => custom("maxNameLength", value)} /></div><Toggle label="Initials only" checked={Boolean(product.customisation.initialsOnly)} onChange={(value) => custom("initialsOnly", value)} /><div className="grid gap-1.5"><p>Lettering methods</p><p className="text-sm text-neutral-500">Choose the methods customers can use. Leave empty to keep the existing lettering choices.</p><div className="flex flex-wrap gap-1">{letteringMethodOptions.map((option) => <ChoiceChip key={option.value} label={option.label} checked={(product.customisation.letteringMethods || []).includes(option.value)} onChange={(checked) => custom("letteringMethods", checked ? [...new Set([...(product.customisation.letteringMethods || []), option.value])] : (product.customisation.letteringMethods || []).filter((value) => value !== option.value))} />)}</div></div><div className="grid gap-1.5"><p>Personalisation placements</p><div className="flex flex-wrap gap-1">{placements.map((option) => <PlacementChip key={option.value} option={option} checked={product.customisation.placements.includes(option.value)} onChange={(checked) => custom("placements", checked ? [...product.customisation.placements, option.value] : product.customisation.placements.filter((value) => value !== option.value))} />)}</div></div></div></Panel><OptionGroupRows value={product.optionGroups || []} imagePreviews={optionImagePreviews} onImageSelect={selectOptionImage} onChange={(optionGroups) => update("optionGroups", optionGroups.map((group) => ({ ...group, options: group.options.map((choice) => ({ ...choice, clientId: choice.clientId || crypto.randomUUID() })) })))} /><Panel title="Designs & extras" subtitle="Select from your existing catalogue."><div className="grid gap-4"><p className="text-neutral-500">All active cover designs are shared across products. Add, edit or hide designs in Cover Designs.</p>{references("Add-ons", options.addOns.map((row) => ({ ...row, name: `${row.name}, Rs ${Number(row.price).toLocaleString("en-LK")}` })), product.addOns, (value) => update("addOns", value))}</div></Panel></>}
            {step === 3 && <><Rows title="Specifications" subtitle="Flexible details such as paper weight and dimensions." value={product.specs} onChange={(value) => update("specs", value)} columns={[["label", "Label", "text", "Paper weight"], ["value", "Value", "text", "100 GSM"]]} defaults={{ label: "", value: "" }} /><Panel title="Product page & visibility" subtitle="Finish the details and choose where this product appears."><div className="grid gap-3"><label className="grid gap-1.5">What’s included (one item per line)<textarea rows={3} className={control} value={product.included.join("\n")} placeholder={"2027 weekly planner\nMatching bookmark\nPresentation box"} onChange={(e) => update("included", e.target.value.split("\n"))} /></label><Field label="Processing days" type="number" min={0} step={1} required value={product.processingDays} placeholder="3" onChange={(value) => update("processingDays", value)} /><Field label="Tags (comma-separated)" value={product.tags.join(",")} placeholder="planner, 2027, personalised" onChange={(value) => update("tags", value.split(","))} /><Toggle label="Active — available for display in the shop" checked={product.isActive} onChange={(value) => update("isActive", value)} /><Toggle label="Accepting orders — turn off to pause purchases while keeping the page visible" checked={product.acceptingOrders !== false} onChange={(value) => update("acceptingOrders", value)} /><Toggle label="Featured product" checked={product.isFeatured} onChange={(value) => update("isFeatured", value)} /><Toggle label="Show as new" checked={product.isNew} onChange={(value) => update("isNew", value)} /></div></Panel></>}
            {step === 3 && product.type === "planner" && <PlannerCardFields card={product.plannerCard} preview={plannerCardPreview} fallbackImage={product.images[0]?.url || productImagePreviews[0] || ""} onChange={changePlannerCard} onSelect={selectPlannerCardImage} onClear={clearPlannerCardImage} />}
            {step === 4 && <Panel title="Ready for a final look?" subtitle="Review your product before saving it."><dl className="grid gap-3">{Object.entries({ Name: product.name, Slug: product.slug, Type: product.type, Category: options.categories.find((row) => row._id === product.category)?.name || "Not selected", Price: product.quoteOnly ? "Request a quote" : `LKR ${product.basePrice}`, Visibility: product.isActive ? "Active" : "Inactive", Layouts: product.layouts.length, "Inner page choices": product.innerPages.length, "Cover types": product.coverTypes.join(", "), Bindings: product.bindings.map((value) => options.bindingPricing.bindings.find((item) => item.value === value)?.label || value).join(", "), "Spiral colours": product.bindings.includes("spiral") ? product.spiralColours.map((value) => options.bindingPricing.spiralColours.find((item) => item.value === value)?.label || value).join(", ") : "Not applicable", "Own design": product.customisation.allowOwnDesign ? "Allowed" : "Disabled", Personalisation: product.customisation.allowPersonalisation ? "Allowed" : "Disabled", "Cover designs": "All active designs (shared collection)", "Add-ons": product.addOns.length, Specifications: product.specs.length, "Processing days": product.processingDays }).map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-neutral-500">{label}</dt><dd className="max-w-[65%] break-words text-right">{value}</dd></div>)}</dl><p className="mt-4 whitespace-pre-wrap text-neutral-500">{product.description || "No description added."}</p></Panel>}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-sm bg-white p-3"><button type="button" className={button} disabled={step === 0 || saving} onClick={() => go(step - 1)}><ArrowLeft size={14} />Back</button><span className="text-neutral-500">{step + 1} of 5</span><button type="submit" disabled={saving || saved || loading || Boolean(optionError)} className={primaryButton}>{saving ? "Saving…" : saved ? "Saved" : step === 4 ? (editId ? "Save changes" : "Create product") : "Continue"}{step < 4 && <ArrowRight size={14} />}</button></div>
      </div>
      <aside className="grid min-w-0 self-start gap-1 min-[1100px]:sticky min-[1100px]:top-2 min-[1100px]:max-h-[calc(100dvh-1rem)] min-[1100px]:overflow-y-auto">
        <Panel title="Product media" subtitle="The first image is the cover image."><div className="relative grid aspect-square place-items-center overflow-hidden rounded-sm bg-neutral-50">{productImagePreviews[0] ? <Image src={productImagePreviews[0]} alt={product.images[0]?.alt || product.name || "Product preview"} fill unoptimized className="object-contain p-4" /> : <MediaPreview key={product.images[0]?.url || "empty"} url={product.images[0]?.url} alt={product.images[0]?.alt || product.name || "Product preview"} />}</div></Panel>
        <ProductImageRows value={product.images} previews={productImagePreviews} onChange={changeProductImage} onAdd={addProductImage} onRemove={removeProductImage} onSelect={selectProductImage} />
        <Panel title="Personalisation fonts" subtitle="Select the fonts this product can use. For initials-only premium products, select Clarendon BT only. An empty list means all active fonts."><div className="grid gap-2"><p className="text-sm text-neutral-600">Selected fonts: {(product.customisation.fontIds || []).length ? options.fonts.filter((font) => (product.customisation.fontIds || []).includes(font.id)).map((font) => font.name).join(", ") || "Unavailable font" : "All active fonts"}</p>{!options.fonts.some((font) => font.name.trim().toLowerCase() === "clarendon bt") && <p className="text-sm text-amber-700">Clarendon BT is not in the active font catalogue yet. Add or activate it in Fonts before selecting it for this product.</p>}{options.fonts.map((font) => <label key={font.id} className="flex min-h-9 items-center gap-2 rounded-sm border border-neutral-200 bg-neutral-100 px-3 text-sm"><input type="checkbox" className="size-4 accent-blue-600" checked={(product.customisation.fontIds || []).includes(font.id)} onChange={(event) => custom("fontIds", event.target.checked ? [...new Set([...(product.customisation.fontIds || []), font.id])] : (product.customisation.fontIds || []).filter((id) => id !== font.id))} />{font.name}</label>)}</div></Panel>
      </aside>
    </div>
    <AlertPopup open={Boolean(successPopup)} title="Product updated" message={successPopup} onClose={() => setSuccessPopup("")} />
  </form>;
}
