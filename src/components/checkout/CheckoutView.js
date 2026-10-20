"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { calcLineTotal, DELIVERY_AREAS, FULFILMENT } from "@/config/pricing";
import {
  CHECKOUT_FORM_KEY,
  deliveryChoice,
  EMPTY_FORM,
  estimateText,
  GIFT_LIMIT,
  itemAddons,
  lkr,
  optionLine,
  orderTotals,
  personalLine,
  productFor,
  readJson,
  suggestAddons,
  validateForm,
  whatsAppHref,
} from "@/lib/checkout";
import { site } from "@/lib/site";
import { buildCheckoutPayload, CHECKOUT_FIELD_RULES, sanitizeCheckoutField, sanitizeCheckoutForm } from "@/lib/checkout-inputs";
import CheckoutCustomisation from "./CheckoutCustomisation";

const fieldClass =
  "w-full rounded-[8px] border border-[#E5E5E5] bg-white px-3 pt-2 pb-2 text-[15px] font-normal text-[#111] outline-none focus:border-[#CFCFCF]";

function Field({ id, label, value, onChange, error, autoComplete, type = "text" }) {
  return (
    <div>
      <label htmlFor={id} className={`${fieldClass} block ${error ? "border-[#CFCFCF]" : ""}`}>
        <span className="block text-[11px] font-normal text-[#111]">{label}</span>
        <input
          {...CHECKOUT_FIELD_RULES[id]}
          id={id}
          name={id}
          type={CHECKOUT_FIELD_RULES[id]?.type || type}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => onChange(sanitizeCheckoutField(id, event.target.value))}
          className="mt-0.5 w-full bg-transparent text-[15px] font-normal text-[#111] outline-none"
        />
      </label>
      {error && <p id={`${id}-error`} className="mt-1 text-[12px] font-normal text-[#111]">{error}</p>}
    </div>
  );
}

