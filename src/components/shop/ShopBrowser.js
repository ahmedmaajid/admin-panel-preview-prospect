"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import CollectionCard from "@/components/home/CollectionCard";
import SelectionLabel from "@/components/ui/SelectionLabel";

function buildPriceBands(products) {
  const prices = products.map((product) => product.basePrice).filter(Number.isFinite);
  if (!prices.length) return [];
  const min = Math.min(...prices);
  const step = (Math.max(...prices) - min) / 3;
  const low = Math.round((min + step) / 100) * 100;
  const high = Math.round((min + step * 2) / 100) * 100;
  const format = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });
  return [
    { id: `under-${low}`, label: `Under Rs ${format.format(low)}`, match: (price) => price < low },
    { id: `${low}-${high}`, label: `Rs ${format.format(low)} to ${format.format(high)}`, match: (price) => price >= low && price <= high },
    { id: `above-${high}`, label: `Above Rs ${format.format(high)}`, match: (price) => price > high },
  ].filter((band) => prices.some(band.match));
}

const SORTS = [
  { id: "bestsellers", label: "Best sellers" },
  { id: "new", label: "New arrivals" },
  { id: "price-asc", label: "Price low to high" },
  { id: "price-desc", label: "Price high to low" },
];

const list = (params, key) => (params.get(key) || "").split(",").filter(Boolean);

function countFilters(params) {
  return ["category", "layout", "cover", "binding", "pages", "colour", "price"].reduce((sum, key) => sum + list(params, key).length, 0) + (params.get("personal") === "1" ? 1 : 0);
}

export default function ShopBrowser({ products, categories, initialCategory = null }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});
  const [openedGroup, setOpenedGroup] = useState("category");
  const queryKey = params.toString();
  const filterKey = `${pathname}?${queryKey}`;
  const [seen, setSeen] = useState(filterKey);
  const [shown, setShown] = useState(12);
  if (seen !== filterKey) {
    setSeen(filterKey);
    setShown(12);
  }
  const compact = params.get("view") === "single";
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);
  const panelRef = useRef(null);

  const priceBands = useMemo(() => buildPriceBands(products), [products]);
  const groups = useMemo(() => buildGroups(products, categories, priceBands), [products, categories, priceBands]);
  const filterParams = useMemo(() => {
    const current = new URLSearchParams(queryKey);
    if (initialCategory) {
      current.set("category", initialCategory);
    }
    return current;
  }, [initialCategory, queryKey]);
  const activeCount = countFilters(filterParams);
  const sort = filterParams.get("sort") || "bestsellers";
  const searchTerm = (filterParams.get("q") || "").trim();

  const visible = useMemo(() => {
    const filtered = products.filter((product) => matches(product, filterParams, priceBands));
    const ranked = [...filtered].sort((a, b) => compare(a, b, sort));
    return ranked;
  }, [products, filterParams, priceBands, sort]);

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
    ? categories.find((category) => category.id === categoryOn[0])
    : null;
  const allActive = categoryOn.length === 0;
  const selected = groups.flatMap((group) => {
    if (group.id === "personal") return filterParams.get("personal") === "1" ? [group.options[0]?.label || "Personalisable"] : [];
    return list(filterParams, group.id).map((id) => group.options.find((option) => option.id === id)?.label).filter(Boolean);
  });

  return (
    <div className="mt-6 mb-20 w-full min-w-0 max-w-full font-glacial tracking-[-0.015em] text-[#111]">
      <header className="px-5 pt-16 pb-10 md:px-10 md:pt-24 md:pb-14">
        <h1 className="font-serif text-[42px] leading-[0.98] font-normal tracking-[-0.02em] italic sm:text-[52px]">{activeCategory?.label || "Shop all"}</h1>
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
          <ul aria-label="Products" className={`grid w-full min-w-0 gap-1 ${compact ? "grid-cols-1 lg:grid-cols-4" : "grid-cols-2 lg:grid-cols-5"}`}>
            {visible.slice(0, shown).map((product) => (
              <li key={product.slug} className="min-w-0">
                <CollectionCard product={product} listing />
              </li>
            ))}
          </ul>
          {shown < visible.length && (
            <div className="flex justify-center py-12">
              <button type="button" onClick={() => setShown((count) => count + 12)} className="h-8 rounded-full border border-[#111] px-5 text-[13px] font-normal transition-colors hover:bg-ink/5">
                Load more
              </button>
            </div>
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

function buildGroups(products, categories, priceBands) {
  const present = (pick) => {
    const map = new Map();
    products.forEach((product) => {
      pick(product).forEach((option) => {
        if (option?.id) map.set(option.id, option);
      });
    });
    return [...map.values()];
  };
  const groups = [
    { id: "category", label: "Category", options: categories },
    { id: "layout", label: "Layout", options: present((product) => [{ id: product.layout, label: product.layoutLabel }]) },
    { id: "cover", label: "Cover type", options: present((product) => product.covers) },
    { id: "binding", label: "Binding", options: present((product) => product.bindings) },
    { id: "pages", label: "Inside pages", options: present((product) => product.pages) },
    { id: "colour", label: "Cover colour", options: present((product) => product.colours) },
    {
      id: "price",
      label: "Price",
      options: priceBands,
    },
  ];
  if (products.some((product) => product.personal)) {
    groups.push({ id: "personal", label: "Personalisable", options: [{ id: "yes", label: "Personalisable" }] });
  }
  return groups.filter((group) => group.options.length);
}

function matches(product, params, priceBands) {
  const has = (key, value) => {
    const chosen = list(params, key);
    return !chosen.length || chosen.includes(value);
  };
  const covers = list(params, "cover");
  const bindings = list(params, "binding");
  const pages = list(params, "pages");
  const colours = list(params, "colour");
  const prices = list(params, "price");
  const categories = list(params, "category");
  const terms = (params.get("q") || "").toLowerCase().replace(/-/g, " ").trim().split(/\s+/).filter(Boolean);
  const searchText = [product.name, product.category, product.categoryLabel, ...(product.categoryIds || []), product.layout, product.layoutLabel, product.shortDescription, product.description]
    .filter(Boolean).join(" ").replace(/-/g, " ").toLowerCase();
  return (
    terms.every((term) => searchText.includes(term)) &&
    (!categories.length || categories.some((id) => (product.categoryIds || [product.category]).includes(id))) &&
    has("layout", product.layout) &&
    (!covers.length || covers.some((id) => product.covers.some((item) => item.id === id))) &&
    (!bindings.length || bindings.some((id) => product.bindings.some((item) => item.id === id))) &&
    (!pages.length || pages.some((id) => product.pages.some((item) => item.id === id))) &&
    (!colours.length || colours.some((id) => product.colours.some((item) => item.id === id))) &&
    (!prices.length || prices.some((id) => priceBands.find((band) => band.id === id)?.match(product.basePrice))) &&
    (params.get("personal") === "1" ? product.personal : true)
  );
}

function compare(a, b, sort) {
  if (sort === "price-asc") return a.basePrice - b.basePrice;
  if (sort === "price-desc") return b.basePrice - a.basePrice;
  if (sort === "new") return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
  return Number(b.bestseller) - Number(a.bestseller);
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
