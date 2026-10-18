"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import AlertPopup from "@/components/ui/AlertPopup";
import { adminFetch } from "@/lib/admin-fetch";

const button = "min-h-9 rounded-sm px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-500 motion-reduce:transition-none disabled:opacity-60";
const money = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

function priceLabel(product) {
  if (product.quoteOnly) return "Quote only";
  return `From Rs ${money.format(product.basePrice || 0)}`;
}

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [reload, setReload] = useState(0);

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
      .finally(() => setLoading(false));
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
      if (!response.ok && response.status !== 204) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Unable to remove this product.");
      }
      setProducts((current) => current.filter((product) => product.id !== selected.id));
      setSelectedId("");
      setConfirming(false);
      setNotice(`${selected.name} was removed.`);
    } catch (reason) {
      setError(reason.message || "Unable to remove this product.");
    } finally {
      setRemoving(false);
    }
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

      {loading ? <p className="rounded-sm bg-white px-3 py-8 text-neutral-500" role="status">Loading products…</p> : null}
      {!loading && error && !products.length ? (
        <div className="rounded-sm bg-white p-4">
          <p role="alert" className="text-red-700">{error}</p>
          <button type="button" className={`${button} mt-2 bg-neutral-100`} onClick={() => { setLoading(true); setReload((value) => value + 1); }}>Retry</button>
        </div>
      ) : null}
      {!loading && !error && visible.length === 0 ? <p className="rounded-sm bg-white px-3 py-8 text-neutral-500">No products match this search.</p> : null}

      {!loading && visible.length > 0 ? (
        <ul className="grid grid-cols-2 gap-1 xl:grid-cols-3">
          {visible.map((product, index) => {
            const open = product.id === selectedId;
            return (
              <li key={product.id}>
                <button type="button" onClick={() => { setSelectedId(open ? "" : product.id); setConfirming(false); }} aria-expanded={open} className={`flex w-full items-center gap-3 rounded-sm bg-white p-3 text-left focus-visible:outline-2 focus-visible:outline-blue-500 ${open ? "outline outline-1 outline-blue-500" : ""}`}>
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-sm bg-neutral-100">
                    {product.image ? <Image src={product.image} alt="" width={56} height={56} unoptimized className="size-full object-cover" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-neutral-950">{product.name}</span>
                    <span className="mt-0.5 block truncate text-neutral-500">{product.category || product.type}</span>
                    <span className="mt-1 block text-neutral-700">{priceLabel(product)}</span>
                  </span>
                  <span aria-hidden="true" className="pr-1 text-[40px] leading-none font-medium text-neutral-200">{index + 1}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {selected ? (
        <section className="grid gap-3 rounded-sm bg-white p-4" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="m-0 text-base font-medium text-neutral-950">{selected.name}</h2>
              <p className="mt-1 text-neutral-500">{selected.slug}</p>
            </div>
            <p className="font-medium">{priceLabel(selected)}</p>
          </div>
          {selected.image ? <Image src={selected.image} alt="" width={224} height={160} unoptimized className="h-40 w-full rounded-sm object-cover sm:w-56" /> : null}
          {selected.shortDescription ? <p>{selected.shortDescription}</p> : null}
          <dl className="grid gap-1 sm:grid-cols-2">
            <div><dt className="text-neutral-500">Type</dt><dd>{selected.type}</dd></div>
            <div><dt className="text-neutral-500">Category</dt><dd>{selected.category || "None"}</dd></div>
            <div><dt className="text-neutral-500">Status</dt><dd>{selected.isActive ? "Visible" : "Hidden"}{selected.isNewArrival ? ", new arrival" : ""}{selected.isFeatured ? ", featured" : ""}</dd></div>
            <div><dt className="text-neutral-500">Covers</dt><dd>{selected.coverTypes.join(", ") || "None"}</dd></div>
            <div><dt className="text-neutral-500">Bindings</dt><dd>{selected.bindings.join(", ") || "None"}</dd></div>
            {selected.bindings.includes("spiral") && <div><dt className="text-neutral-500">Spiral colours</dt><dd>{selected.spiralColours?.join(", ") || "None"}</dd></div>}
            <div><dt className="text-neutral-500">Layouts</dt><dd>{selected.layouts.join(", ") || "None"}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-1">
            <button type="button" className={`${button} bg-blue-600 text-white hover:bg-blue-700`} onClick={() => setNotice("Editing an existing product is not connected yet. You can review it here or delete it.")}>Edit</button>
            {confirming ? (
              <>
                <button type="button" className={`${button} bg-red-600 text-white hover:bg-red-700`} disabled={removing} onClick={removeProduct}>{removing ? "Removing…" : "Confirm delete"}</button>
                <button type="button" className={`${button} bg-neutral-100 hover:bg-neutral-200`} disabled={removing} onClick={() => setConfirming(false)}>Cancel</button>
              </>
            ) : (
              <button type="button" className={`${button} bg-neutral-100 hover:bg-neutral-200`} onClick={() => setConfirming(true)}>Delete</button>
            )}
          </div>
        </section>
      ) : null}

      <AlertPopup open={Boolean(notice || (error && products.length))} title={error ? "Something went wrong" : notice.includes("not connected") ? "Edit" : "Product removed"} message={error || notice} tone={error ? "error" : "success"} onClose={() => { setError(""); setNotice(""); }} />
    </div>
  );
}
