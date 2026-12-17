"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import CollectionCard from "@/components/home/CollectionCard";
import SelectionLabel from "@/components/ui/SelectionLabel";
import PlannerShop from "./PlannerShop";
import { plannerProductHref } from "@/config/planner-layouts";

const SORTS = [
  { id: "bestsellers", label: "Best sellers" },
  { id: "new", label: "New arrivals" },
  { id: "price-asc", label: "Price low to high" },
  { id: "price-desc", label: "Price high to low" },
];

const LAYOUT_CARDS = [
  { id: "daily", label: "Daily planner", image: "daily.jpeg", detail: "Plan each day" },
  { id: "weekly", label: "Weekly planner", image: "weekly.jpeg", detail: "See your week together" },
  { id: "notebook-planner", label: "Notebook planner", image: "notebook-planner.jpeg", detail: "Room for plans and notes" },
  { id: "dated-full", label: "Full-page diary", image: "dated-full.png", detail: "One page per day" },
  { id: "dated-half", label: "Half-page diary", image: "dated-half.png", detail: "Two days per page" },
];

const list = (params, key) => (params.get(key) || "").split(",").filter(Boolean);

function countFilters(params) {
  return ["category", "layout", "cover", "binding", "pages", "colour", "price"].reduce((sum, key) => sum + list(params, key).length, 0) + (params.get("personal") === "1" ? 1 : 0);
}

export default function ShopBrowser(props) {
  if (props.initialData.plannerJourneys) return <ShopAllCollections collections={props.initialData.plannerJourneys} />;
  return props.initialData.plannerJourney ? <PlannerShop catalogue={props.initialData.plannerJourney} /> : <ClassicShopBrowser {...props} />;
}

