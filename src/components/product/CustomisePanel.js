"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { addToBag, openBag } from "@/components/cart/bag";
import { ADD_ONS } from "@/config/pricing";
import { site } from "@/lib/site";
import { BUILTIN_FONTS } from "@/config/fonts";
import { usePersonalisationFonts } from "@/lib/use-personalisation-fonts";
import { SOLID_COVER_ID } from "@/config/solid-covers";

import CustomPreview from "@/components/product/CustomPreview";
import { uploadCustomerDesign } from "@/lib/customer-design-upload";

const money = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (n) => `LKR ${money.format(n)}`;
const subscribeToClient = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

const FOIL_PRICE = ADD_ONS.find((item) => item.slug === "custom-foiling")?.price ?? 0;
const FOILS = [
  { id: "gold", name: "Gold", hex: "#b08d57", stops: ["#B08A3E", "#F2E2AA"] },
  { id: "silver", name: "Silver", hex: "#b9b9b9", stops: ["#9A9FA4", "#F6F7F8"] },
  { id: "rose", name: "Rose", hex: "#c48b86", stops: ["#B06E5E", "#F6D8CC"] },
  { id: "none", name: "None", hex: "#2a2a2a", stops: ["#2a2a2a", "#2a2a2a"] },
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
  const addons = (product.addons ?? []).filter((item) => (!editing || item.slug !== "custom-foiling") && !(product.paperOptions?.length && item.slug === "off-white-pages"));
  const base = product.prices?.softcover ?? product.prices?.hardcover ?? 0;

  const [open, setOpen] = useState(editing);
  const { fonts, ready: fontReady, error: fontError, loaded: fontsLoaded } = usePersonalisationFonts(open);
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
  const [typedName, setName] = useState(saved.name || "");
  const [typedInitials, setInitials] = useState(saved.initials || "");
  const [letterCase, setLetterCase] = useState("typed");
  const applyCase = (text) => letterCase === "upper" ? text.toUpperCase() : letterCase === "lower" ? text.toLowerCase() : text;
  const name = applyCase(typedName);
  const initials = applyCase(typedInitials);
  const [place, setPlace] = useState(PLACES.find((item) => item.name === saved.place)?.id || PLACES[0].id);
  const [selectedFontId, setFontId] = useState(saved.fontId || BUILTIN_FONTS.find((item) => item.name === saved.font)?.id || "");
  const fontId = selectedFontId || fonts[0]?.id || "";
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
  const font = fonts.find((item) => item.id === fontId) ?? BUILTIN_FONTS[0];
  const fontValid = fontsLoaded && fonts.some(item => item.id === fontId) && fontReady[fontId] === "ready";
  const foil = FOILS.find((item) => item.id === foilId) ?? FOILS[0];
  const spot = PLACES.find((item) => item.id === place) ?? PLACES[0];
  const showColour = Boolean(selection.coverMode === "solid" || cover?.allowsColour && colours.length && !ownFile);
  const foilOn = Boolean((name.trim() || initials.trim()) && foilId !== "none");
  const isGift = product.type === "gift-set";
  const previewSrc = selection.coverMode === "solid" ? product.images?.[0]?.url || "" : (!ownFile && cover?.image) || product.images?.[0]?.url || "";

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

  const mark = (value) => (value || "").trim();

  const add = () => {
    if (uploadingFile || (ownFile && !ownFileUrl) || ((name.trim() || initials.trim()) && !fontValid)) return;
    const chosenAddons = addons.filter((item) => picked.includes(item.id));
    const summary = [
      ownFile ? `Own design: ${ownFile}` : selection.coverMode === "solid" ? "Solid colour" : cover?.name,
      showColour ? selection.coverMode === "solid" ? selection.solidColour : colour?.name : null,
      binding?.name,
      selection.binding === "spiral" ? `${selection.spiralColour || "black"} spiral` : null,
      page?.name ?? page?.label,
      selection.paper, selection.finish,
      name.trim() ? `Name ${mark(name)}` : null,
      foilOn ? `${foil.name} foil, ${spot.name}, ${font.name}` : null,
      initials.trim() ? `Initials ${initials.trim()}${cover?.monogram && selection.coverMode === "collection" && !ownFile ? " (centre)" : ""}` : null,
      chosenAddons.length ? chosenAddons.map((item) => item.name).join(", ") : null,
    ]
      .filter(Boolean)
      .join(", ");
    const key = [
      product.slug,
      selection.coverMode === "solid" ? SOLID_COVER_ID : cover?.id,
      ownFileUrl || ownFile,
      showColour ? selection.coverMode === "solid" ? selection.solidColour : colourId : "",
      binding?.id,
      selection.binding === "spiral" ? selection.spiralColour || "black" : "",
      pageId,
      selection.paper, selection.finish,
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
        coverId: selection.coverMode === "solid" ? SOLID_COVER_ID : coverId,
        coverType: selection.cover || binding?.cover,
        bindingId,
        pageId,
        cover: selection.coverMode === "solid" ? SOLID_COVER_ID : ownFile || cover?.name,
        colour: showColour ? selection.coverMode === "solid" ? selection.solidColour : colour?.name : "",
        binding: binding?.name,
        spiralColour: selection.binding === "spiral" ? selection.spiralColour || "black" : "",
        pages: page?.name ?? page?.label ?? "",
        paper: selection.paper || saved.paper || "", finish: selection.finish || saved.finish || "",
        name,
        initials: initials.trim(),
        place: spot.name,
        font: font.name,
        fontId: font.id,
        fontUrl: font.fileUrl || "",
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

  const personalisationText = [name.trim() && `Name ${mark(name)}`, initials.trim() && `Initials ${initials.trim()}${cover?.monogram && selection.coverMode === "collection" && !ownFile ? " (centre)" : ""}`, foilOn && `${spot.name}, ${font.name}, ${foil.name} foil`].filter(Boolean).join(", ");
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

  const mounted = useSyncExternalStore(subscribeToClient, clientSnapshot, serverSnapshot);
  const choice = (on) => `inline-flex min-h-9 items-center justify-center rounded-sm border px-3 text-[14px] font-normal text-neutral-900 transition-colors duration-200 ${on ? "border-neutral-500 bg-neutral-50" : "border-neutral-200 bg-white hover:bg-neutral-50"}`;
  const steps = [
    editing ? { id: "options", label: "Product options" } : null,
    !isGift && pages.length > 0 ? { id: "pages", label: "Pages" } : null,
    { id: "name", label: "Your text" },
    { id: "lettering", label: "Lettering" },
    { id: "finish", label: "Placement and foil" },
    ...Array.from({ length: Math.ceil(addons.length / 4) }, (_, index) => ({ id: "addons", label: "Finishing touches", page: index })),
  ].filter(Boolean);
  const currentStep = steps[Math.min(step, steps.length - 1)] || steps[0];
  const lastStep = step >= steps.length - 1;

  if (!mounted) return null;
  return createPortal(
    <div className={`fixed inset-0 z-[80] font-montreal ${open ? "" : "pointer-events-none"}`} aria-hidden={!open} inert={!open}>
      <button type="button" aria-label="Close customisation" onClick={close} className={`absolute inset-0 bg-[#1c1916]/20 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Edit customisation" : "Customise"}
        className={`absolute inset-0 flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-white transition-transform duration-500 ease-smooth md:flex-row ${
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
          className={`relative min-w-0 shrink-0 cursor-pointer overflow-hidden bg-[#eeedeb] transition-[width,height] duration-500 ease-smooth ${previewLarge ? "h-[78dvh] md:h-full md:w-full" : "h-[26dvh] md:h-full md:w-1/2"}`}
        >
          <p className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 text-[11px] font-normal text-[#111]">
            {previewLarge ? "Click to shrink" : "Click to expand"}
          </p>
          <CustomPreview
            colour={selection.coverMode === "solid" ? selection.solidHex : showColour && !(cover?.image || product.preview?.coverImage) ? colour?.hex : ""}
            designImage={selection.coverMode === "solid" || ownFile ? "" : cover?.image || product.preview?.coverImage || ""}
            preview={selection.coverMode === "solid" || ownFile ? { ...product.preview, coverImage: "" } : product.preview || {}}
            name={fontValid ? [name.trim(), !cover?.monogram && initials.trim()].filter(Boolean).join(" ") : ""}
            monogram={cover?.monogram && selection.coverMode === "collection" && !ownFile && fontValid ? initials.trim().slice(0, 1) : ""}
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
        <div className={`relative z-10 min-h-0 min-w-0 flex-1 flex-col bg-white md:w-1/2 ${previewLarge ? "hidden" : "flex"}`}>
        <header className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-6 py-4 lg:px-10">
          <p className="font-montreal text-[16px] font-medium text-neutral-900">{editing ? "Edit your piece" : "Make it yours"}</p>
          <button type="button" onClick={close} className="min-h-10 px-2 text-[14px] text-neutral-700 transition-colors hover:bg-neutral-50">
            Close ×
          </button>
        </header>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-white px-6 py-5 lg:px-10 lg:py-7">
          <div className="hidden">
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

          <p className="border-b border-neutral-200 pb-5 text-[13px] leading-relaxed text-neutral-500">
            <span className="mb-1 block text-[18px] font-normal text-neutral-900">{product.name}</span>
            {[ownFile ? `Own design: ${ownFile}` : selection.coverMode === "solid" ? "Solid colour" : cover?.name, showColour ? selection.coverMode === "solid" ? selection.solidColour : colour?.name : null, isGift ? null : binding?.name].filter(Boolean).join(", ")}
          </p>

          <nav aria-label="Customisation steps" className="my-5 flex gap-1.5">{steps.map((item, index) => <button key={`${item.id}-${index}`} type="button" aria-label={`Step ${index + 1}: ${item.label}`} aria-current={index === step ? "step" : undefined} onClick={() => setStep(index)} className={`h-1.5 flex-1 transition-colors ${index <= step ? "bg-neutral-800" : "bg-neutral-200 hover:bg-neutral-400"}`} />)}</nav>
          <div className="mb-5 flex items-baseline justify-between gap-3"><h2 className="text-[20px] font-normal text-neutral-900">{currentStep?.label}</h2><span className="text-[12px] text-neutral-500">{step + 1} / {steps.length}</span></div>

          {currentStep?.id === "options" && (
            <div className="space-y-5 pb-5 text-sm">
              {selection.coverMode === "collection" && !ownFile && covers.length > 0 && <label className="block">Cover design
                <select value={coverId} onChange={(event) => onSelect?.({ coverId: event.target.value })} className="mt-2 h-10 w-full rounded-sm border border-ink/15 bg-white px-3">
                  {covers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>}
              <fieldset><legend className="mb-2">Cover and binding</legend><div className="flex flex-wrap gap-2">
                {bindings.map((item) => <button key={item.id} type="button" aria-pressed={bindingId === item.id} onClick={() => onSelect?.({ cover: item.cover, binding: item.binding || item.id })} className={choice(bindingId === item.id)}>{item.name}</button>)}
              </div></fieldset>
              {showColour && selection.coverMode !== "solid" && <fieldset><legend className="mb-2">Cover colour</legend><div className="flex flex-wrap gap-2">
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
                      <button key={id} type="button" aria-pressed={on} onClick={() => setPageId(id)} className={`flex min-w-0 flex-col rounded-sm bg-white p-3 transition-colors ${on ? "border border-neutral-500" : "border border-neutral-200 hover:bg-neutral-50"}`}>
                        <span className="block w-full bg-neutral-50 px-2 py-5">
                          <svg viewBox="0 0 48 64" className="h-16 w-full" aria-hidden="true">
                            <rect width="48" height="64" fill="#fafafa" />
                            {kind === "ruled" && Array.from({ length: 11 }, (_, i) => <line key={i} x1="4" y1={8 + i * 5} x2="44" y2={8 + i * 5} stroke="#c8c2b6" strokeWidth="0.7" />)}
                            {kind === "dotted" && Array.from({ length: 10 }, (_, row) => Array.from({ length: 7 }, (_, col) => <circle key={`${row}-${col}`} cx={6 + col * 6} cy={8 + row * 5.4} r="0.7" fill="#2c2a26" />))}
                          </svg>
                        </span>
                        <span className="mt-3 block w-full text-center text-[14px] font-normal text-neutral-900">{item.name ?? item.label}</span>
                      </button>
                    );
                  })}
                </div>
          )}

          {["name", "lettering", "finish"].includes(currentStep?.id) && (
            <div className="pb-6">
            <div className="hidden">
            <h2 className="text-[20px] font-medium">Make it yours</h2>
            <p className="mb-5 mt-1 text-[13px] leading-relaxed text-neutral-500">Add a name or initials, then choose how they appear on your cover. Leave the fields empty for a cover without personalisation.</p>
            </div>
            {currentStep.id === "name" && <>
            <section className="bg-white">
            <p className="mb-5 text-[14px] leading-relaxed text-neutral-600">A name, a few initials, a personal touch. Leave these blank if you prefer your cover without lettering.</p>
            <div className="flex flex-wrap items-center gap-3">
              <input
                aria-label="Name to personalise"
                value={typedName}
                maxLength={18}
                placeholder="Name"
                onChange={(event) => setName(event.target.value.slice(0, 18))}
                className="h-12 min-w-0 flex-1 rounded-sm border border-neutral-200 bg-neutral-50 px-4 text-[15px] text-neutral-900 outline-none focus:border-neutral-500"
              />
              <input
                aria-label="Initials to personalise"
                value={typedInitials}
                maxLength={cover?.monogram ? 1 : 3}
                placeholder={cover?.monogram ? "Initial" : "Initials"}
                onChange={(event) => setInitials(event.target.value.slice(0, cover?.monogram ? 1 : 3))}
                className="h-12 w-24 rounded-sm border border-neutral-200 bg-neutral-50 px-3 text-[15px] text-neutral-900 outline-none focus:border-neutral-500"
              />
              <span className="shrink-0 text-[12px] font-normal text-[#111]">+LKR 500</span>
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-neutral-500">{cover?.monogram ? "Choose one initial to replace the centre letter on The Trump Card. A name can be added separately." : "Initials are optional letters added after your name, for example “Maya AJ”. Use either field or both."}</p>
            </section>
            </>}
            {/* Foil is charged once text is entered. */}
              <div className="grid gap-[6px]">
                {currentStep.id === "lettering" && <>
                <section className="bg-white">
                <fieldset className="mb-5">
                  <legend className="mb-2 text-[13px] font-medium">Letter case</legend>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-neutral-100 p-1">
                    {[["As typed", "typed"], ["UPPERCASE", "upper"], ["lowercase", "lower"]].map(([label, value]) => (
                      <button key={value} type="button" aria-pressed={letterCase === value} onClick={() => setLetterCase(value)} className={`min-h-8 rounded-md px-2 font-montreal text-[12px] font-normal text-neutral-900 transition-colors duration-200 focus-visible:bg-white focus-visible:outline-none ${letterCase === value ? "bg-white" : "bg-transparent hover:bg-white/60"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[12px] text-neutral-500">Your name will be printed exactly as shown in the preview.</p>
                </fieldset>
                <p className="text-[14px] font-medium">Font</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {fonts.map((item) => (
                    <button key={item.id} type="button" aria-label={item.name} aria-pressed={fontId === item.id} onClick={() => setFontId(item.id)} disabled={fontReady[item.id] !== "ready"} className={`flex min-h-[74px] flex-col items-start justify-center gap-1.5 rounded-md border bg-white px-3 py-2 text-left transition-colors disabled:opacity-40 ${fontId === item.id ? "border-neutral-800 ring-1 ring-neutral-800" : "border-neutral-200 hover:bg-neutral-50"}`}>
                      <span aria-hidden="true" className="text-[20px] leading-none" style={{ fontFamily: item.css }}>{fontReady[item.id] === "error" ? "!" : "Aa"}</span><span className="font-montreal text-[12px] text-neutral-900">{item.name}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[12px] leading-relaxed text-neutral-500" aria-live="polite">{fontError || (!fontsLoaded ? "Loading fonts…" : !fonts.length ? "No personalisation fonts are currently available." : !fontValid ? "Choose an available font. If a font failed to load, close and reopen the drawer to retry." : `Your text is previewed in ${font.name}.`)}</p>
                </section>
                </>}
                {currentStep.id === "finish" && <>
                <section className="bg-white">
                <p className="mt-3 text-[13px] font-medium">Position on cover</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {PLACES.map((item) => (
                    <button key={item.id} type="button" aria-pressed={place === item.id} onClick={() => setPlace(item.id)} className={`${choice(place === item.id)} flex-col gap-3 py-4`}>
                      <svg viewBox="0 0 48 62" aria-hidden="true" className="h-12 w-10"><rect x="5" y="2" width="38" height="58" rx="1" fill="#fafafa" stroke="#b4b4b4" /><path d="M10 2v58" stroke="#ddd" /><rect x={item.id === "right" ? 33 : 17} y={item.id === "bottom" ? 49 : item.id === "right" ? 25 : 11} width={item.id === "right" ? 3 : 16} height={item.id === "right" ? 16 : 3} fill="#333" /></svg>
                      {item.name}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[13px] font-medium">Foil colour</p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {FOILS.map((item) => (
                    <button key={item.id} type="button" aria-label={`${item.name} foil`} title={item.name} aria-pressed={foilId === item.id} onClick={() => setFoilId(item.id)} className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-sm border px-3 text-[14px] transition-colors ${foilId === item.id ? "border-neutral-500 bg-neutral-50" : "border-neutral-200 bg-white hover:bg-neutral-50"}`}>
                      <span aria-hidden="true" className="size-6 rounded-full border border-black/10" style={{ background: `linear-gradient(135deg, ${item.stops[0]}, ${item.stops[1]})` }} /><span>{item.name}</span>
                    </button>
                  ))}
                </div>
                </section>
                </>}
              </div>
            </div>
          )}

          {currentStep?.id === "addons" && (
            <div className="mb-6 bg-white">
              <p className="mb-4 mt-1 text-[14px] text-neutral-500">Optional extras to make it yours.</p>
              <div className="grid grid-cols-2 gap-[6px]">
                {addons.slice((currentStep.page || 0) * 4, ((currentStep.page || 0) + 1) * 4).map((item) => {
                  const on = picked.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => setPicked((current) => (current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]))}
                      className={`relative flex min-h-28 flex-col items-start gap-2 rounded-sm border p-3 text-left transition-colors ${on ? "border-neutral-500 bg-neutral-50" : "border-neutral-200 bg-white hover:bg-neutral-50"}`}
                    >
                      {item.image ? <Image src={typeof item.image === "string" ? item.image : item.image.url} alt="" width={56} height={56} className="size-14 rounded-md object-cover" /> : <svg aria-hidden="true" viewBox="0 0 48 48" className="size-12 rounded-md bg-neutral-100 p-2 text-neutral-500"><path d="M10 8h24v32H10zM15 8v32M20 17h9M20 23h9M20 29h6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>}
                      <span className={`absolute right-3 top-3 grid size-4 shrink-0 place-items-center border ${on ? "border-neutral-800 bg-neutral-800 text-white" : "border-neutral-300 bg-white text-transparent"}`}>
                        <svg viewBox="0 0 15 15" className="size-3.5" aria-hidden="true">
                          <path d="M3.5 7.6 6.1 10.2 11.5 4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        </svg>
                      </span>
                      <span className="text-[14px] font-normal text-[#111]">{item.name}</span>
                      {item.price > 0 && <span className="text-[13px] font-normal text-neutral-500">+ {rs(item.price)}</span>}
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

        <footer className="shrink-0 border-t border-neutral-200 bg-white px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-10">
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0} className="text-[13px] font-normal text-[#111] underline disabled:opacity-30">
              Back
            </button>
            <p className="text-[15px] font-normal text-neutral-900"><span className="mb-0.5 block text-[11px] text-neutral-500">Your total</span>{rs(total)}</p>
            {lastStep ? (
              <button type="button" onClick={add} disabled={uploadingFile || Boolean(ownFile && !ownFileUrl) || Boolean((name.trim() || initials.trim()) && !fontValid)} className="min-h-9 rounded-full bg-neutral-900 px-5 text-[13px] font-normal text-white transition-colors hover:bg-neutral-700 disabled:opacity-40">
                {editing ? "Save changes" : "Add to cart"}
              </button>
            ) : (
              <button type="button" disabled={uploadingFile} onClick={() => setStep((current) => Math.min(steps.length - 1, current + 1))} className="min-h-9 rounded-full bg-neutral-900 px-5 text-[13px] font-normal text-white transition-colors hover:bg-neutral-700 disabled:opacity-40">
                Continue
              </button>
            )}
          </div>
        </footer>
        </div>
      </aside>
    </div>, document.body
  );
}
