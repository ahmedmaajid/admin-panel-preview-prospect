"use client";

import Image from "next/image";
import { cloudinaryImageDelivery, isCloudinaryImage } from "@/lib/cloudinary-image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useStorefrontCategories } from "@/lib/use-storefront-categories";

const rupees = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });


export default function SearchOverlay({ open, onClose }) {
  const COLLECTIONS = useStorefrontCategories();
  const inputId = useId();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);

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

  const q = query.trim();

  useEffect(() => {
    if (!open || q.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(false);
      try {
        const response = await fetch(`/api/products/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        setResults(data.products || []);
      } catch (error) {
        if (error.name !== "AbortError") {
          setResults([]);
          setSearchError(true);
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, q]);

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
            onChange={(e) => {
              setQuery(e.target.value);
              setResults([]);
              setSearching(false);
              setSearchError(false);
            }}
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
        ) : searching ? (
          <p className="mt-8 text-[15px] font-normal text-[#625f59]">Searching products…</p>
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
                <li key={r.id} className="min-w-0 bg-[#f2f0eb]">
                  <Link href={`/products/${r.slug}`} onClick={onClose} className="group flex h-full flex-col focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#111]">
                    <div className="relative aspect-square">
                      <Image src={cloudinaryImageDelivery(r.image, 320)} alt="" fill unoptimized={isCloudinaryImage(r.image)} sizes="(max-width: 639px) 48vw, 220px" className="object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none sm:p-3" />
                    </div>
                    <div className="flex flex-1 flex-col px-2 pt-2 pb-3 sm:px-4 sm:pb-5">
                      <p className="line-clamp-2 text-[13px] leading-[1.25] font-normal tracking-[-0.015em] text-[#111] sm:text-[15px]">{r.name}</p>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-[1.35] font-normal text-[#77746e] sm:mt-1.5 sm:text-[12px]">{r.meta}</p>
                      <p className="mt-auto pt-2 text-right font-montreal text-[11px] leading-[1.4] font-normal tracking-[-0.015em] text-[#393732] sm:pt-3 sm:text-[13px]">{r.quoteOnly ? "Request a quote" : `From LKR ${rupees.format(r.price)}`}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : searchError ? (
          <p className="mt-8 text-[15px] font-normal text-[#111]">Search is temporarily unavailable. Please try again.</p>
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