function ShopAllCollections({ collections }) {
  const params = useSearchParams();
  const requestedLayout = params.get("layout");

  useEffect(() => {
    if (requestedLayout !== "notebook-planner") return;
    const section = document.getElementById("shop-all-notebooks");
    if (!section) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
  }, [requestedLayout]);

  return <main className="mx-auto min-h-[70vh] max-w-[1440px] px-5 pt-24 pb-20 font-glacial text-[#111] md:px-10 md:pt-32">
    <header className="max-w-2xl">
      <h1 className="font-serif text-[42px] leading-none font-normal italic md:text-[56px]">Shop all</h1>
      <p className="mt-4 font-montreal text-[16px] leading-relaxed text-mid">Explore our premium collection, year planners and notebooks. Choose the format that suits you, then make it your own.</p>
    </header>
    <div className="mt-16 space-y-20">
      {collections.map(({ key, label, journey, href }) => <section key={key} id={`shop-all-${key}`} aria-labelledby={`shop-all-${key}`} className="scroll-mt-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <div><h2 id={`shop-all-${key}`} className="font-serif text-[32px] leading-none font-normal italic md:text-[40px]">{label}</h2><p className="mt-3 max-w-xl text-[14px] leading-relaxed text-mid">{key === "premium" ? "Distinctive materials and colours for a more considered finish." : key === "planners" ? "Choose your inner layout, then find a cover and add your personal touches." : "A flexible place for notes, ideas and everything in between."}</p></div>
          <Link href={href} className="shrink-0 text-[13px] underline underline-offset-4">View {label}</Link>
        </div>
        <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-5">
          {journey.layouts.map((layout) => <li key={`${key}-${layout.slug}-${layout.id}`} className="min-w-0"><CollectionCard product={{ slug: layout.slug, name: layout.shortLabel || layout.label, shortDescription: layout.detail, basePrice: layout.price, image: layout.image, imageAlt: `${layout.label} inner page layout`, href: key === "premium" ? plannerProductHref(layout) : `${href}?layout=${encodeURIComponent(layout.id)}` }} listing imageSizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw" /></li>)}
        </ul>
      </section>)}
    </div>
  </main>;
}

function ClassicShopBrowser({ initialData, initialCategory = null, categoryLabel }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const categories = initialData.categories;
  const facets = initialData.facets;
  const [items, setItems] = useState(initialData.products);
  const [pagination, setPagination] = useState(initialData.pagination);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState("");
  const moreRequest = useRef(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});
  const [openedGroup, setOpenedGroup] = useState("category");
  const queryKey = params.toString();
  const compact = params.get("view") === "single";
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);
  const panelRef = useRef(null);

  const filterParams = useMemo(() => {
    const current = new URLSearchParams(queryKey);
    if (initialCategory) {
      current.set("category", initialCategory);
    }
    return current;
  }, [initialCategory, queryKey]);
  const groups = [
    { id: "category", label: "Category", options: facets.categories },
    { id: "layout", label: "Layout", options: facets.layout },
    { id: "cover", label: "Cover type", options: facets.cover },
    { id: "binding", label: "Binding", options: facets.binding },
    { id: "pages", label: "Inside pages", options: facets.pages },
    { id: "colour", label: "Cover colour", options: facets.colour },
    { id: "price", label: "Price", options: facets.price },
    ...(facets.personal ? [{ id: "personal", label: "Personalisable", options: [{ id: "yes", label: "Personalisable" }] }] : []),
  ].filter((group) => group.options.length);
  const activeCount = countFilters(filterParams);
  const sort = filterParams.get("sort") || "bestsellers";
  const searchTerm = (filterParams.get("q") || "").trim();

  const visible = items;

  useEffect(() => () => moreRequest.current?.abort(), []);

  const loadMore = async () => {
    if (loadingMore || !pagination.hasMore) return;
    const controller = new AbortController();
    moreRequest.current = controller;
    setLoadingMore(true);
    setMoreError("");
    const query = new URLSearchParams(filterParams);
    query.set("page", String(pagination.page + 1));
    query.set("limit", "20");
    try {
      const response = await fetch(`/api/products?${query}`, { signal: controller.signal });
      if (!response.ok) throw new Error("Request failed");
      const data = await response.json();
      setItems((current) => [...current, ...data.products]);
      setPagination(data.pagination);
    } catch (error) {
      if (error.name !== "AbortError") setMoreError("Could not load more products. Please try again.");
    } finally {
      if (moreRequest.current === controller) {
        moreRequest.current = null;
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    if (!sortOpen) return undefined;
    const onPointer = (event) => {
      if (!sortRef.current?.contains(event.target)) setSortOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [sortOpen]);

  useEffect(() => {
    if (!open) return undefined;
    const root = panelRef.current;
    const focusable = () =>
      [...root.querySelectorAll('button, input, select, a, [tabindex]:not([tabindex="-1"])')].filter((node) => !node.disabled);
    focusable()[0]?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const scrollY = window.scrollY;
    const previous = document.body.style.cssText;
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.cssText = previous;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  const urlFor = (next) => {
    const query = new URLSearchParams(queryKey);
    if (Object.keys(next).some((key) => key !== "page" && key !== "view")) query.delete("page");
    Object.entries(next).forEach(([key, value]) => {
      if (!value) query.delete(key);
      else query.set(key, value);
    });
    let targetPath = pathname;
    if (Object.hasOwn(next, "category")) {
      const chosen = (query.get("category") || "").split(",").filter(Boolean);
      const knownCategory = categories.find((category) => category.id === chosen[0]);
      if (chosen.length === 1 && knownCategory) {
        targetPath = knownCategory.href;
        query.delete("category");
      } else {
        targetPath = "/shop";
      }
    }
    if (!targetPath.startsWith("/shop")) targetPath = "/shop";
    const text = query.toString();
    return text ? `${targetPath}?${text}` : targetPath;
  };
  const write = (next) => router.push(urlFor(next), { scroll: false });
  const clearAppliedFilters = () => write({ category: "", layout: "", cover: "", binding: "", pages: "", colour: "", price: "", personal: "", q: "" });

  const openPanel = () => {
    setDraft({
      category: list(filterParams, "category"),
      layout: list(filterParams, "layout"),
      cover: list(filterParams, "cover"),
      binding: list(filterParams, "binding"),
      pages: list(filterParams, "pages"),
      colour: list(filterParams, "colour"),
      price: list(filterParams, "price"),
      personal: filterParams.get("personal") === "1",
    });
    setOpenedGroup(groups[0]?.id || "category");
    setOpen(true);
  };

  const toggleDraft = (group, id) => {
    setDraft((current) => {
      const values = current[group] || [];
      return { ...current, [group]: values.includes(id) ? values.filter((item) => item !== id) : [...values, id] };
    });
  };

  const apply = () => {
    write({
      category: (draft.category || []).join(","),
      layout: (draft.layout || []).join(","),
      cover: (draft.cover || []).join(","),
      binding: (draft.binding || []).join(","),
      pages: (draft.pages || []).join(","),
      colour: (draft.colour || []).join(","),
      price: (draft.price || []).join(","),
      personal: draft.personal ? "1" : "",
    });
    setOpen(false);
  };

  const clear = () => {
    setDraft({ category: [], layout: [], cover: [], binding: [], pages: [], colour: [], price: [], personal: false });
  };

  const draftCount =
    ["category", "layout", "cover", "binding", "pages", "colour", "price"].reduce((sum, key) => sum + (draft[key]?.length || 0), 0) +
    (draft.personal ? 1 : 0);
  const categoryOn = list(filterParams, "category");
  const activeCategory = categoryOn.length === 1
    ? categories.find((category) => category.id === categoryOn[0]) || (categoryLabel ? { label: categoryLabel } : null)
    : null;
  const allActive = categoryOn.length === 0;
  const selected = groups.flatMap((group) => {
    if (group.id === "personal") return filterParams.get("personal") === "1" ? [group.options[0]?.label || "Personalisable"] : [];
    return list(filterParams, group.id).map((id) => group.options.find((option) => option.id === id)?.label).filter(Boolean);
  });

  return (
    <div className="mt-6 mb-20 w-full min-w-0 max-w-full font-glacial tracking-[-0.015em] text-[#111]">
      <header className="px-5 pt-16 pb-10 md:px-10 md:pt-24 md:pb-14">
        <h1 id="shop-title" className="font-serif text-[42px] leading-[0.98] font-normal tracking-[-0.02em] italic sm:text-[52px]">{activeCategory?.label || "Shop all"}</h1>
        {searchTerm && (
          <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-[14px] font-normal">
            <p className="min-w-0 break-words">Results for &quot;{searchTerm}&quot;</p>
            <Link href={urlFor({ q: "" })} scroll={false} className="shrink-0 underline underline-offset-4">Clear search</Link>
          </div>
        )}
        <p className="mt-4 max-w-[22rem] font-glacial text-[14px] leading-[1.5] font-normal">
          {activeCategory
            ? `Browse ${activeCategory.label.toLowerCase()} and use the filters to narrow by layout, cover, binding and price.`
            : "Planners, notebooks and gifts for the year ahead. Choose a layout, a cover and a binding, then add your name in foil. Each one is made to order and personalised for you."}
        </p>
      </header>

      {LAYOUT_CARDS.some(card => facets.layout.some(option => option.id === card.id)) && (
        <section aria-labelledby="layout-cards-title" className="px-5 pb-8 md:px-10 md:pb-10">
          <div className="mb-4 flex items-center justify-between gap-4 font-montreal">
            <h2 id="layout-cards-title" className="text-[15px] font-medium">Choose your inner layout</h2>
            {list(filterParams, "layout").length > 0 && <Link href={urlFor({ layout: "" })} scroll={false} className="text-[12px] underline underline-offset-4">All layouts</Link>}
          </div>
          <div className="grid max-w-[1000px] grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {LAYOUT_CARDS.filter(card => facets.layout.some(option => option.id === card.id)).map(card => {
              const on = list(filterParams, "layout").includes(card.id);
              return <Link key={card.id} href={urlFor({ layout: on ? "" : card.id })} scroll={false} aria-current={on ? "true" : undefined} className={`group overflow-hidden rounded-sm border bg-neutral-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black ${on ? "border-black" : "border-neutral-200 hover:border-neutral-400"}`}>
                <div className="relative aspect-[4/3] bg-[#faf6ef]">
                  <Image src={`/images/layouts/${card.image}`} alt="" fill sizes="(min-width: 1024px) 190px, (min-width: 640px) 30vw, 45vw" className="object-contain" />
                </div>
                <div className="px-3 py-3">
                  <p className="font-montreal text-[13px] font-medium">{card.label}</p>
                  <p className="mt-1 text-[12px] leading-snug text-neutral-600">{card.detail}</p>
                </div>
              </Link>;
            })}
          </div>
        </section>
      )}

      <div className="flex w-full min-w-0 flex-col gap-5 bg-[#f6f5f2] px-5 py-4 md:flex-row md:items-center md:justify-between md:px-10">
        <nav aria-label="Shop categories" className="flex w-full min-w-0 flex-nowrap gap-5 overflow-x-auto whitespace-nowrap md:flex-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href={urlFor({ category: "" })}
            scroll={false}
            aria-current={allActive ? "page" : undefined}
            className={`shrink-0 text-[14px] font-normal ${allActive ? "underline" : ""}`}
          >
            All
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={urlFor({ category: category.id })}
              scroll={false}
              aria-current={categoryOn.length === 1 && categoryOn[0] === category.id ? "page" : undefined}
              className={`shrink-0 text-[14px] font-normal ${categoryOn.length === 1 && categoryOn[0] === category.id ? "underline" : ""}`}
            >
              {category.label}
            </Link>
          ))}
        </nav>
        <div className="flex w-full min-w-0 items-center justify-between gap-2 text-[14px] font-normal md:w-auto md:shrink-0 md:justify-start md:gap-4">
          <button type="button" onClick={openPanel} className="inline-flex items-center gap-2" aria-haspopup="dialog" aria-label={activeCount ? `Filter (${activeCount})` : "Filter"}>
            <FilterIcon />
            Filter{activeCount > 0 && <span aria-live="polite">(<SelectionLabel active replayKey={activeCount} tone="purple">{activeCount}</SelectionLabel>)</span>}
          </button>
          <div ref={sortRef} className="relative">
            <button
              type="button"
              aria-label="Sort"
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((open) => !open)}
              className="font-glacial text-[14px] font-normal"
            >
              {SORTS.find((option) => option.id === sort)?.label || "Best sellers"}
            </button>
            {sortOpen && (
              <ul role="listbox" aria-label="Sort" className="absolute top-full right-0 z-30 mt-2 min-w-44 bg-[#f6f5f2] py-1">
                {SORTS.map((option) => {
                  const on = option.id === sort;
                  return (
                    <li key={option.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={on}
                        onClick={() => {
                          write({ sort: option.id === "bestsellers" ? "" : option.id });
                          setSortOpen(false);
                        }}
                        className={`block w-full px-3 py-2 text-left font-glacial text-[13px] font-normal ${on ? "underline" : ""}`}
                      >
                        {option.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1" role="group" aria-label="View">
            <button type="button" aria-label="Wider grid" aria-pressed={!compact} onClick={() => write({ view: "" })} className="p-1">
              <GridIcon cells={4} on={!compact} />
            </button>
            <button type="button" aria-label="Narrower grid" aria-pressed={compact} onClick={() => write({ view: "single" })} className="p-1">
              <GridIcon cells={2} on={compact} />
            </button>
          </div>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="mb-[2px] flex items-center justify-between gap-4 bg-[#f6f5f2] px-5 py-2.5 md:px-10">
          <p className="min-w-0 break-words font-glacial text-[12px] leading-[1.4] font-normal text-[#111]">
            {selected.length} selected. {selected.join(", ")}
          </p>
          <button
            type="button"
            onClick={clearAppliedFilters}
            className="shrink-0 font-glacial text-[12px] font-normal text-[#111] underline"
          >
            Clear all
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="px-5 py-24 text-center md:px-10">
          <p className="text-[16px] font-normal">Nothing matches these filters.</p>
          <button type="button" onClick={clearAppliedFilters} className="mt-4 text-[14px] underline">
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <ul id="shop-products" aria-label="Products" aria-busy={loadingMore} className={`grid w-full min-w-0 gap-1 ${compact ? "grid-cols-1 lg:grid-cols-4" : "grid-cols-2 lg:grid-cols-5"}`}>
            {visible.map((product, index) => (
              <li key={product.slug} className="min-w-0">
                <CollectionCard product={product} listing priority={index < 2} imageSizes={compact ? "(max-width: 1023px) 100vw, 25vw" : "(max-width: 1023px) 50vw, 20vw"} />
              </li>
            ))}
          </ul>
          <p role="status" className="sr-only">{visible.length} of {pagination.total} products shown.</p>
          {(pagination.hasMore || moreError || initialData.pagination.page > 1) && (
            <nav aria-label="Product pagination" className="flex flex-col items-center gap-3 py-12">
              {initialData.pagination.page > 1 && <Link href={urlFor({ page: initialData.pagination.page > 2 ? String(initialData.pagination.page - 1) : "" })} className="text-[13px] underline">Previous page</Link>}
              {pagination.hasMore && <a
                href={urlFor({ page: String(pagination.page + 1) })}
                aria-controls="shop-products"
                aria-disabled={loadingMore || undefined}
                onClick={(event) => {
                  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  loadMore();
                }}
                className={`inline-flex h-8 items-center rounded-full border border-[#111] px-5 text-[13px] font-normal transition-colors hover:bg-ink/5 ${loadingMore ? "cursor-wait opacity-50" : ""}`}
              >
                {loadingMore ? "Loading…" : "Load more"}
              </a>}
              {moreError && <p role="alert" className="text-[13px] text-mid">{moreError}</p>}
            </nav>
          )}
        </>
      )}

      <div
        className={`fixed inset-0 z-[70] transition-all duration-500 ease-in-out ${open ? "visible opacity-100" : "invisible opacity-0 pointer-events-none"}`}
        aria-hidden={!open}
      >
        <button type="button" aria-label="Close filters" tabIndex={open ? 0 : -1} className="fixed inset-0 bg-[#fbf7ef]/50" onClick={() => setOpen(false)} />
      </div>
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Filter"
        aria-hidden={!open}
        inert={!open}
        className={`fixed right-0 top-0 z-[71] flex h-dvh w-full max-w-[596px] flex-col gap-12 bg-[#f7f5f2] px-4 pt-5 pb-4 font-glacial tracking-[-0.015em] text-black shadow-[-4px_0_60px_rgba(0,0,0,0.03)] transition-all duration-500 ease-in-out md:gap-8 md:px-8 md:pt-[31px] md:pb-10 ${open ? "visible translate-x-0" : "invisible translate-x-full"}`}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-montreal text-[28px] leading-none font-normal tracking-[-0.035em]">Filter</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="flex size-6 items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6 6L18 18" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 scroll-smooth overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:#c9c3b8_transparent] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#c9c3b8] hover:[&::-webkit-scrollbar-thumb]:bg-[#a39d93]">
          <div className="grid gap-5">
            {groups.map((group) => {
              const expanded = openedGroup === group.id;
              return (
                <section key={group.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between p-0 text-left  text-sm leading-[1.3] font-medium"
                    aria-expanded={expanded}
                    onClick={() => setOpenedGroup(expanded ? "" : group.id)}
                  >
                    {group.label}
                    <span aria-hidden="true" className="relative flex size-4 items-center justify-center">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="absolute">
                        <path d="M2.5 8H13.5" stroke="black" strokeWidth="1" />
                      </svg>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className={`absolute transition-transform duration-300 ease-[cubic-bezier(0.22,0.7,0.2,1)] motion-reduce:transition-none ${expanded ? "scale-y-0" : "scale-y-100"}`}>
                        <path d="M8 2.5V13.5" stroke="black" strokeWidth="1" />
                      </svg>
                    </span>
                  </button>
                  <div className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,0.7,0.2,1)] motion-reduce:transition-none ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <ul className={`min-h-0 overflow-hidden transition-opacity duration-300 motion-reduce:transition-none ${expanded ? "pt-5 opacity-100" : "pt-0 opacity-0"}`}>
                      {group.options.map((option) => {
                        const checked = group.id === "personal" ? Boolean(draft.personal) : (draft[group.id] || []).includes(option.id);
                        return (
                          <li key={option.id}>
                            <label className="flex cursor-pointer items-center gap-3 border-b border-[#e4e0da] px-1 py-3 text-[12px] leading-none font-normal text-[#111]">
                              <span className="relative size-[15px] shrink-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => (group.id === "personal" ? setDraft((current) => ({ ...current, personal: !current.personal })) : toggleDraft(group.id, option.id))}
                                  className={`size-[15px] appearance-none rounded-none border border-[#111] transition-[background-color,border-color,outline-color] duration-250 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-purple ${option.hex ? "checked:outline checked:outline-1 checked:outline-offset-2 checked:outline-brand-purple" : "bg-transparent checked:border-brand-purple checked:bg-brand-purple/15"}`}
                                  style={option.hex ? { backgroundColor: option.hex } : undefined}
                                />
                                {!option.hex && <svg viewBox="0 0 15 15" aria-hidden="true" className={`pointer-events-none absolute inset-0 text-brand-purple transition-[opacity,transform] duration-200 motion-reduce:transition-none ${checked ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}>
                                  <path d="M3.5 7.6 6.1 10.2 11.5 4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
                                </svg>}
                              </span>
                              {option.label}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
        <div className="mt-auto grid grid-cols-2 gap-3">
          <button type="button" onClick={apply} className="h-9 whitespace-nowrap rounded-full border border-[#111] bg-[#e4e0da] px-5 font-glacial text-[13px] leading-none font-normal text-[#111] transition-opacity hover:opacity-80">
            {draftCount ? `Apply ${draftCount} ${draftCount === 1 ? "filter" : "filters"}` : "Apply"}
          </button>
          <button type="button" onClick={clear} className="h-9 whitespace-nowrap rounded-full border border-[#111] bg-transparent px-5 font-glacial text-[13px] leading-none font-normal text-[#111] transition-colors hover:bg-ink/5">
            Clear
          </button>
        </div>
      </aside>
    </div>
  );
}

function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 4h12M4 8h8M6 12h4" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function GridIcon({ cells, on }) {
  const cols = cells === 4 ? 2 : 1;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="text-[#111]">
      {Array.from({ length: cells }, (_, index) => (
        <rect key={index} x={2 + (index % cols) * 7} y={2 + Math.floor(index / cols) * 7} width="5" height="5" fill={on ? "currentColor" : "none"} stroke="currentColor" />
      ))}
    </svg>
  );
}
