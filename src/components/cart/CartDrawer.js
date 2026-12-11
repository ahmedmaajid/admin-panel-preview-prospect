"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { ADD_BAG_EVENT, BAG_COUNT_EVENT, BUY_NOW_EVENT, OPEN_BAG_EVENT } from "./bag";

import { calcLineTotal, DELIVERY_AREAS } from "@/config/pricing";
import { PRODUCT_CATEGORIES } from "@/lib/products";
import { cloudinaryImageDelivery } from "@/lib/cloudinary-image";
import { readJson, CHECKOUT_FORM_KEY } from "@/lib/checkout";
import { cartBulkDiscountMinor } from "@/lib/bulk-discount";
import { BAG_NOTE_KEY, NOTE_LIMIT, checkoutFormWithBagNote } from "@/lib/order-notes";

const money = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function rs(amount) {
  return money.format(amount);
}

const icon = "block fill-none stroke-current [stroke-width:1.5] [stroke-linecap:round] [stroke-linejoin:round]";

const emptyShops = [
  {
    href: PRODUCT_CATEGORIES.planners.href,
    label: "Shop planners",
    src: "/images/corporate/teams-offices.webp",
    alt: "Open planner on a wooden desk",
  },
  {
    href: PRODUCT_CATEGORIES.notebooks.href,
    label: "Shop notebooks",
    src: "/images/corporate/logo-printing.webp",
    alt: "Notebook with a name pressed into the cover",
  },
];

// The saved bag lives in localStorage, which the server cannot read. Until React has
// hydrated, render the bag as empty so the server HTML and the first client render match.
const noopSubscribe = () => () => {};

function currentLetteringMethods(item) {
  const product = item?.checkoutProduct;
  const custom = product?.customisation || {};
  return Array.isArray(product?.letteringMethods)
    ? product.letteringMethods
    : Array.isArray(custom.letteringMethods) ? custom.letteringMethods : [];
}

// Cart items can outlive catalogue changes. Keep their personalisation aligned
// with the live product before checkout sends them to the server.
function reconcileLetteringMethod(item) {
  const methods = currentLetteringMethods(item);
  const config = item?.config;
  if (!config || typeof config !== "object") return item;
  const method = typeof config.letteringMethod === "string" ? config.letteringMethod : "";
  const nextMethod = methods.length
    ? methods.includes(method) ? method : methods[0]
    : "";
  if (nextMethod === method) return item;
  return { ...item, config: { ...config, letteringMethod: nextMethod } };
}

function reconcileBag(items) {
  return Array.isArray(items) ? items.map(reconcileLetteringMethod) : [];
}

