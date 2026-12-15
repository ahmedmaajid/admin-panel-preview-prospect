"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";

const statusClasses = {
  "in-stock": "bg-emerald-50 text-emerald-800",
  low: "bg-amber-50 text-amber-800",
  critical: "bg-orange-50 text-orange-800",
  "sold-out": "bg-red-50 text-red-800",
};

function matchesStatus(option, filter) {
  if (filter === "all") return true;
  return option.status.key === filter;
}

export default function InventoryManager() {
  const [inventory, setInventory] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    adminFetch("/api/admin/inventory")
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Unable to load inventory.");
        if (current) {
          setInventory(Array.isArray(data.inventory) ? data.inventory : []);
          setError("");
        }
      })
      .catch((reason) => { if (current) setError(reason.message || "Unable to load inventory."); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return inventory.map((product) => ({
      ...product,
      groups: product.groups.map((group) => ({
        ...group,
        options: group.options.filter((option) => {
          const searchable = `${product.name} ${product.slug} ${group.name} ${option.name}`.toLowerCase();
          return (!term || searchable.includes(term)) && matchesStatus(option, statusFilter);
        }),
      })).filter((group) => group.options.length > 0),
    })).filter((product) => product.groups.length > 0);
  }, [inventory, query, statusFilter]);

  const totals = useMemo(() => inventory.reduce((summary, product) => {
    product.groups.forEach((group) => group.options.forEach((option) => {
      summary.variants += 1;
      summary.remaining += option.remaining;
      summary.purchased += option.purchased;
    }));
    return summary;
  }, { variants: 0, remaining: 0, purchased: 0 }), [inventory]);

  if (loading) return <p role="status" className="mt-1 rounded-sm bg-white p-5">Loading inventory…</p>;
  if (error) return <div className="mt-1 rounded-sm bg-white p-5"><p role="alert" className="text-red-700">{error}</p><button type="button" onClick={() => window.location.reload()} className="mt-3 underline">Retry</button></div>;

  return <div className="mt-1 grid gap-1">
    <section className="grid gap-1 sm:grid-cols-3" aria-label="Inventory totals">
      <Summary label="Tracked variants" value={totals.variants} detail="Choices with stock tracking enabled" />
      <Summary label="Units remaining" value={totals.remaining} detail="Current quantities in the catalogue" />
      <Summary label="Units purchased" value={totals.purchased} detail="Applied paid-order stock movements" />
    </section>

    <section className="rounded-sm bg-white p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div><h2 className="m-0 text-base font-medium tracking-[-0.03em]">Stock by product and variant</h2><p className="mt-1 text-sm text-[#6e6e73]">Read-only view. Stock is reduced after payment is confirmed.</p></div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative block"><span className="sr-only">Search inventory</span><Search size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-neutral-500" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products or colours" className="min-h-9 w-full rounded-sm border border-neutral-200 bg-white pr-3 pl-9 text-sm outline-none focus:border-neutral-500 sm:w-64" /></label>
          <label><span className="sr-only">Filter stock status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-9 w-full rounded-sm border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-neutral-500 sm:w-40"><option value="all">All statuses</option><option value="in-stock">In stock</option><option value="low">Low stock</option><option value="critical">Only 3 or less</option><option value="sold-out">Sold out</option></select></label>
        </div>
      </div>

      {!filtered.length ? <p className="mt-5 border-t border-neutral-100 pt-5 text-sm text-neutral-500">No tracked variants match this search.</p> : <div className="mt-4 grid gap-2">{filtered.map((product) => <details key={product.id} className="group overflow-hidden rounded-md border border-neutral-200 bg-white transition-[border-color,box-shadow] open:border-indigo-200 open:ring-2 open:ring-indigo-500/70"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3 [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1 truncate font-medium">{product.name}</span><span className="flex shrink-0 items-center gap-2"><span className={`text-xs ${product.isActive ? "text-neutral-500" : "text-red-700"}`}>{product.isActive ? "Active" : "Inactive"}{!product.acceptingOrders && " · Orders paused"}</span><ChevronDown size={16} aria-hidden="true" className="text-neutral-400 transition-transform group-open:rotate-180" /></span></summary><div className="border-t border-neutral-100 bg-neutral-50/45 p-2 sm:p-3">{product.groups.map((group) => <div key={group.key} className="mb-3 last:mb-0"><div className="mb-2 flex items-center justify-between px-1"><p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{group.name}</p><span className="text-xs text-neutral-400">{group.options.length} variant{group.options.length === 1 ? "" : "s"}</span></div><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{group.options.map((option) => <VariantCard key={option.key} option={option} />)}</div></div>)}</div></details>)}</div>}
    </section>
  </div>;
}

function Summary({ label, value, detail }) {
  return <article className="rounded-sm bg-white p-4"><p className="m-0 text-sm text-[#6e6e73]">{label}</p><strong className="mt-2 mb-1 block text-[19px] font-medium tracking-[-0.04em]">{value.toLocaleString("en-LK")}</strong><span className="text-sm text-[#86868b]">{detail}</span></article>;
}

function VariantCard({ option }) {
  return <article className="rounded-sm border border-neutral-200/80 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,.03)]">
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="size-4 shrink-0 rounded-full border border-black/10" style={option.hex ? { backgroundColor: option.hex } : undefined} aria-hidden="true" />
        <h3 className="truncate text-sm font-medium text-neutral-900">{option.name}</h3>
      </div>
      <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] leading-none ${statusClasses[option.status.key]}`}>{option.status.label}</span>
    </div>
    <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-neutral-100 pt-2.5">
      <div><dt className="text-[11px] text-neutral-500">Purchased</dt><dd className="mt-0.5 text-sm font-medium tabular-nums text-neutral-900">{option.purchased}</dd></div>
      <div><dt className="text-[11px] text-neutral-500">Remaining</dt><dd className="mt-0.5 text-sm font-medium tabular-nums text-neutral-900">{option.remaining}</dd></div>
    </dl>
  </article>;
}

