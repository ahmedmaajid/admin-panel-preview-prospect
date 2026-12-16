"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import AlertPopup from "@/components/ui/AlertPopup";
import { adminFetch } from "@/lib/admin-fetch";
import { cloudinaryImageDelivery, isCloudinaryImage } from "@/lib/cloudinary-image";

const button = "min-h-9 rounded-sm px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-500 motion-reduce:transition-none disabled:opacity-60";
const money = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

function priceLabel(product) {
  if (product.quoteOnly) return "Quote only";
  return `From Rs ${money.format(product.basePrice || 0)}`;
}

function addedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Colombo",
  }).format(date);
}

export default function ProductList({ onEdit }) {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cacheEventId, setCacheEventId] = useState("");
  const [retryingCache, setRetryingCache] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [reload, setReload] = useState(0);
  const detailsRef = useRef(null);

  function selectProduct(id) {
    setSelectedId(id);
    setConfirming(false);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => {
        detailsRef.current?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
          block: "start",
        });
        detailsRef.current?.focus({ preventScroll: true });
      });
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    adminFetch("/api/admin/products?catalogue=1", { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load products.");
        setProducts(Array.isArray(data.products) ? data.products : []);
        setError("");
      })
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message || "Unable to load products.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return products;
    return products.filter((product) => [product.name, product.slug, product.type, product.category].join(" ").toLowerCase().includes(term));
  }, [products, query]);

  const selected = products.find((product) => product.id === selectedId) || null;

  async function removeProduct() {
    if (!selected) return;
    setRemoving(true);
    setError("");
    try {
      const response = await adminFetch(`/api/admin/products/${selected.id}`, { method: "DELETE" });
      const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
      if (!response.ok && response.status !== 204) {
        throw new Error(data.message || "Unable to remove this product.");
      }
      setProducts((current) => current.filter((product) => product.id !== selected.id));
      setSelectedId("");
      setConfirming(false);
      setCacheEventId(data.cacheInvalidation?.status === "pending" ? data.cacheInvalidation.eventId : "");
      setNotice(`${selected.name} was removed.${data.cacheInvalidation?.status === "pending" ? " Cache refresh is pending." : ""}`);
    } catch (reason) {
      setError(reason.message || "Unable to remove this product.");
    } finally {
      setRemoving(false);
    }
  }

  async function duplicateProduct() {
    if (!selected || duplicating) return;
    const name = window.prompt("Name for the duplicated product", `${selected.name} (Copy)`);
    if (!name?.trim()) return;
    setDuplicating(true); setError("");
    try {
      const response = await adminFetch(`/api/admin/products/${selected.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Unable to duplicate this product.");
      setCacheEventId(data.cacheInvalidation?.status === "pending" ? data.cacheInvalidation.eventId : "");
      setNotice(`${data.product.name} was created as an inactive copy. Review its colourways and activate it when ready.${data.cacheInvalidation?.status === "pending" ? " Cache refresh is pending." : ""}`);
      setSelectedId(""); setReload((value) => value + 1);
    } catch (reason) { setError(reason.message || "Unable to duplicate this product."); }
    finally { setDuplicating(false); }
  }

  async function retryCacheRefresh() {
    setRetryingCache(true);
    try { const response = await adminFetch("/api/admin/cache-invalidation/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId: cacheEventId }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message || "Unable to retry cache refresh."); setNotice(data.status === "complete" ? "Cache refresh complete." : data.message || "Cache refresh is still pending."); if (data.status === "complete") setCacheEventId(""); }
    catch (reason) { setError(reason.message || "Unable to retry cache refresh."); }
    finally { setRetryingCache(false); }
  }

  return (
    <div className="mt-1 grid gap-1 font-montreal text-sm">
      <section className="rounded-sm bg-white p-3">
        <label className="relative block">
          <span className="sr-only">Search products</span>
          <Search size={15} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-neutral-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, slug, or category" className="min-h-9 w-full rounded-sm bg-neutral-50 pr-3 pl-8 text-sm outline-none focus-visible:outline-2 focus-visible:outline-blue-500" />
        </label>
      </section>

      {loading ? <div className="flex min-h-40 items-center justify-center gap-3 rounded-sm bg-white px-4 py-8 text-neutral-500" role="status" aria-live="polite"><span aria-hidden="true" className="size-4 rounded-full border-2 border-neutral-200 border-t-blue-500 motion-safe:animate-spin" /><p>Getting products…</p></div> : null}
      {!loading && error && !products.length ? (
        <div className="rounded-sm bg-white p-4">
          <p role="alert" className="text-red-700">{error}</p>
          <button type="button" className={`${button} mt-2 bg-neutral-100`} onClick={() => { setLoading(true); setReload((value) => value + 1); }}>Retry</button>
        </div>
      ) : null}
      {!loading && !error && visible.length === 0 ? <p className="rounded-sm bg-white px-3 py-8 text-neutral-500">No products match this search.</p> : null}

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="min-w-0">
      {!loading && visible.length > 0 ? (
        <ul className="grid grid-cols-1 gap-1">
          {visible.map((product, index) => {
            const open = product.id === selectedId;
            const thumbnail = cloudinaryImageDelivery(product.image, 160, { crop: "fill", height: 160 });
            return (
              <li key={product.id} className="min-w-0">
                <button type="button" onClick={() => selectProduct(product.id)} aria-pressed={open} aria-controls="product-details" className={`relative flex w-full items-center gap-3 rounded-sm bg-white px-3 pt-3 pb-8 text-left focus-visible:outline-2 focus-visible:outline-blue-500 ${open ? "outline outline-1 outline-blue-500" : ""}`}>
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-sm bg-neutral-100">
                    {product.image ? <Image src={thumbnail} alt="" width={56} height={56} unoptimized={isCloudinaryImage(product.image)} className="size-full object-cover" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-neutral-950">{product.name}</span>
                    <span className="mt-0.5 block truncate text-neutral-500">{product.category || product.type}</span>
                    <span className="mt-1 block text-neutral-700">{priceLabel(product)}</span>
                  </span>
                  <span aria-hidden="true" className="pr-1 text-2xl leading-none font-medium text-neutral-200">{index + 1}</span>
                  {product.createdAt ? <time dateTime={product.createdAt} className="absolute right-3 bottom-2 text-[11px] leading-4 font-normal text-neutral-500">Added {addedAt(product.createdAt)}</time> : null}
                </button>

              </li>
            );
          })}
        </ul>
      ) : null}



      </div>
      <section ref={detailsRef} id="product-details" tabIndex={-1} aria-label="Product details" className={`min-w-0 scroll-mt-4 rounded-sm outline-none lg:sticky lg:top-4 ${selected ? "border border-dashed border-neutral-200 bg-white" : "border border-dashed border-neutral-300"}`}>
        {selected ? (
          <div className="p-4 sm:p-5">
            <header className="border-b border-neutral-100 pb-5">
              <p className="mb-2 text-xs text-neutral-500">Product details</p>
              <h2 className="m-0 text-xl leading-tight font-medium text-neutral-950">{selected.name}</h2>
              <p className="mt-2 break-all text-xs text-neutral-500">/{selected.slug}</p>
              <p className="mt-3 text-base font-medium tracking-normal">{priceLabel(selected)}</p>
            </header>
            <div className="grid gap-4 py-5 sm:grid-cols-[120px_minmax(0,1fr)]">
              {selected.image ? <Image src={cloudinaryImageDelivery(selected.image, 1200)} alt={selected.name} width={160} height={184} unoptimized={isCloudinaryImage(selected.image)} className="h-40 w-32 rounded-sm object-cover sm:w-full" /> : null}
              <div>
                <h3 className="text-xs font-normal text-neutral-500">Overview</h3>
                <p className="mt-2 leading-relaxed">{selected.shortDescription || "No short description added."}</p>
                {selected.description && selected.description !== selected.shortDescription ? <details className="mt-3"><summary className="cursor-pointer text-xs text-neutral-500 underline underline-offset-4">Full description</summary><p className="mt-2 whitespace-pre-line leading-relaxed">{selected.description}</p></details> : null}
              </div>
            </div>
            <h3 className="mb-3 border-t border-neutral-100 pt-5 text-xs font-normal text-neutral-500">Catalogue information</h3>
            <dl className="grid grid-cols-2 gap-x-5 gap-y-4 [&_dt]:text-xs [&_dt]:text-neutral-500 [&_dd]:mt-1 [&_dd]:break-words">
              <div><dt>Category</dt><dd>{selected.category || "None"}</dd></div>
              <div><dt>Type</dt><dd>{selected.type.replaceAll("-", " ")}</dd></div>
              <div><dt>Visibility</dt><dd>{selected.isActive ? "Visible" : "Hidden"}</dd></div>
              <div><dt>Highlights</dt><dd>{[selected.isNewArrival && "New arrival", selected.isFeatured && "Featured"].filter(Boolean).join(", ") || "None"}</dd></div>
              {selected.createdAt ? <div className="col-span-2"><dt>Added · Sri Lanka time</dt><dd><time dateTime={selected.createdAt}>{addedAt(selected.createdAt)}</time></dd></div> : null}
            </dl>
            <h3 className="mt-5 mb-3 border-t border-neutral-100 pt-5 text-xs font-normal text-neutral-500">Available options</h3>
            <dl className="grid grid-cols-2 gap-x-5 gap-y-4 [&_dt]:text-xs [&_dt]:text-neutral-500 [&_dd]:mt-1 [&_dd]:break-words">
              <div><dt>Cover types</dt><dd>{selected.coverTypes.join(", ") || "None"}</dd></div>
              <div><dt>Bindings</dt><dd>{selected.bindings.join(", ") || "None"}</dd></div>
              {selected.bindings.includes("spiral") ? <div><dt>Spiral colours</dt><dd>{selected.spiralColours?.join(", ") || "None"}</dd></div> : null}
              <div><dt>Layouts</dt><dd>{selected.layouts.join(", ") || "None"}</dd></div>
              {selected.tags?.length ? <div className="col-span-2"><dt>Tags</dt><dd>{selected.tags.join(", ")}</dd></div> : null}
            </dl>
            <footer className="mt-5 flex flex-wrap gap-2 border-t border-neutral-100 pt-4">
              <button type="button" className={`${button} bg-neutral-100 hover:bg-neutral-200`} onClick={() => onEdit(selected.id)}>Edit</button>
              <button type="button" className={`${button} bg-neutral-100 hover:bg-neutral-200`} disabled={duplicating} onClick={duplicateProduct}>{duplicating ? "Duplicating…" : "Duplicate"}</button>
              {confirming ? <>
                <button type="button" className={`${button} bg-red-600 text-white hover:bg-red-700`} disabled={removing} onClick={removeProduct}>{removing ? "Removing…" : "Confirm delete"}</button>
                <button type="button" className={`${button} bg-neutral-100 hover:bg-neutral-200`} disabled={removing} onClick={() => setConfirming(false)}>Cancel</button>
              </> : <button type="button" className={`${button} text-neutral-500 hover:bg-neutral-100`} onClick={() => setConfirming(true)}>Delete product</button>}
            </footer>
          </div>
        ) : <div className="flex min-h-80 flex-col items-center justify-center px-6 py-12 text-center"><h2 className="text-base font-medium text-neutral-700">Product details</h2><p className="mt-2 max-w-56 text-sm leading-relaxed text-neutral-500">Select a product to review its description, pricing and available options.</p></div>}
      </section>
      </div>

      <AlertPopup open={Boolean(notice || (error && products.length))} title={error ? "Something went wrong" : notice.includes("not connected") ? "Edit" : "Product removed"} message={error || notice} tone={error ? "error" : "success"} onClose={() => { setError(""); setNotice(""); }} />
      {cacheEventId && <div className="rounded-sm bg-amber-50 p-3 text-sm text-amber-900"><p>Catalogue saved, but cache refresh is pending.</p><button type="button" onClick={retryCacheRefresh} disabled={retryingCache} className="mt-2 rounded-sm bg-amber-200 px-3 py-1.5 disabled:opacity-50">{retryingCache ? "Refreshing…" : "Retry cache refresh"}</button></div>}
    </div>
  );
}
