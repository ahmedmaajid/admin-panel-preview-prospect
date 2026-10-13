"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CollectionCard from "@/components/home/CollectionCard";
import { getAllProducts } from "@/lib/products";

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
    if (id === sort) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) {
      setSort(id);
      setShown(id);
      return;
    }
    setVisible(false);
    window.setTimeout(() => {
      setSort(id);
      setShown(id);
      setVisible(true);
    }, 220);
  };

  const cards = pick(products, shown).map(toCard);

  return (
    <section
      aria-labelledby="shop-mix-title"
      className="w-full px-[calc(var(--spacing-inset)+var(--spacing-fp))] py-[clamp(72px,9vw,120px)] text-[#111]"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="shop-mix-title"
          className="min-w-0 text-[clamp(26px,8vw,44px)] leading-[1.08] font-medium tracking-tight text-head"
        >
          <span className="block font-tight font-normal whitespace-nowrap">
            All sorts of lovely things
          </span>
        </h2>
        <p className="max-w-[24rem] shrink-0 font-montreal text-[11px] font-medium leading-[1.45] md:text-[13px] lg:max-w-[20rem]">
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
              className={`shrink-0 text-[13px] font-medium whitespace-nowrap uppercase transition-colors duration-300 motion-reduce:transition-none ${
                on
                  ? "text-[#111] underline decoration-[#111] underline-offset-[6px]"
                  : "text-[#8A8A85] hover:text-[#111]"
              }`}
            >
              {on ? "— " : ""}
              {item.label}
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
        className="mt-8 inline-block text-[14px] font-medium text-[#111] underline underline-offset-4"
      >
        View all
      </Link>
    </section>
  );
}
