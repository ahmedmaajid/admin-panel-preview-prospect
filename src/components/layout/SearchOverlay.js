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
    href: "/shop?category=personalised-stationery",
  },
  {
    key: "cat-gifts",
    label: "Gift Sets",
    sub: "Wrapped, ready to give",
    price: FROM_PRICE,
    image: "/images/categories/gift-sets.webp",
    href: "/shop/gifts",
  },
  ...mainNav
    .filter((n) => n.href.startsWith("/shop"))
    .map((n) => ({ key: `nav-${n.href}`, label: n.menuLabel ?? n.label, href: n.href })),
];

const SUGGESTIONS = ["Weekly planner", "Daily planner", "Notebook", "Gratitude journals", "Wedding planners"];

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
  const completion = useMemo(() => {
    if (!q) return "";
    const hit = [...SUGGESTIONS, ...INDEX.map((i) => i.label)].find((l) => norm(l).startsWith(q) && norm(l) !== q);
    return hit ? hit.slice(query.length) : "";
  }, [q, query.length]);

  const results = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    const products = INDEX.filter((i) => i.price != null);
    if (!words.length) return products.slice(0, 4);
    return products.filter((i) => words.every((w) => norm(`${i.label} ${i.sub ?? ""}`).includes(w)));
  }, [q]);

  const links = useMemo(
    () => (q ? INDEX.filter((i) => i.price == null && norm(i.label).includes(q)) : []),
    [q]
  );

  const onKeyDown = (e) => {
    const atEnd = e.currentTarget.selectionStart === query.length;
    if (completion && (e.key === "Tab" || (e.key === "ArrowRight" && atEnd))) {
      e.preventDefault();
      setQuery(query + completion);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search the shop"
      className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-[#FAF8F5] text-black"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="min-h-full px-pad pt-[clamp(28px,7vw,120px)] pb-16"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div className="flex items-center justify-between">
          <label htmlFor={inputId} className="text-[13px] text-muted">
            Search the shop
          </label>
          <button
            type="button"
            onClick={onClose}
            className="underline text-[14px] font-medium transition-colors duration-300 hover:text-subtle"
          >
            Close
          </button>
        </div>

        <form
          role="search"
          action="/shop"
          className="mt-4 flex items-end gap-5 border-b-[1.5px] border-black pb-[18px]"
        >
          <svg viewBox="0 0 24 24" className="mb-[0.35em] w-[clamp(26px,3vw,44px)] flex-none" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <div className="relative min-w-0 flex-1 text-[clamp(40px,7.4vw,112px)] leading-none font-medium tracking-[-0.035em]">
            {/* Ghost text showing the completion */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre">
              <span className="invisible">{query}</span>
              <span className="text-[#c5bfb6]">{completion}</span>
            </span>
            <input
              ref={inputRef}
              id={inputId}
              name="q"
              type="search"
              autoComplete="off"
              spellCheck="false"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Search planners"
              className="relative w-full bg-transparent outline-none placeholder:text-[#c5bfb6] [&::-webkit-search-cancel-button]:hidden"
            />
          </div>
        </form>

        {/* Suggestions: plain stacked text list at every size */}
        <p className="mt-7 text-[13px] text-muted md:mt-10">Suggestions</p>
        <ul className="mt-2 -mx-3 flex flex-col md:mt-3">
          {SUGGESTIONS.map((s) => {
            const on = norm(s) === q;
            return (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => {
                    setQuery(s);
                    inputRef.current?.focus();
                  }}
                  className={`rounded-xl px-3 py-2 text-left text-[17px] font-medium text-black outline-none transition-colors duration-300 hover:bg-[#F1ECE5]/70 focus-visible:bg-[#F1ECE5]/70 md:py-2.5 md:text-[22px] md:tracking-[-0.015em] ${
                    on ? "bg-[#F1ECE5]/70" : ""
                  }`}
                >
                  {s}
                </button>
              </li>
            );
          })}
        </ul>

        {links.length > 0 && (
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
            {links.map((l) => (
              <li key={l.key}>
                <Link href={l.href} onClick={onClose} className="text-[16px] font-medium underline underline-offset-4 decoration-[#c5bfb6]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {results.length > 0 ? (
          <ul className="mt-11 grid grid-cols-2 gap-x-4 gap-y-6 md:mt-16 lg:grid-cols-4 lg:gap-7">
            {results.map((r) => (
              <li key={r.key}>
                <Link href={r.href} onClick={onClose} className="group block">
                  <Image
                    src={r.image}
                    alt=""
                    width={300}
                    height={300}
                    className="mb-4 h-[150px] w-auto object-contain object-left transition-opacity duration-300 group-hover:opacity-80 md:h-[190px]"
                  />
                  <p className="text-[16px] font-medium font-tight tracking-[-0.01em] md:text-[17px]">{r.label}</p>
                  <p className="text-[14px] text-muted">{r.sub}</p>
                  <p className="text-[15px] font-medium">From LKR {rupees.format(r.price)}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-12 text-[16px] text-mid">
            Nothing found yet.{" "}
            <Link href={`/shop?q=${encodeURIComponent(query)}`} onClick={onClose} className="font-medium text-black underline underline-offset-4">
              Search the whole shop
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
