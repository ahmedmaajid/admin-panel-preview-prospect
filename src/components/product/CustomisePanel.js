"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { addToBag, openBag } from "@/components/cart/bag";
import { ADD_ONS } from "@/config/pricing";
import { site } from "@/lib/site";

import CustomPreview from "@/components/product/CustomPreview";
import { uploadCustomerDesign } from "@/lib/customer-design-upload";

const money = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (n) => `LKR ${money.format(n)}`;

const FOIL_PRICE = ADD_ONS.find((item) => item.slug === "custom-foiling")?.price ?? 0;
const FOILS = [
  { id: "gold", name: "Gold", hex: "#b08d57", stops: ["#B08A3E", "#F2E2AA"] },
  { id: "silver", name: "Silver", hex: "#b9b9b9", stops: ["#9A9FA4", "#F6F7F8"] },
  { id: "rose", name: "Rose", hex: "#c48b86", stops: ["#B06E5E", "#F6D8CC"] },
  { id: "none", name: "None", hex: "#2a2a2a", stops: ["#2a2a2a", "#2a2a2a"] },
];
const FONTS = [
  { id: "montreal", name: "Montreal", css: "var(--font-montreal), sans-serif" },
  { id: "clean", name: "Clean", css: "var(--font-sans), sans-serif" },
  { id: "plain", name: "Plain", css: "Arial, Helvetica, sans-serif" },
];
const PLACES = [
  { id: "top", name: "Top", align: "items-start justify-center pt-3" },
  { id: "bottom", name: "Bottom", align: "items-end justify-center pb-3" },
  { id: "right", name: "Right", align: "items-end justify-end pr-2 pb-3" },
];

const readParams = () => new URLSearchParams(window.location.search);

