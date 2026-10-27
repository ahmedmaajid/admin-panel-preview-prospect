"use client";

import { useEffect, useRef, useState } from "react";
import CollectionCard from "./CollectionCard";
import HomeProductSkeleton from "./HomeProductSkeleton";
import SelectionLabel from "@/components/ui/SelectionLabel";

const sorts = [
  { id: "bestsellers", label: "Best sellers" },
  { id: "new", label: "New arrivals" },
  { id: "gifts", label: "Gifts" },
  { id: "under", label: "Under Rs 3,000" },
];

export default function ShopMixProducts({ initialProducts }) {
  const [sort, setSort] = useState("bestsellers");
  const [products, setProducts] = useState(initialProducts);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectionTick, setSelectionTick] = useState(0);
  const selections = useRef(new Map([["bestsellers", initialProducts]]));
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);

  const choose = async (id, retry = false) => {
    setSelectionTick((value) => value + 1);
    if (id === sort && !retry) return;
    controller.current?.abort();
    setSort(id);
    setError("");
    const cached = selections.current.get(id);
    if (cached) { setProducts(cached); setLoading(false); return; }
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    try {
      const response = await fetch(`/api/home/products?selection=${encodeURIComponent(id)}`, { signal: request.signal });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.products)) throw new Error("Products are temporarily unavailable.");
      if (request.signal.aborted) return;
      selections.current.set(id, data.products);
      setProducts(data.products);
    } catch (cause) {
      if (!request.signal.aborted) setError(cause.message || "Products are temporarily unavailable.");
    } finally {
      if (!request.signal.aborted) setLoading(false);
    }
  };

  return <>
    <div className="mt-6 -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex flex-nowrap gap-x-6 overflow-x-auto px-[calc(var(--spacing-inset)+var(--spacing-fp))] [scrollbar-width:none] lg:mx-0 lg:mt-8 lg:px-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Sort products">
      {sorts.map((item) => <button key={item.id} type="button" onClick={() => choose(item.id)} aria-pressed={item.id === sort} className={`inline-flex shrink-0 items-center py-2 font-montreal text-[13px] md:text-[14px] uppercase tracking-normal whitespace-nowrap transition-colors duration-300 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black ${item.id === sort ? "gap-2 font-medium text-black" : "gap-0 font-normal text-[#8a847a] hover:text-black"}`}>
        <span aria-hidden="true" className={`block h-px bg-current transition-[width,opacity] duration-300 motion-reduce:transition-none ${item.id === sort ? "w-4 opacity-100" : "w-0 opacity-0"}`} />
        <SelectionLabel active={item.id === sort} replayKey={selectionTick} tone="black">{item.label}</SelectionLabel>
      </button>)}
    </div>
    <div aria-busy={loading} aria-live="polite">
      {loading ? <HomeProductSkeleton grid tabs={false} /> : error ? <div className="py-10 text-sm text-mid"><p>{error}</p><button type="button" onClick={() => choose(sort, true)} className="mt-2 underline underline-offset-4">Try again</button></div> : products.length ? <ul className="mt-10 -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-[2px] overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
        {products.map((product) => <li key={product.slug} className="w-[72%] shrink-0 snap-start sm:w-[40%] md:w-auto"><CollectionCard product={product} home imageSizes="(max-width: 639px) 72vw, (max-width: 767px) 40vw, 25vw" /></li>)}
      </ul> : <p className="py-8 text-sm text-mid">No products in this selection yet.</p>}
    </div>
  </>;
}
