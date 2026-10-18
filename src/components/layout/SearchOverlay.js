"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { LAYOUTS, FROM_PRICE } from "@/config/pricing";
import { mainNav } from "@/lib/site";
import { productHrefForLayout } from "@/lib/products";

const rupees = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Cover image per layout (transparent webps already in /public)
const LAYOUT_IMAGES = {
  notebook: "/images/categories/notebooks.webp",
  "dated-full": "/images/covers/root-thumb.webp",
  "dated-half": "/images/covers/hold-thumb.webp",
  "notebook-planner": "/images/categories/personalised.webp",
  daily: "/images/covers/aurea-thumb.webp",
  weekly: "/images/covers/verdure-thumb.webp",
};

// Small searchable index built from pricing.js and site.js (no invented products)
const INDEX = [
  ...LAYOUTS.map((l) => ({
    key: `layout-${l.value}`,
    label: l.label,
    sub: "Hardcover or softcover",
    price: Math.min(l.hardcover, l.softcover),
    image: LAYOUT_IMAGES[l.value],
    href: productHrefForLayout(l.value) ?? `/shop?q=${encodeURIComponent(l.label)}`,
  })),
  {
    key: "cat-personalised",
    label: "Personalised Stationery",
    sub: "Monograms, made yours",
    price: FROM_PRICE,
    image: "/images/categories/personalised.webp",
    href: "/shop/personalised-stationery",
  },
  {
    key: "cat-gifts",
    label: "Gift Sets",
    sub: "Wrapped, ready to give",
    price: FROM_PRICE,
    image: "/images/categories/gift-sets.webp",
    href: "/shop/gift-sets",
  },
  ...mainNav
    .filter((n) => n.href.startsWith("/shop"))
    .map((n) => ({ key: `nav-${n.href}`, label: n.menuLabel ?? n.label, href: n.href })),
];

const COLLECTIONS = mainNav.map((n) => ({ label: n.label, href: n.href }));

const norm = (s) => s.toLowerCase().trim();

export default function SearchOverlay({ open, onClose }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");

  // Lock scroll, autofocus, close on Escape
  useEffect(() => {
    if (!open) return;
    // Lock scroll on both html and body; pad for the scrollbar to avoid layout shift
    const html = document.documentElement;
    const body = document.body;
    const prev = { html: html.style.overflow, body: body.style.overflow, pad: body.style.paddingRight };
    const gap = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    const t = requestAnimationFrame(() => inputRef.current?.focus());
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev.html;
      body.style.overflow = prev.body;
      body.style.paddingRight = prev.pad;
      cancelAnimationFrame(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const q = norm(query);

  // Faded inline completion: first label that starts with what was typed
  const results = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    const products = INDEX.filter((i) => i.price != null);
    if (!words.length) return [];
    return products.filter((i) => words.every((w) => norm(`${i.label} ${i.sub ?? ""}`).includes(w)));
  }, [q]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search the shop"
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-bg font-glacial text-[#111]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="min-h-full px-2.5 pt-4 pb-10 sm:px-[calc(var(--spacing-inset)+var(--spacing-fp))] sm:pt-6 sm:pb-16 md:pt-10">
        <form role="search" action="/shop" className="flex items-center gap-6 border-b border-[#ddd8d0] pb-4">
          <label htmlFor={inputId} className="sr-only">Search</label>
          <input
            ref={inputRef}
            id={inputId}
            name="q"
            type="search"
            autoComplete="off"
            spellCheck="false"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="min-w-0 flex-1 bg-transparent font-montreal text-[clamp(30px,5vw,64px)] leading-none font-normal tracking-normal text-[#111] outline-none placeholder:text-[#c9c5be] [&::-webkit-search-cancel-button]:hidden"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="grid size-10 shrink-0 place-items-center text-[#111]">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </form>

        {!q ? (
          <div className="mt-6 max-w-sm">
            <p className="text-[14px] font-normal text-[#111]">Explore collections</p>
            <ul className="mt-3 flex flex-col">
              {COLLECTIONS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={onClose} className="block py-0.5 text-[15px] font-normal text-[#111]">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : results.length > 0 ? (
          <div className="mt-6 font-glacial">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[12px] leading-5 font-normal uppercase text-[#625f59]">{results.length} {results.length === 1 ? "product" : "products"}</p>
              <Link href={`/shop?q=${encodeURIComponent(query)}`} onClick={onClose} className="flex items-center gap-2 text-[12px] leading-5 font-normal uppercase text-[#111]">
                All results
                <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
                  <path d="m6 3 5 5-5 5" />
                </svg>
              </Link>
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-1 sm:mt-6 sm:gap-2 sm:grid-cols-[repeat(auto-fill,220px)]">
              {results.map((r) => (
                <li key={r.key} className="min-w-0 bg-[#f2f0eb]">
                  <Link href={r.href} onClick={onClose} className="group flex h-full flex-col focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#111]">
                    <div className="relative aspect-square">
                      <Image src={r.image} alt="" fill sizes="(max-width: 639px) 48vw, 220px" className="object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none sm:p-3" />
                    </div>
                    <div className="flex flex-1 flex-col px-2 pt-2 pb-3 sm:px-4 sm:pb-5">
                      <p className="line-clamp-2 text-[13px] leading-[1.25] font-normal tracking-[-0.015em] text-[#111] sm:text-[15px]">{r.label}</p>
                      <p className="mt-1 text-[10px] leading-[1.35] font-normal uppercase text-[#77746e] sm:mt-1.5 sm:text-[12px]">{r.sub}</p>
                      <p className="mt-auto pt-2 text-right font-glacial text-[11px] leading-[1.4] font-normal tracking-[-0.015em] text-[#393732] sm:pt-3 sm:text-[13px]">From LKR {rupees.format(r.price)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-8 text-[15px] font-normal text-[#111]">
            Nothing found yet.{" "}
            <Link href={`/shop?q=${encodeURIComponent(query)}`} onClick={onClose} className="underline underline-offset-4">
              Search the whole shop
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