// Right-hand bag drawer from the Colour Press concept homepage.
export default function CartDrawer() {
  const titleId = useId();
  const router = useRouter();
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const notesRef = useRef(null);
  const lastFocus = useRef(null);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = JSON.parse(localStorage.getItem("cp-bag") || "[]");
      return reconcileBag(saved);
    } catch {
      return [];
    }
  });
  const [buyNow, setBuyNow] = useState(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notes, setNotes] = useState(() => {
    if (typeof window === "undefined") return "";
    try { return localStorage.getItem(BAG_NOTE_KEY) || ""; } catch { return ""; }
  });
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const savedItems = hydrated ? items : [];

  const lines = buyNow ?? savedItems;
  const needsPriceConfirmation = lines.some((item) => item.checkoutProduct?.pricingReview || item.checkoutProduct?.acceptingOrders === false);
  const qty = savedItems.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = lines.reduce((sum, item) => sum + calcLineTotal(item), 0);  // Delivery depends on the address, so it is added at checkout. The bag shows the lowest fee.
  const bulkDiscount = cartBulkDiscountMinor(lines, calcLineTotal) / 100;
  const deliveryFrom = Math.min(...DELIVERY_AREAS.map((a) => a.fee));
  const total = subtotal - bulkDiscount;
  const empty = lines.length === 0;

  const loaded = useRef(false);
  useEffect(() => {
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    localStorage.setItem("cp-bag", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(BAG_COUNT_EVENT, { detail: qty }));
  }, [qty]);

  useEffect(() => {
    const onOpen = () => {
      setBuyNow(null);
      try { setNotes(localStorage.getItem(BAG_NOTE_KEY) || ""); } catch { /* Keep the current draft. */ }
      setOpen(true);
    };
    const onAdd = (event) => {
      const item = event.detail;
      if (!item?.key) return;
      setBuyNow(null);
      try { setNotes(localStorage.getItem(BAG_NOTE_KEY) || ""); } catch { /* Keep the current draft. */ }
      setItems((current) => {
        const add = item.qty > 0 ? item.qty : 1;
        const existing = current.find((row) => row.key === item.key);
        if (!existing) return [...current, { ...item, qty: add }];
        return current.map((row) => (row.key === item.key ? { ...row, qty: row.qty + add } : row));
      });
    };
    const onBuy = (event) => {
      const item = event.detail;
      if (!item?.key) return;
      setBuyNow([{ ...item, qty: item.qty > 0 ? item.qty : 1 }]);
      setNotes("");
      setOpen(true);
    };
    const onSync = (event) => {
      if (Array.isArray(event.detail)) {
        setItems(event.detail);
        try { setNotes(localStorage.getItem(BAG_NOTE_KEY) || ""); } catch { /* Keep the current draft. */ }
      }
    };
    window.addEventListener("bag:sync", onSync);
    window.addEventListener(OPEN_BAG_EVENT, onOpen);
    window.addEventListener(ADD_BAG_EVENT, onAdd);
    window.addEventListener(BUY_NOW_EVENT, onBuy);
    return () => {
      window.removeEventListener("bag:sync", onSync);
      window.removeEventListener(OPEN_BAG_EVENT, onOpen);
      window.removeEventListener(ADD_BAG_EVENT, onAdd);
      window.removeEventListener(BUY_NOW_EVENT, onBuy);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("cart-open", open);
    // The drawer has its own <header>. Only the page chrome should go inert, or the close button cannot be clicked.
    const outside = document.querySelectorAll("[data-nav], main, footer");
    outside.forEach((el) => {
      if (open) el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    });

    if (!open) return undefined;

    lastFocus.current = document.activeElement;
    const focusTimer = window.setTimeout(() => {
      closeRef.current?.focus({ preventScroll: true });
    }, 60);

    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll("a[href], button, textarea, input")].filter(
        (el) => !el.disabled && el.offsetParent !== null,
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      root.classList.remove("cart-open");
      outside.forEach((el) => el.removeAttribute("inert"));
      if (lastFocus.current?.focus) lastFocus.current.focus({ preventScroll: true });
    };
  }, [open]);

  const changeQty = (index, delta) => {
    const update = (current) =>
      current.flatMap((item, i) => {
        if (i !== index) return [item];
        const next = item.qty + delta;
        return next < 1 ? [] : [{ ...item, qty: next }];
      });
    if (buyNow) {
      setBuyNow((current) => {
        const next = update(current ?? []);
        return next.length ? next : null;
      });
      return;
    }
    setItems(update);
  };

  const prepareCheckout = () => {
    const form = checkoutFormWithBagNote(readJson(sessionStorage, CHECKOUT_FORM_KEY, {}), notes);
    sessionStorage.setItem(CHECKOUT_FORM_KEY, JSON.stringify(form));
    if (buyNow) sessionStorage.setItem("cp-buy-now", JSON.stringify(lines));
    setOpen(false);
  };

  return (
    <div
      id="cart"
      aria-hidden={open ? undefined : true}
      className={`fixed inset-0 z-[80] overflow-hidden ${
        open ? "visible" : "invisible delay-500"
      }`}
    >
      <button
        type="button"
        aria-label="Close bag"
        tabIndex={open ? 0 : -1}
        onClick={() => setOpen(false)}
        className={`absolute inset-0 bg-[rgba(42,36,32,0.26)] transition-opacity duration-[450ms] ease-smooth ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`absolute inset-y-0 right-0 flex w-[min(92vw,440px)] flex-col bg-bg shadow-[-24px_0_60px_rgba(42,36,32,0.08)] outline-none transition-transform duration-500 ease-expo ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b border-hair px-6 py-5">
          <h2 id={titleId} className="text-[18px] font-medium">
            {buyNow ? "Checkout" : "Your Cart"}
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close bag"
            onClick={() => setOpen(false)}
            className="inline-grid size-10 place-items-center rounded-full text-ink"
          >
            <svg viewBox="0 0 24 24" className={`size-[22px] ${icon}`} aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 pt-1 pb-6">
          {empty ? (
            <div className="pt-8">
              <p className="text-[15px] text-mid">Your cart is empty.</p>
              <div className="mt-8 bg-tint p-4">
                <p className="text-[16px] font-medium text-ink">Explore Our Collections</p>
                <ul className="mt-4 grid grid-cols-2 gap-3">
                  {emptyShops.map((shop) => (
                    <li key={shop.href}>
                      <Link href={shop.href} onClick={() => setOpen(false)} className="block">
                        <span className="relative block aspect-[4/5] overflow-hidden bg-bg">
                          <Image src={shop.src} alt={shop.alt} fill sizes="180px" className="object-cover" />
                        </span>
                        <span className="mt-2.5 block text-[12px] font-medium text-ink uppercase">
                          {shop.label}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/shop"
                onClick={() => setOpen(false)}
                className="mt-6 flex h-8 w-full items-center justify-center bg-brand-navy px-6 font-montreal text-[13px] font-normal text-cream uppercase transition-colors hover:bg-brand-navy-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy-dark"
              >
                Continue shopping
              </Link>
            </div>
          ) : (
            <>
              <ul>
                {lines.map((item, index) => (
                  <li key={item.key} className="grid grid-cols-[76px_minmax(0,1fr)] gap-4 py-4">
                    <div className="grid aspect-[4/5] place-items-center rounded-[2px] bg-tint">
                      {item.img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cloudinaryImageDelivery(item.img, 320)} alt="" width={121} height={180} className="w-[58%]" />
                      ) : null}
                    </div>
                    <div>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-[15px] font-medium">{item.title}</p>
                        <p className="font-montreal text-[14.5px] whitespace-nowrap tabular-nums">{rs(item.price * item.qty)}</p>
                      </div>
                      <p className="mt-1 text-[13px] leading-normal text-subtle">{item.opts}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <div role="group" aria-label="Quantity" className="inline-flex h-[34px] items-center rounded-full bg-tint">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => changeQty(index, -1)}
                            className="grid size-[34px] place-items-center rounded-full hover:bg-[#ece6de]"
                          >
                            <svg viewBox="0 0 24 24" className={`size-[15px] ${icon}`} aria-hidden="true">
                              <path d="M5 12h14" />
                            </svg>
                          </button>
                          <span aria-live="polite" className="min-w-5 text-center text-[14px] tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => changeQty(index, 1)}
                            className="grid size-[34px] place-items-center rounded-full hover:bg-[#ece6de]"
                          >
                            <svg viewBox="0 0 24 24" className={`size-[15px] ${icon}`} aria-hidden="true">
                              <path d="M5 12h14" />
                              <path d="M12 5v14" />
                            </svg>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => changeQty(index, -item.qty)}
                          className="py-1.5 text-[13px] text-mid hover:text-ink"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-1.5">
                <button
                  type="button"
                  aria-expanded={notesOpen}
                  aria-controls="notesField"
                  onClick={() => {
                    setNotesOpen((value) => !value);
                    if (!notesOpen) window.setTimeout(() => notesRef.current?.focus(), 250);
                  }}
                  className="inline-flex items-center gap-2 py-2 text-[14px] text-ink"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block w-3 text-[16px] text-subtle transition-transform duration-[350ms] ease-smooth ${
                      notesOpen ? "rotate-45" : ""
                    }`}
                  >
                    +
                  </span>
                  Add order notes
                </button>
                <div
                  id="notesField"
                  className={`grid transition-[grid-template-rows] duration-[450ms] ease-expo ${
                    notesOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden">
                    <label className="sr-only" htmlFor="orderNotes">
                      Order notes
                    </label>
                    <textarea
                      ref={notesRef}
                      id="orderNotes"
                      rows={3}
                      maxLength={NOTE_LIMIT}
                      value={notes}
                      onChange={(event) => {
                        const value = event.target.value;
                        setNotes(value);
                        if (!buyNow) { try { localStorage.setItem(BAG_NOTE_KEY, value); } catch { /* The draft is still passed on when continuing. */ } }
                      }}
                      placeholder="Gift message, delivery details or anything we should know"
                      className="mt-1.5 block min-h-[84px] w-full resize-y rounded bg-tint px-3.5 py-3 text-[14px] text-ink outline-none placeholder:text-subtle"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {!empty && (
          <div className="bg-neutral-50 px-6 pt-4 pb-[calc(18px+env(safe-area-inset-bottom))] font-montreal shadow-[0_-1px_0_rgba(42,36,32,0.06)]">
            <dl>
              <div className="flex justify-between py-[3px] text-[14px] text-mid">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{rs(subtotal)}</dd>
              </div>
              {bulkDiscount > 0 && <div className="flex justify-between py-[3px] text-[14px] text-green-800"><dt>10% quantity discount</dt><dd className="tabular-nums">−{rs(bulkDiscount)}</dd></div>}
              <div className="flex justify-between py-[3px] text-[14px] text-mid">
                <dt>Delivery {rs(deliveryFrom)}. Pickup is free.</dt>
              </div>
              <div className="flex justify-between pt-2 text-[16px] font-medium text-ink">
                <dt>Total</dt>
                <dd className="tabular-nums">{rs(total)}</dd>
              </div>
            </dl>
            {<button
              type="button"
              onClick={() => {
                prepareCheckout();
                router.push(buyNow ? "/checkout?buy=1" : "/checkout");
              }}
              className="mt-4 flex w-full items-center justify-center rounded-full bg-[#e71880] px-[26px] py-[6px] text-[14px] font-medium text-[#fffdf9] transition-[background-color,scale] duration-[400ms] hover:bg-[#e71890] active:scale-[0.98]"
            >
              Continue to checkout
            </button>}
            {needsPriceConfirmation && <p className="mt-4 text-center text-[13px] leading-relaxed text-mid">Current prices are provisional. Our team will confirm payment details on WhatsApp.</p>}
            <a
              className="mt-2.5 flex w-full items-center justify-center rounded-full px-[26px] py-[6px] text-[14px] font-medium text-ink shadow-[inset_0_0_0_1px_#cfc3b6] transition-[background-color,scale] duration-[400ms] hover:bg-tint active:scale-[0.98]"
              href={buyNow ? "/checkout?buy=1" : "/checkout"}
              onClick={prepareCheckout}
            >
              <svg viewBox="0 0 24 24" className={`mr-2 size-[18px] ${icon}`} aria-hidden="true">
                <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
              </svg>
              Order via WhatsApp
            </a>
            {!needsPriceConfirmation && <p className="mt-3 flex items-center justify-center gap-1.5 text-[12.5px] text-subtle">
              <svg viewBox="0 0 24 24" className={`size-3.5 ${icon}`} aria-hidden="true">
                <rect width="16" height="10" x="4" y="11" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              Review your details before confirming
            </p>}
          </div>
        )}
      </aside>
    </div>
  );
}