// Cover, binding and cover colour are chosen on the product page ("Choose variants").
// The panel reads them from `selection` and only adds personalisation, pages and add-ons.
export default function CustomisePanel({ product, qty = 1, selection = {}, onSelect, onPageChange, editItem, onSave, onCancel }) {
  const editing = Boolean(editItem);
  const saved = editItem?.config || {};
  const covers = product.covers ?? [];
  const bindings = (product.bindings ?? []).filter((item) => item && typeof item === "object");
  const pages = product.pages ?? [];
  const addons = (product.addons ?? []).filter((item) => !editing || item.slug !== "custom-foiling");
  const base = product.prices?.softcover ?? product.prices?.hardcover ?? 0;

  const [open, setOpen] = useState(editing);
  const [savedFile, setSavedFile] = useState(saved.file || "");
  const [savedFileUrl, setSavedFileUrl] = useState(saved.ownDesignUrl || "");
  const ownFile = editing ? savedFile : selection.file || "";
  const ownFileUrl = editing ? savedFileUrl : selection.ownDesignUrl || "";
  const changeDesign = (file, url) => {
    if (editing) { setSavedFile(file); setSavedFileUrl(url); }
    else onSelect?.({ file, ownDesignUrl: url });
  };
  const [uploadingFile, setUploadingFile] = useState(false);
  const [fileUploadError, setFileUploadError] = useState("");
  const coverId = selection.coverId || covers[0]?.id || "";
  const colourId = selection.colourId ?? "";
  const bindingId =
    bindings.find((item) => item.cover === selection.cover && (item.binding ?? item.id) === selection.binding)?.id ?? bindings[0]?.id ?? "";
  const pageId = selection.innerPage || pages[0]?.id || pages[0]?.value || "";
  const setPageId = (id) => onPageChange?.(id);
  const [name, setName] = useState(saved.name || "");
  const [initials, setInitials] = useState(saved.initials || "");
  const [place, setPlace] = useState(PLACES.find((item) => item.name === saved.place)?.id || PLACES[0].id);
  const [fontId, setFontId] = useState(FONTS.find((item) => item.name === saved.font)?.id || FONTS[0].id);
  const [foilId, setFoilId] = useState(FOILS.find((item) => item.name === saved.foil)?.id || FOILS[0].id);
  const [picked, setPicked] = useState(() => addons.filter((item) => saved.addons?.includes(item.name)).map((item) => item.id));
  const [cardNote, setCardNote] = useState(saved.note || "");
  const [step, setStep] = useState(0);
  const [previewLarge, setPreviewLarge] = useState(false);
  const [view, setView] = useState("cover");
  const uploadOwnFile = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setFileUploadError("");
    try {
      const uploaded = await uploadCustomerDesign(file, product.slug);
      changeDesign(uploaded.name, uploaded.url);
    } catch (error) {
      setFileUploadError(error instanceof Error ? error.message : "The PDF could not be uploaded.");
    } finally {
      setUploadingFile(false);
      input.value = "";
    }
  };
  const closing = useRef(false);
  const closeRef = useRef(() => {});
  const panelRef = useRef(null);

  const cover = covers.find((item) => item.id === coverId) ?? covers[0];
  const colours = cover?.allowsColour && cover.colours?.length
    ? cover.colours.map((item, index) => ({ ...item, id: item.id || `${cover.id}-${index}` }))
    : product.colours ?? [];
  const colour = colours.find((item) => item.id === colourId) || colours[0];
  const binding = bindings.find((item) => item.id === bindingId) ?? bindings[0];
  const page = pages.find((item) => (item.id ?? item.value) === pageId);
  const font = FONTS.find((item) => item.id === fontId) ?? FONTS[0];
  const foil = FOILS.find((item) => item.id === foilId) ?? FOILS[0];
  const spot = PLACES.find((item) => item.id === place) ?? PLACES[0];
  const showColour = Boolean(cover?.allowsColour && colours.length && !ownFile);
  const foilOn = Boolean((name.trim() || initials.trim()) && foilId !== "none");
  const isGift = product.type === "gift-set";
  const previewSrc = (!ownFile && cover?.image) || product.images?.[0]?.url || "";

  const bindingPrice = selection.price ?? (binding
    ? (binding.cover === "softcover" ? product.prices?.softcover : product.prices?.hardcover) ?? base
    : base);
  const foilPrice = product.addons?.find((item) => item.slug === "custom-foiling")?.price ?? FOIL_PRICE;
  const personalisationPrice = name.trim() || initials.trim() ? product.personalisationPrice || 0 : 0;
  const addonTotal = addons.filter((item) => picked.includes(item.id) && !(foilOn && item.slug === "custom-foiling")).reduce((sum, item) => sum + (item.price || 0), 0);
  const previewAddons = addons
    .filter((item) => picked.includes(item.id))
    .flatMap((item) => {
      if (item.slug === "book-band" || item.id === "book-band") return ["band"];
      if (item.slug === "book-ribbon" || item.id === "book-ribbon") return ["ribbon"];
      return [item.slug || item.id];
    });
  const total = bindingPrice + (ownFileUrl ? product.ownDesignPrice || 0 : cover?.price || 0) + (page?.priceAdd || page?.price || 0) + personalisationPrice + (foilOn ? foilPrice : 0) + addonTotal;


  const write = (patch, mode) => {
    const url = new URL(window.location.href);
    Object.entries(patch).forEach(([key, value]) => {
      if (value == null || value === "") url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    });
    const next = `${url.pathname}${url.search}`;
    if (mode === "replace") window.history.replaceState(null, "", next);
    else window.history.pushState(null, "", next);
  };

  const applyParams = (params) => {
    const coverValue = params.get("cover");
    const colourValue = params.get("colour");
    const bindingValue = params.get("binding");
    const pageValue = params.get("pages");
    const urlBinding = bindings.find((item) => item.id === bindingValue);
    // Deep links can still carry cover, colour and binding; hand them to the product page
    onSelect?.({
      coverId: coverValue && covers.some((item) => item.id === coverValue) ? coverValue : undefined,
      colourId: colourValue && colours.some((item) => item.id === colourValue) ? colourValue : undefined,
      cover: urlBinding?.cover,
      binding: urlBinding?.binding ?? urlBinding?.id,
    });
    if (pageValue) setPageId(pageValue);
    setName(params.get("name") || "");
    setInitials(params.get("initials") || "");
    if (params.get("place")) setPlace(params.get("place"));
    if (params.get("font")) setFontId(params.get("font"));
    if (params.get("foil")) setFoilId(params.get("foil"));
    setPicked((params.get("addons") ?? "").split(",").filter(Boolean));
    setCardNote(params.get("note") ?? "");
  };

  useEffect(() => {
    if (editing) return undefined;
    const sync = () => {
      const params = readParams();
      const isOpen = params.get("customise") === "1";
      if (isOpen) closing.current = false;
      setOpen(isOpen);
      if (isOpen) applyParams(params);
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("customise:open", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("customise:open", sync);
    };
    // The catalogue for this product does not change while the panel is mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    const focusFrame = requestAnimationFrame(() => panelRef.current?.querySelector("button")?.focus({ preventScroll: true }));
    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const controls = Array.from(panelRef.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), select, textarea, a[href], [tabindex="0"]') || [])
          .filter((node) => node.getClientRects().length > 0);
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && (document.activeElement === first || !panelRef.current?.contains(document.activeElement))) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !panelRef.current?.contains(document.activeElement))) {
          event.preventDefault(); first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKey);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (editing || !open || closing.current) return;
    write(
      {
        customise: "1",
        cover: cover?.id ?? "",
        colour: showColour ? colourId : "",
        binding: binding?.id ?? "",
        pages: pageId,
        name,
        initials,
        place,
        font: fontId,
        foil: foilId,
        addons: picked.join(","),
        note: cardNote,
      },
      "replace",
    );
  }, [editing, open, cover?.id, colourId, showColour, binding?.id, pageId, name, initials, place, fontId, foilId, picked, cardNote, ownFile, ownFileUrl]);

  const close = () => {
    if (editing) {
      onCancel?.();
      return;
    }
    closing.current = true;
    setOpen(false);
    const url = new URL(window.location.href);
    ["customise", "cover", "colour", "binding", "pages", "name", "initials", "place", "font", "foil", "addons", "note", "file"].forEach((key) => url.searchParams.delete(key));
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };
  useEffect(() => {
    closeRef.current = close;
  });

  const mark = (value) => (value || "").trim().toUpperCase();

  const add = () => {
    if (uploadingFile || (ownFile && !ownFileUrl)) return;
    const chosenAddons = addons.filter((item) => picked.includes(item.id));
    const summary = [
      ownFile ? `Own design: ${ownFile}` : cover?.name,
      showColour ? colour?.name : null,
      binding?.name,
      selection.binding === "spiral" ? `${selection.spiralColour || "black"} spiral` : null,
      page?.name ?? page?.label,
      name.trim() ? `Name ${mark(name)}` : null,
      foilOn ? `${foil.name} foil, ${spot.name}, ${font.name}` : null,
      initials.trim() ? `Initials ${initials.trim().toUpperCase()}` : null,
      chosenAddons.length ? chosenAddons.map((item) => item.name).join(", ") : null,
    ]
      .filter(Boolean)
      .join(", ");
    const key = [
      product.slug,
      cover?.id,
      ownFileUrl || ownFile,
      showColour ? colourId : "",
      binding?.id,
      selection.binding === "spiral" ? selection.spiralColour || "black" : "",
      pageId,
      name.trim(),
      initials.trim(),
      place,
      fontId,
      foilId,
      picked.slice().sort().join("+"),
      cardNote,
    ].join("|");
    const nextItem = {
      ...editItem,
      key,
      title: product.name,
      opts: summary,
      price: total,
      unitPrice: total,
      qty,
      img: previewSrc,
      checkoutProduct: { ...product, prices: { ...product.prices, [selection.cover || binding?.cover || "hardcover"]: bindingPrice } },
      config: {
        ...saved,
        sku: product.sku,
        layout: selection.layout || saved.layout,
        layoutLabel: selection.layoutLabel || saved.layoutLabel,
        coverId,
        coverType: selection.cover || binding?.cover,
        bindingId,
        pageId,
        cover: ownFile || cover?.name,
        colour: showColour ? colour?.name : "",
        binding: binding?.name,
        spiralColour: selection.binding === "spiral" ? selection.spiralColour || "black" : "",
        pages: page?.name ?? page?.label ?? "",
        name,
        initials: initials.trim().toUpperCase(),
        place: spot.name,
        font: font.name,
        foil: foilOn ? foil.name : "None",
        addons: chosenAddons.map((item) => item.name),
        note: cardNote,
        file: ownFile,
        ownDesignUrl: ownFileUrl,
        total,
      },
    };
    if (editing) {
      onSave?.(nextItem);
      return;
    }
    addToBag(nextItem);
    close();
    openBag();
  };

  const personalisationText = [name.trim() && `Name ${mark(name)}`, initials.trim() && `Initials ${initials.trim().toUpperCase()}`, foilOn && `${spot.name}, ${font.name}, ${foil.name} foil`].filter(Boolean).join(", ");
  const addonsText = `${addons.filter((item) => picked.includes(item.id)).map((item) => item.name).join(", ") || "None"}${cardNote ? `. Card message: ${cardNote}` : ""}`;
  const extras = personalisationPrice + (foilOn ? foilPrice : 0) + addonTotal;

  // Share the choices with the product page so its WhatsApp link carries them too
  useEffect(() => {
    if (editing) return;
    window.dispatchEvent(
      new CustomEvent("customise:change", {
        detail: { personalisation: personalisationText, addons: addonsText === "None" ? "" : addonsText, extras },
      }),
    );
  }, [editing, personalisationText, addonsText, extras]);

  const choice = (on) => `inline-flex h-8 items-center justify-center rounded-full border px-4 text-sm font-normal text-ink transition-[border-color,background-color] duration-200 ${on ? "border-brand-teal bg-brand-teal/10" : "border-ink/15 bg-white hover:border-ink/40"}`;
  const steps = [
    editing ? { id: "options", label: "Product options" } : null,
    !isGift && product.allowOwnDesign !== false ? { id: "design", label: "Own design" } : null,
    !isGift && pages.length > 0 ? { id: "pages", label: "Pages" } : null,
    { id: "name", label: "Personalisation" },
    addons.length > 0 ? { id: "addons", label: "Add-ons" } : null,
  ].filter(Boolean);
  const currentStep = steps[Math.min(step, steps.length - 1)] || steps[0];
  const lastStep = step >= steps.length - 1;

  return (
    <div className={`fixed inset-0 z-[80] font-sans ${open ? "" : "pointer-events-none"}`} aria-hidden={!open} inert={!open}>
      <button type="button" aria-label="Close customisation" onClick={close} className={`absolute inset-0 bg-[#1c1916]/20 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Edit customisation" : "Customise"}
        className={`absolute flex flex-col rounded-none bg-[#f3f1ec] transition-transform duration-500 ease-smooth max-md:inset-0 md:inset-0 md:flex-row ${
          open ? "translate-y-0" : "max-md:translate-y-full md:translate-x-full"
        }`}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => setPreviewLarge((value) => !value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setPreviewLarge((value) => !value);
            }
          }}
          className={`relative shrink-0 cursor-pointer overflow-hidden transition-[width,height] duration-500 ease-smooth ${previewLarge ? "h-[78dvh] md:h-full md:w-full" : "h-[38dvh] md:h-full md:w-[42%]"}`}
        >
          <p className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 text-[11px] font-normal text-[#111]">
            {previewLarge ? "Click to shrink" : "Click to expand"}
          </p>
          <CustomPreview
            preview={product.preview || {}}
            colour={showColour && !(cover?.image || product.preview?.coverImage) ? colour?.hex : ""}
            designImage={cover?.image || product.preview?.coverImage || ""}
            name={name || initials}
            foil={foil.id}
            fontFamily={font.css}
            place={spot.id}
            pageStyle={page?.value || page?.id || product.preview?.pageStyle || "ruled"}
            addons={previewAddons}
            showInside={pages.length > 0 || Boolean(product.innerPages?.length)}
            view={view}
            onView={setView}
            binding={[binding?.binding, binding?.id, binding?.name].filter(Boolean).join(" ")}
            spiralColour={selection.spiralColour || "black"}
          />
        </div>
        <div className={`relative z-10 min-h-0 flex-1 flex-col bg-white md:w-[58%] ${previewLarge ? "hidden" : "flex"}`}>
        <header className="flex items-center justify-between px-5 py-3">
          <p className="font-montreal text-[15px] font-normal text-[#111]">{editing ? "Edit customisation" : "Customise"}</p>
          <button type="button" onClick={close} className="text-[13px] font-normal text-[#111] underline">
            Close
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5">
          <div className="flex items-center gap-4 bg-white py-3 md:sticky md:top-0 md:z-10">
            <div className={`relative shrink-0 overflow-hidden bg-[#f3f1ec] h-[134px] w-[96px] md:h-[168px] md:w-[120px] ${spot.align} flex`}>
              {previewSrc ? (
                <Image src={previewSrc} alt="" fill sizes="120px" className="object-cover" />
              ) : null}
              {name.trim() && (
                <span className="relative z-[1] px-1 text-center text-[12px] font-normal" style={{ color: foil.hex, fontFamily: font.css }}>
                  {mark(name)}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-normal text-[#111]">{product.name}</p>
              <p className="mt-1 text-[14px] font-normal text-brand-teal-dark">{rs(total)}</p>
              {personalisationPrice > 0 && <p className="mt-1 text-[12px] text-mid">Name personalisation {rs(personalisationPrice)}{foilOn ? ` + foiling ${rs(foilPrice)}` : ""}</p>}
              <p className="mt-2 text-[11px] leading-[1.35] font-normal text-[#5c5951]">
                The live preview might not be accurate.{" "}
                <a href={`https://wa.me/${site.contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="underline">
                  WhatsApp us
                </a>{" "}
                if you need any assistance.
              </p>
            </div>
          </div>

          <p className="border-b border-[#e7e4de] py-3 text-[12px] font-normal text-[#111] uppercase">
            {[ownFile ? `Own design: ${ownFile}` : cover?.name, showColour ? colour?.name : null, isGift ? null : binding?.name].filter(Boolean).join(", ")}
          </p>

          <p className="py-4 text-[13px] font-normal text-[#111]">
            {step + 1} of {steps.length}. {currentStep?.label}
          </p>

          {currentStep?.id === "options" && (
            <div className="space-y-5 pb-5 text-sm">
              {!ownFile && covers.length > 0 && <label className="block">Cover design
                <select value={coverId} onChange={(event) => onSelect?.({ coverId: event.target.value })} className="mt-2 h-10 w-full rounded-sm border border-ink/15 bg-white px-3">
                  {covers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>}
              <fieldset><legend className="mb-2">Cover and binding</legend><div className="flex flex-wrap gap-2">
                {bindings.map((item) => <button key={item.id} type="button" aria-pressed={bindingId === item.id} onClick={() => onSelect?.({ cover: item.cover, binding: item.binding || item.id })} className={choice(bindingId === item.id)}>{item.name}</button>)}
              </div></fieldset>
              {showColour && <fieldset><legend className="mb-2">Cover colour</legend><div className="flex flex-wrap gap-2">
                {colours.map((item) => <button key={item.id} type="button" aria-pressed={colourId === item.id} onClick={() => onSelect?.({ colourId: item.id })} className={choice(colourId === item.id)}><span aria-hidden="true" className="mr-2 size-3 rounded-full" style={{ backgroundColor: item.hex }} />{item.name}</button>)}
              </div></fieldset>}
            </div>
          )}

          {currentStep?.id === "design" && (
            <div className="text-[15px] font-normal text-[#111]">
              {ownFile ? (
                <p>
                  {ownFile} · uploaded{" "}
                  <button type="button" onClick={() => changeDesign("", "")} className="underline">
                    Remove
                  </button>
                </p>
              ) : (
                <label className={`block cursor-pointer rounded-sm border border-dashed border-[#ccc7bd] bg-[#faf9f6] p-4 ${uploadingFile ? "pointer-events-none opacity-60" : "hover:border-[#777]"}`}>
                  <span className="block text-[14px] underline underline-offset-4">{uploadingFile ? "Uploading your PDF…" : "Upload your own design"}</span>
                  <span className="mt-2 block text-[12px] text-[#777]">Print-ready HD PDF · up to 10 MB{product.ownDesignPrice > 0 ? ` · ${rs(product.ownDesignPrice)} per book` : ""}</span>
                  <input type="file" accept="application/pdf,.pdf" disabled={uploadingFile} className="sr-only" onChange={uploadOwnFile} />
                </label>
              )}
              {fileUploadError && <p role="alert" className="mt-2 text-[13px] text-[#a33]">{fileUploadError}</p>}
            </div>
          )}

          {currentStep?.id === "pages" && (
                <div className="grid grid-cols-3 gap-4">
                  {pages.map((item) => {
                    const id = item.id ?? item.value;
                    const on = pageId === id;
                    const kind = item.value || item.id;
                    return (
                      <button key={id} type="button" aria-pressed={on} onClick={() => setPageId(id)} className={`flex flex-col rounded-none bg-[#f6f3ee] p-2 ${on ? "border border-[#111]" : "border border-transparent"}`}>
                        <span className="block bg-[#fbfaf7] px-2 py-2">
                          <svg viewBox="0 0 48 64" className="h-16 w-full" aria-hidden="true">
                            <rect width="48" height="64" fill="#fbfaf7" />
                            {kind === "ruled" && Array.from({ length: 11 }, (_, i) => <line key={i} x1="4" y1={8 + i * 5} x2="44" y2={8 + i * 5} stroke="#c8c2b6" strokeWidth="0.7" />)}
                            {kind === "dotted" && Array.from({ length: 10 }, (_, row) => Array.from({ length: 7 }, (_, col) => <circle key={`${row}-${col}`} cx={6 + col * 6} cy={8 + row * 5.4} r="0.7" fill="#2c2a26" />))}
                          </svg>
                        </span>
                        <span className="mt-2 block text-center text-[12px] font-normal text-[#111]">{item.name ?? item.label}</span>
                      </button>
                    );
                  })}
                </div>
          )}

          {currentStep?.id === "name" && (
            <div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                aria-label="Name to personalise"
                value={name}
                maxLength={18}
                placeholder="Name"
                onChange={(event) => setName(event.target.value.slice(0, 18))}
                className="h-10 min-w-0 flex-1 rounded-none border border-[#e7e4de] bg-white px-2 text-[13px] font-normal text-[#111] outline-none"
              />
              <input
                aria-label="Initials to personalise"
                value={initials}
                maxLength={3}
                placeholder="Initials"
                onChange={(event) => setInitials(event.target.value.slice(0, 3))}
                className="h-10 w-24 rounded-none border border-[#e7e4de] bg-white px-2 text-[13px] font-normal text-[#111] outline-none"
              />
              <span className="shrink-0 text-[12px] font-normal text-[#111]">+LKR 500</span>
            </div>
            {/* always offered, whatever the cover; foil only charged once text is entered */}
              <div className="mt-3 grid gap-2">
                <div className="flex gap-2">
                  {FONTS.map((item) => (
                    <button key={item.id} type="button" aria-label={item.name} aria-pressed={fontId === item.id} onClick={() => setFontId(item.id)} className={choice(fontId === item.id)} style={{ fontFamily: item.css }}>
                      Aa
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  {PLACES.map((item) => (
                    <button key={item.id} type="button" aria-pressed={place === item.id} onClick={() => setPlace(item.id)} className={choice(place === item.id)}>
                      {item.name}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-1 pl-1">
                  {FOILS.map((item) => (
                    <button key={item.id} type="button" aria-label={`${item.name} foil`} title={item.name} aria-pressed={foilId === item.id} onClick={() => setFoilId(item.id)} className={`size-7 rounded-full border border-ink/15 transition-shadow duration-200 ${foilId === item.id ? "ring-2 ring-brand-teal ring-offset-2" : "hover:ring-1 hover:ring-ink/40 hover:ring-offset-2"}`} style={{ background: `linear-gradient(135deg, ${item.stops[0]}, ${item.stops[1]})` }}>
                      <span className="sr-only">{item.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentStep?.id === "addons" && (
            <div>
              <div className="grid gap-3">
                {addons.map((item) => {
                  const on = picked.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setPicked((current) => (current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]))}
                      className={`flex min-h-16 items-center gap-4 rounded-none px-4 py-3 text-left ${on ? "border border-[#111] bg-[#FAF7F0]" : "border border-[#e7e4de] bg-white"}`}
                    >
                      <span className={`grid size-5 shrink-0 place-items-center border ${on ? "border-brand-teal bg-brand-teal text-white" : "border-[#111] bg-white text-transparent"}`}>
                        <svg viewBox="0 0 15 15" className="size-3.5" aria-hidden="true">
                          <path d="M3.5 7.6 6.1 10.2 11.5 4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        </svg>
                      </span>
                      <span className="text-[14px] font-normal text-[#111]">{item.name}</span>
                      {item.price > 0 && <span className="ml-auto text-[14px] font-normal text-[#111]">{rs(item.price)}</span>}
                    </button>
                  );
                })}
              </div>
              <div>
                {picked.includes("card") && (
                  <input
                    value={cardNote}
                    placeholder="Card message"
                    onChange={(event) => setCardNote(event.target.value)}
                    className="mt-2 h-10 w-full rounded-none border border-[#e7e4de] bg-white px-2 text-[13px] font-normal text-[#111] outline-none"
                  />
                )}
              </div>
            </div>
          )}
        </div>

        <footer className="border-t border-[#e7e4de] bg-white px-5 py-3">
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0} className="text-[13px] font-normal text-[#111] underline disabled:opacity-30">
              Back
            </button>
            <p className="text-[14px] font-normal text-brand-teal-dark">{rs(total)}</p>
            {lastStep ? (
              <button type="button" onClick={add} disabled={uploadingFile || Boolean(ownFile && !ownFileUrl)} className="h-10 rounded-full bg-brand-navy px-4 font-glacial text-[13px] font-normal tracking-[-0.015em] text-white transition-opacity hover:opacity-90 disabled:opacity-40">
                {editing ? "Save changes" : name.trim() || initials.trim() ? "Personalise and add to cart" : "Add to cart"}
              </button>
            ) : (
              <button type="button" disabled={uploadingFile} onClick={() => setStep((current) => Math.min(steps.length - 1, current + 1))} className="h-8 rounded-full bg-brand-navy px-4 text-[13px] font-normal text-white transition-opacity hover:opacity-90 disabled:opacity-40">
                Next
              </button>
            )}
          </div>
        </footer>
        </div>
      </aside>
    </div>
  );
}