function RadioRow({ name, checked, onChange, title, detail }) {
  return (
    <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-[8px] border px-3 py-3 ${checked ? "border-[#CFCFCF]" : "border-[#E5E5E5]"}`}>
      <span>
        <span className="block text-[14px] font-medium text-[#111]">{title}</span>
        {detail && <span className="mt-0.5 block text-[13px] font-normal text-[#111]">{detail}</span>}
      </span>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-4 accent-[#111]" />
    </label>
  );
}

function PaymentMarks() {
  return <span className="inline-flex shrink-0 items-center gap-1.5" aria-label="Visa and Mastercard">
    <svg viewBox="0 0 34 22" role="img" aria-label="Visa" className="h-[22px] w-[34px] rounded-[4px] bg-white px-1 py-0.5">
      <path fill="#1A1F71" d="M12.9 15.9h-2.2l1.4-9h2.2l-1.4 9Zm8-8.8a5.7 5.7 0 0 0-2-.3c-2.2 0-3.7 1.2-3.7 2.8 0 1.2 1.1 1.9 2 2.3.9.4 1.2.7 1.2 1.1 0 .6-.7.9-1.3.9-.9 0-1.5-.1-2.3-.5l-.3-.2-.3 2c.5.2 1.5.4 2.6.4 2.4 0 3.9-1.2 3.9-2.9 0-1-.6-1.8-2-2.4-.9-.4-1.4-.7-1.4-1.1 0-.4.4-.8 1.4-.8.8 0 1.4.2 1.8.3l.2.1.3-1.8Zm3.6-.2h1.7l1.8 9h-2l-.3-1.4h-2.8l-.5 1.4h-2.3l3.2-7.8c.2-.7.7-1.2 1.2-1.2Zm-.9 5.8h1.8l-.7-3.4-.3.8-.8 2.6Z" />
      <path fill="#F7B600" d="m6.9 6.9 2.1 6.2.2 1.1c.9-2.2 1.7-4.6 2-7.3h2.2c-.5 3.3-1.8 6.5-3.8 9h-2L4.8 6.9h2.1Z" />
    </svg>
    <svg viewBox="0 0 34 22" role="img" aria-label="Mastercard" className="h-[22px] w-[34px] rounded-[4px] bg-white px-1 py-0.5">
      <circle cx="13" cy="11" r="7" fill="#EB001B" /><circle cx="21" cy="11" r="7" fill="#F79E1B" /><path fill="#FF5F00" d="M17 5.1a7 7 0 0 1 0 11.8 7 7 0 0 1 0-11.8Z" />
    </svg>
  </span>;
}

function PaymentButton({ children, onClick, disabled, className = "" }) {
  return <button type="button" onClick={onClick} disabled={disabled} aria-busy={disabled} className={`flex items-center justify-center gap-3 rounded-full bg-[#111] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#292929] disabled:cursor-wait disabled:opacity-65 ${className}`}>
    <span>{children}</span><PaymentMarks />
  </button>;
}

function Summary({ items, orderAddons, areaId, onQty, onRemove, onAddSuggest, onRemoveAddon, onEdit, editingLocked }) {
  const totals = orderTotals(items, orderAddons, areaId);
  const area = deliveryChoice(areaId);
  const ideas = suggestAddons(items, orderAddons);
  return (
    <div>
      <h2 className="text-[18px] font-medium text-[#111]">Your order</h2>
      <p className="mt-1 text-[14px] font-normal text-[#111]">
        {items.reduce((sum, item) => sum + item.qty, 0)} items, made for you.
      </p>
      <ul className="mt-4 divide-y divide-[#E5E5E5]">
        {items.map((item, index) => (
          <li key={item.key || index} className="flex gap-3 py-4">
            <div className="relative size-14 shrink-0 overflow-hidden bg-[#E7E1D6]">
              {item.img && <Image src={item.img} alt="" width={56} height={56} className="size-14 object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 flex-1 font-montreal text-[14px] font-medium leading-snug text-[#111]">{item.title}</p>
                <p className="shrink-0 whitespace-nowrap font-montreal text-[14px] font-normal tabular-nums text-[#111]">{lkr(calcLineTotal(item))}</p>
              </div>
              {optionLine(item) && <p className="mt-1 text-[13px] font-normal text-[#111]">{optionLine(item)}</p>}
              {personalLine(item) && <p className="mt-1 text-[13px] font-normal text-[#111]">{personalLine(item)}</p>}
              {productFor(item) && <button type="button" disabled={editingLocked} onClick={() => onEdit(index)} className="mt-2 inline-flex min-h-7 items-center rounded-full bg-brand-teal/10 px-3 font-montreal text-[12px] text-brand-teal-dark transition-colors hover:bg-brand-teal/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-teal-dark disabled:opacity-40">Edit customisation</button>}
              {itemAddons(item).map((row) => (
                <p key={row.name} className="mt-1 text-[13px] font-normal text-[#111]">
                  {row.name} {lkr(row.price)}
                </p>
              ))}
              <div className="mt-2 flex items-center gap-3">
                <div className="flex items-center gap-2 text-[14px] text-[#111]">
                  <button type="button" aria-label={`Reduce ${item.title}`} onClick={() => onQty(index, -1)} className="size-6">
                    -
                  </button>
                  <span>{item.qty}</span>
                  <button type="button" aria-label={`Increase ${item.title}`} disabled={item.qty >= 20} onClick={() => onQty(index, 1)} className="size-6 disabled:cursor-not-allowed">
                    +
                  </button>
                </div>
                <button type="button" onClick={() => onRemove(index)} className="text-[13px] font-normal text-[#111] underline">
                  Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-2 space-y-2 border-t border-[#E5E5E5] pt-4 text-[14px] font-normal text-[#111]">
        <p className="flex justify-between text-[16px] font-medium">
          <span>Subtotal</span>
          <span>{lkr(totals.subtotal)}</span>
        </p>
        {orderAddons.map((row) => (
          <p key={row.slug} className="flex justify-between">
            <span>{row.name}</span>
            <span className="flex items-center gap-3">
              {lkr(row.price)}
              <button type="button" onClick={() => onRemoveAddon(row.slug)} className="underline">
                Remove
              </button>
            </span>
          </p>
        ))}
        <p className="flex justify-between">
          <span>Delivery{area ? `, ${area.label}` : ""}</span>
          <span>{area ? lkr(area.fee) : "Select an area"}</span>
        </p>
        <p className="flex justify-between text-[16px] font-medium">
          <span>Total</span>
          <span>{lkr(totals.total)}</span>
        </p>
      </div>
      <p className="mt-4 text-[13px] font-normal leading-relaxed text-[#111]">{estimateText(items, areaId)}</p>
      {ideas.length > 0 && (
        <div className="mt-5">
          <p className="text-[14px] font-medium text-[#111]">Add a finishing touch</p>
          <ul className="mt-2 space-y-2">
            {ideas.map((row) => (
              <li key={row.slug} className="flex items-center justify-between text-[14px] font-normal text-[#111]">
                <span>
                  {row.name} {lkr(row.price)}
                </span>
                <button type="button" onClick={() => onAddSuggest(row)} className="underline">
                  Add
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const subscribe = (onStoreChange) => {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
};

function clientSnapshot(buy) {
  const bag = buy ? readJson(sessionStorage, "cp-buy-now", []) : readJson(localStorage, "cp-bag", []);
  return JSON.stringify({
    items: Array.isArray(bag) ? bag : [],
    form: readJson(sessionStorage, CHECKOUT_FORM_KEY, null),
    addons: readJson(sessionStorage, "cp-checkout-addons", []),
  });
}

export default function CheckoutView() {
  const router = useRouter();
  const params = useSearchParams();
  const buy = params.get("buy") === "1";
  const snapshot = useSyncExternalStore(subscribe, () => clientSnapshot(buy), () => null);
  if (!snapshot) {
    return (
      <div className="mx-auto min-h-screen max-w-[1040px] bg-white px-4 py-16">
        <div className="h-8 w-40 bg-[#F3F3F3]" />
        <div className="mt-8 h-64 bg-[#F7F7F7]" />
      </div>
    );
  }
  return <CheckoutForm buy={buy} initial={JSON.parse(snapshot)} router={router} />;
}

function CheckoutForm({ buy, initial, router }) {
  const [items, setItems] = useState(initial.items);
  const [form, setForm] = useState(() => sanitizeCheckoutForm({ ...EMPTY_FORM, ...(initial.form || {}) }));
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(1);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [orderAddons, setOrderAddons] = useState(Array.isArray(initial.addons) ? initial.addons : []);
  const [submitting, setSubmitting] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [createdOrderId, setCreatedOrderId] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);
  const [editNotice, setEditNotice] = useState("");
  const submissionLock = useRef(false);
  const submissionRequest = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(CHECKOUT_FORM_KEY, JSON.stringify(form));
    sessionStorage.setItem("cp-checkout-addons", JSON.stringify(orderAddons));
  }, [form, orderAddons]);

  const persist = (next) => {
    setItems(next);
    if (buy) sessionStorage.setItem("cp-buy-now", JSON.stringify(next));
    else {
      localStorage.setItem("cp-bag", JSON.stringify(next));
      window.dispatchEvent(new CustomEvent("bag:sync", { detail: next }));
    }
  };

  const saveCustomisation = (nextItem) => {
    if (submissionLock.current || createdOrderId || editingIndex === null) return;
    // Give the edited configuration its own identity so a future add-to-bag
    // action cannot merge the old choices into this updated line.
    const product = productFor(nextItem);
    persist(items.map((item, index) => index === editingIndex ? {
      ...nextItem, key: `${product.slug}|edited|${crypto.randomUUID()}`,
    } : item));
    setEditingIndex(null);
    setEditNotice("Customisation saved. Your order total has been updated.");
    setSubmissionMessage("");
  };

  const set = (key) => (value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setSubmissionMessage("");
  };
  const pickup = form.area === "pickup";
  const totals = orderTotals(items, orderAddons, form.area);
  const customer = { name: `${form.firstName} ${form.lastName}`.trim(), phone: form.phone };

  const goErrors = (next) => {
    setErrors(next);
    const first = Object.keys(next)[0];
    if (!first) return;
    const field = first === "area" ? document.querySelector('input[name="delivery"]') : document.getElementById(first);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const continueToPay = () => {
    const cleaned = sanitizeCheckoutForm(form);
    const next = validateForm(cleaned);
    if (Object.keys(next).length) {
      goErrors(next);
      return;
    }
    setErrors({});
    setForm(cleaned);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const pay = async () => {
    if (submissionLock.current || createdOrderId) return;
    const { payload, errors: next } = buildCheckoutPayload({ items, orderAddons, form });
    if (Object.keys(next).length) {
      setStep(1);
      goErrors(next);
      return;
    }
    setForm(sanitizeCheckoutForm(form));
    setErrors({});
    submissionLock.current = true;
    setSubmitting(true);
    setSubmissionMessage("");
    try {
      const body = JSON.stringify(payload);
      // Keep the same key when retrying the same order after a network error.
      if (submissionRequest.current?.body !== body) {
        submissionRequest.current = { body, key: crypto.randomUUID() };
      }
      // Your backend receives the validated checkout details at this endpoint.
      const response = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": submissionRequest.current.key },
        body,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof data?.message === "string" ? data.message : "We could not submit your order. Please try again.");
      }
      // Expected backend response: { orderId: "CP..." }. Saving is not payment.
      if (typeof data?.orderId !== "string" || !data.orderId.trim()) {
        throw new Error("We could not read the order confirmation. Please contact us before trying again.");
      }
      const selectedArea = deliveryChoice(form.area);
      const confirmation = {
        orderId: data.orderId,
        placedAt: data.placedAt || new Date().toISOString(),
        status: "pending",
        paymentStatus: data.paymentStatus || "unpaid",
        total: data.total,
        subtotal: data.subtotal,
        fulfilmentFee: data.fulfilmentFee,
        items: data.items || [],
        orderAddons: data.orderAddOns || [],
        customer: { name: `${form.firstName} ${form.lastName}`.trim(), email: form.email, phone: form.phone },
        fulfilment: {
          method: form.area === "pickup" ? "pickup" : "delivery",
          label: selectedArea?.label || "Delivery",
          address: form.area === "pickup" ? "" : [form.address, form.city, form.district, form.postal].filter(Boolean).join(", "),
        },
        billingAddress: form.billingDifferent ? [form.billAddress, form.billCity, form.billDistrict, form.billPostal].filter(Boolean).join(", ") : "",
        gift: form.gift,
        giftMessage: form.gift ? form.giftMessage : "",
        note: form.showNotes ? form.notes : "",
        estimate: estimateText(items, form.area),
        buyNow: buy,
      };
      sessionStorage.setItem("cp-order-confirmation", JSON.stringify(confirmation));
      router.replace(`/checkout/confirmed?order=${encodeURIComponent(data.orderId)}`);
    } catch (error) {
      setSubmissionMessage(error instanceof Error ? error.message : "We could not submit your order. Please try again.");
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  };

  if (!items.length) {
    return (
      <main className="grid min-h-screen place-items-center bg-white px-6 font-montreal text-[#111]">
        <div className="text-center">
          <p className="text-[18px] font-medium">Your bag is empty</p>
          <Link href="/shop" className="mt-4 inline-block text-[14px] underline">
            Back to shop
          </Link>
        </div>
      </main>
    );
  }

  const payLabel = submitting ? "Saving your order…" : createdOrderId ? "Order placed" : `Place order · ${lkr(totals.total)}`;

  return (
    <main className="min-h-screen bg-white font-montreal text-[#111]">
      <header className="flex items-center justify-between border-b border-[#EFEFEF] px-5 py-4 md:px-10">
        <Link href="/" className="text-[18px] font-medium">
          {site.shortName}
        </Link>
        <p className="text-[11px] font-medium uppercase">Secure checkout</p>
      </header>

      <div className="border-b border-[#EFEFEF] px-5 py-3 md:hidden">
        <button
          type="button"
          className="flex w-full items-center justify-between text-[15px] font-medium"
          aria-expanded={summaryOpen}
          onClick={() => setSummaryOpen((open) => !open)}
        >
          <span className="underline">{summaryOpen ? "Hide order summary" : "Show order summary"}</span>
          <span>{lkr(totals.total)}</span>
        </button>
        {summaryOpen && (
          <div className="pt-4">
            <Summary
              items={items}
              orderAddons={orderAddons}
              areaId={form.area}
              onEdit={setEditingIndex}
              editingLocked={submitting || !!createdOrderId}
              onQty={(index, delta) =>
                persist(items.flatMap((item, i) => (i === index ? (item.qty + delta < 1 ? [] : [{ ...item, qty: item.qty + delta }]) : [item])))
              }
              onRemove={(index) => persist(items.filter((_, i) => i !== index))}
              onAddSuggest={(row) => setOrderAddons((current) => [...current, { slug: row.slug, name: row.name, price: row.price }])}
              onRemoveAddon={(slug) => setOrderAddons((current) => current.filter((row) => row.slug !== slug))}
            />
          </div>
        )}
      </div>

      <div className="mx-auto grid max-w-[1080px] gap-0 px-5 py-8 md:grid-cols-[minmax(0,520px)_1px_minmax(0,400px)] md:justify-center md:gap-8 md:px-8 md:py-10">
        <section>
          {editNotice && <p role="status" className="mb-4 rounded-sm bg-brand-teal/10 px-3 py-2 text-sm text-brand-teal-dark">{editNotice}</p>}
          <div className="grid grid-cols-2 text-[14px] font-medium">
            <p className={`border-b pb-2 ${step === 1 ? "border-[#111]" : "border-[#E5E5E5]"}`}>1 Your details</p>
            <p className={`border-b pb-2 ${step === 2 ? "border-[#111]" : "border-[#E5E5E5]"}`}>2 Payment</p>
          </div>

          {(submissionMessage || errors.items || errors.orderAddons) && (
            <p role={createdOrderId ? "status" : "alert"} className="mt-4 text-[14px] text-[#111]">{submissionMessage || errors.items || errors.orderAddons}</p>
          )}

          {step === 1 ? (
            <form
              noValidate
              className="mt-6 space-y-3 pb-28 md:pb-0"
              onSubmit={(event) => {
                event.preventDefault();
                continueToPay();
              }}
            >
              <h1 className="text-[20px] font-medium">Your details</h1>
              <p className="text-[14px] font-normal">Where should we send your order.</p>
              <div className="grid grid-cols-2 gap-3">
                <Field id="firstName" label="First name" value={form.firstName} onChange={set("firstName")} error={errors.firstName} autoComplete="given-name" />
                <Field id="lastName" label="Last name" value={form.lastName} onChange={set("lastName")} error={errors.lastName} autoComplete="family-name" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field id="phone" label="Mobile or WhatsApp" value={form.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" />
                <Field id="email" label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" />
              </div>
              {form.showCompany ? (
                <Field id="company" label="Company name" value={form.company} onChange={set("company")} error={errors.company} autoComplete="organization" />
              ) : (
                <button type="button" className="text-[14px] underline" onClick={() => set("showCompany")(true)}>
                  Add company name
                </button>
              )}
              {!pickup && (
                <>
                  <Field id="address" label="Delivery address" value={form.address} onChange={set("address")} error={errors.address} autoComplete="street-address" />
                  <div className="grid grid-cols-2 gap-3">
                    <Field id="city" label="City" value={form.city} onChange={set("city")} error={errors.city} autoComplete="address-level2" />
                    <Field id="district" label="District" value={form.district} onChange={set("district")} error={errors.district} />
                  </div>
                  <Field id="postal" label="Postal code" value={form.postal} onChange={set("postal")} error={errors.postal} autoComplete="postal-code" />
                </>
              )}

              <fieldset className="pt-4">
                <legend className="text-[18px] font-medium">Delivery</legend>
                <p className="mt-1 mb-3 text-[14px] font-normal">Fee and time are shown before you pay.</p>
                <div className="grid grid-cols-2 gap-3">
                  {DELIVERY_AREAS.map((area) => (
                    <RadioRow
                      key={area.id}
                      name="delivery"
                      checked={form.area === area.id}
                      onChange={() => set("area")(area.id)}
                      title={area.label}
                      detail={`${lkr(area.fee)}, ${area.time}`}
                    />
                  ))}
                  <RadioRow
                    name="delivery"
                    checked={form.area === "pickup"}
                    onChange={() => set("area")("pickup")}
                    title="Pickup"
                    detail={`${FULFILMENT.pickup.fee === 0 ? "Free" : lkr(FULFILMENT.pickup.fee)}, when ready`}
                  />
                </div>
                {errors.area && (
                  <p id="area" className="mt-2 text-[12px]">
                    {errors.area}
                  </p>
                )}
              </fieldset>

              <label className="flex items-center gap-2 pt-2 text-[14px]">
                <input type="checkbox" checked={form.gift} onChange={(event) => set("gift")(event.target.checked)} />
                This is a gift
              </label>
              {form.gift && (
                <label className={`${fieldClass} block`}>
                  <span className="block text-[11px]">Gift message</span>
                  <textarea
                    id="giftMessage"
                    value={form.giftMessage}
                    maxLength={GIFT_LIMIT}
                    aria-invalid={errors.giftMessage ? true : undefined}
                    aria-describedby={errors.giftMessage ? "giftMessage-error" : undefined}
                    onChange={(event) => set("giftMessage")(event.target.value)}
                    className="mt-1 min-h-20 w-full resize-y bg-transparent outline-none"
                  />
                  <span className="text-[12px]">
                    {form.giftMessage.length}/{GIFT_LIMIT}
                  </span>
                  {errors.giftMessage && <span id="giftMessage-error" className="block text-[12px]">{errors.giftMessage}</span>}
                </label>
              )}
              {form.showNotes ? (
                <label className={`${fieldClass} block`}>
                  <span className="block text-[11px]">Delivery note</span>
                  <textarea id="notes" value={form.notes} maxLength={CHECKOUT_FIELD_RULES.notes.maxLength} aria-invalid={errors.notes ? true : undefined} aria-describedby={errors.notes ? "notes-error" : undefined} onChange={(event) => set("notes")(event.target.value)} className="mt-1 min-h-16 w-full bg-transparent outline-none" />
                  {errors.notes && <span id="notes-error" className="block text-[12px]">{errors.notes}</span>}
                </label>
              ) : (
                <button type="button" className="text-[14px] underline" onClick={() => set("showNotes")(true)}>
                  Add a delivery note
                </button>
              )}
              <label className="flex items-center gap-2 text-[14px]">
                <input type="checkbox" checked={form.billingDifferent} onChange={(event) => set("billingDifferent")(event.target.checked)} />
                Billing address is different
              </label>
              {form.billingDifferent && (
                <div className="space-y-3">
                  <Field id="billAddress" label="Billing address" value={form.billAddress} onChange={set("billAddress")} error={errors.billAddress} />
                  <div className="grid grid-cols-2 gap-3">
                    <Field id="billCity" label="City" value={form.billCity} onChange={set("billCity")} error={errors.billCity} />
                    <Field id="billDistrict" label="District" value={form.billDistrict} onChange={set("billDistrict")} error={errors.billDistrict} />
                  </div>
                  <Field id="billPostal" label="Postal code" value={form.billPostal} onChange={set("billPostal")} error={errors.billPostal} />
                </div>
              )}

              <button type="submit" className="hidden h-12 w-full rounded-full bg-[#111] text-[15px] font-medium text-white md:block">
                Continue to payment
              </button>
              <a href={whatsAppHref(items, orderAddons, form.area, customer)} className="block text-center text-[14px] underline">
                Order on WhatsApp instead
              </a>
            </form>
          ) : (
            <div className="mt-6 space-y-4 pb-28">
              <h1 className="text-[20px] font-medium">Payment</h1>
              <div className="rounded-[8px] border border-[#E5E5E5] p-4 text-[14px] font-normal">
                <p>
                  {form.firstName} {form.lastName}
                </p>
                <p>{form.phone}</p>
                <p>{form.email}</p>
                {!pickup && (
                  <p className="mt-2">
                    {form.address}, {form.city}, {form.district} {form.postal}
                  </p>
                )}
                <p className="mt-2">{deliveryChoice(form.area)?.label}</p>
                <button type="button" className="mt-3 p-.5  bg-mid text-white rounded-full px-6 " onClick={() => setStep(1)}>
                  Edit
                </button>
              </div>
              <fieldset>
                <legend className="mb-3 text-[14px] font-normal">Payment</legend>
                <RadioRow name="pay" checked title="Card payment" detail="Payment is not collected online yet. Colour Press will contact you to arrange payment." onChange={() => {}} />
              </fieldset>
              <PaymentButton onClick={pay} disabled={submitting || !!createdOrderId} className="hidden h-12 w-full md:flex">{payLabel}</PaymentButton>
              <a href={whatsAppHref(items, orderAddons, form.area, customer)} className="block text-center text-[14px] underline">
                Order on WhatsApp instead
              </a>
            </div>
          )}
        </section>

        <div className="hidden bg-[#EFEFEF] md:block" aria-hidden="true" />

        <aside className="hidden h-fit rounded-[12px] border border-[#EFEFEF] bg-[#FAFAFA] p-5 md:block">
          <Summary
            items={items}
            orderAddons={orderAddons}
            areaId={form.area}
            onEdit={setEditingIndex}
            editingLocked={submitting || !!createdOrderId}
            onQty={(index, delta) =>
              persist(items.flatMap((item, i) => (i === index ? (item.qty + delta < 1 ? [] : [{ ...item, qty: item.qty + delta }]) : [item])))
            }
            onRemove={(index) => persist(items.filter((_, i) => i !== index))}
            onAddSuggest={(row) => setOrderAddons((current) => [...current, { slug: row.slug, name: row.name, price: row.price }])}
            onRemoveAddon={(slug) => setOrderAddons((current) => current.filter((row) => row.slug !== slug))}
          />
          {step === 2 && (
            <PaymentButton onClick={pay} disabled={submitting || !!createdOrderId} className="mt-5 h-12 w-full">{payLabel}</PaymentButton>
          )}
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-[#EFEFEF] bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        {step === 1 ? <button type="button" onClick={continueToPay} className="h-12 w-full rounded-full bg-[#111] text-[14px] font-medium text-white">Continue to payment</button> : <PaymentButton onClick={pay} disabled={submitting || !!createdOrderId} className="h-12 w-full">{payLabel}</PaymentButton>}
      </div>
      {editingIndex !== null && items[editingIndex] && productFor(items[editingIndex]) && <CheckoutCustomisation
        key={items[editingIndex].key}
        item={items[editingIndex]}
        product={productFor(items[editingIndex])}
        onSave={saveCustomisation}
        onCancel={() => setEditingIndex(null)}
      />}
    </main>
  );
}
