"use client";

import { useEffect, useRef, useState } from "react";
import CollectionCard from "./CollectionCard";
import SelectionLabel from "@/components/ui/SelectionLabel";

const sorts = [
  { id: "bestsellers", label: "Best sellers" },
  { id: "new", label: "New arrivals" },
  { id: "gifts", label: "Gifts" },
  { id: "under", label: "Under Rs 3,000" },
];

export default function ShopMixProducts({ groups }) {
  const [sort, setSort] = useState("bestsellers");
  const [shown, setShown] = useState("bestsellers");
  const [visible, setVisible] = useState(true);
  const [selectionTick, setSelectionTick] = useState(0);
  const changeTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(changeTimer.current), []);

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

  const cards = groups[shown] || [];

  return <>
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
            <CollectionCard product={product} home />
          </li>
        ))}
      </ul>
    {!cards.length && <p className="py-8 text-sm text-mid">No products in this selection yet.</p>}
  </>;
}
