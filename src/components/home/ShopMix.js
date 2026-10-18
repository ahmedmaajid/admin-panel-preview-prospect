"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import CollectionCard from "@/components/home/CollectionCard";
import { getAllProducts } from "@/lib/products";
import SelectionLabel from "@/components/ui/SelectionLabel";

const sorts = [
  { id: "bestsellers", label: "Best sellers" },
  { id: "new", label: "New arrivals" },
  { id: "gifts", label: "Gifts" },
  { id: "under", label: "Under Rs 3,000" },
];

function pick(products, sort) {
  const flagged = {
    bestsellers: products.filter((p) => p.bestseller || p.isFeatured),
    new: products.filter((p) => p.isNew),
    gifts: products.filter(
      (p) => p.isGift || p.tags?.includes("gift") || p.category === "gift-sets",
    ),
    under: products.filter((p) => p.basePrice <= 3000),
  }[sort];
  const list = flagged?.length ? flagged : products;
  return list.slice(0, 12);
}

function toCard(product) {
  return {
    slug: product.slug,
    name: product.name,
    shortDescription: product.shortDescription,
    basePrice: product.basePrice,
    layout: product.layout,
    image: product.images?.[0]?.url,
  };
}

export default function ShopMix() {
  const [products, setProducts] = useState([]);
  const [sort, setSort] = useState("bestsellers");
  const [shown, setShown] = useState("bestsellers");
  const [visible, setVisible] = useState(true);
  const [selectionTick, setSelectionTick] = useState(0);
  const changeTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(changeTimer.current), []);

  useEffect(() => {
    let alive = true;
    getAllProducts().then((list) => {
      if (alive) setProducts(list);
    });
    return () => {
      alive = false;
    };
  }, []);

  const choose = (id) => {
    setSelectionTick((value) => value + 1);
    if (id === sort) return;
    window.clearTimeout(changeTimer.current);
    setSort(id);
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) {
      setShown(id);
      setVisible(true);
      return;
    }
    setVisible(false);
    changeTimer.current = window.setTimeout(() => {
      setShown(id);
      setVisible(true);
    }, 220);
  };

  const cards = pick(products, shown).map(toCard);

  return (
    <section
      aria-labelledby="shop-mix-title"
      className="w-full bg-bg px-[calc(var(--spacing-inset)+var(--spacing-fp))] py-[clamp(72px,9vw,120px)] text-[#111]"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="shop-mix-title"
          className="min-w-0 font-serif italic text-[clamp(34px,3.8vw,48px)] leading-[1] font-normal tracking-[-0.018em] text-head"
        >
          <span className="block font-normal md:whitespace-nowrap">
            All sorts of
          </span>
          <span className="block font-normal text-subtle lowercase italic md:whitespace-nowrap">
            lovely things.
          </span>
        </h2>
        <p className="max-w-[32rem] shrink-0 font-glacial text-[14px] leading-[21px] font-normal tracking-[-0.255px] text-ink">
          Best sellers, new arrivals and a few quiet favourites, all made to
          order.
        </p>
      </div>

      <div
        className="mt-6 -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex flex-nowrap gap-x-6 overflow-x-auto px-[calc(var(--spacing-inset)+var(--spacing-fp))] [scrollbar-width:none] lg:mx-0 lg:mt-8 lg:px-0 [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Sort products"
      >
        {sorts.map((item) => {
          const on = item.id === sort;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => choose(item.id)}
              aria-pressed={on}
              className={`shrink-0 pb-2 font-glacial text-[14px] font-normal whitespace-nowrap transition-colors duration-300 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-teal-dark ${
                on
                  ? "text-brand-teal-dark"
                  : "text-[#8a847a] hover:text-[#111]"
              }`}
            >
              <SelectionLabel active={on} replayKey={selectionTick}>{item.label}</SelectionLabel>
            </button>
          );
        })}
      </div>

      <ul
        className={`mt-10 -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-(--gap) overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [--gap:2px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 transition-opacity duration-500 ease-smooth motion-reduce:transition-none md:grid md:grid-cols-4 md:overflow-visible ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        {cards.map((product) => (
          <li
            key={product.slug}
            className="w-[72%] shrink-0 snap-start sm:w-[40%] md:w-auto"
          >
            <CollectionCard product={product} />
          </li>
        ))}
      </ul>

      <Link
        href="/shop"
        className="mt-8 inline-flex h-7 items-center justify-center rounded-full border border-ink px-6 font-montreal text-[12px] leading-none font-normal tracking-normal text-ink uppercase transition-colors hover:bg-ink hover:text-white"
      >
        View all
      </Link>
    </section>
  );
}
