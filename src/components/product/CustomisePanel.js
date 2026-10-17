"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { addToBag, openBag } from "@/components/cart/bag";
import { ADD_ONS } from "@/config/pricing";
import { site } from "@/lib/site";

import CustomPreview from "@/components/product/CustomPreview";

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
export default function CustomisePanel({ product, qty = 1, selection = {}, onSelect, onPageChange }) {
  const covers = product.covers ?? [];
  const colours = product.colours ?? [];
  const bindings = (product.bindings ?? []).filter((item) => item && typeof item === "object");
  const pages = product.pages ?? [];
  const addons = product.addons ?? [];
  const base = product.prices?.softcover ?? product.prices?.hardcover ?? 0;

  const [open, setOpen] = useState(false);
  const [ownFile, setOwnFile] = useState("");
  const coverId = selection.coverId || covers[0]?.id || "";
  const colourId = selection.colourId ?? colours[0]?.id ?? "";
  const bindingId =
    bindings.find((item) => item.cover === selection.cover && (item.binding ?? item.id) === selection.binding)?.id ?? bindings[0]?.id ?? "";
  const pageId = selection.innerPage || pages[0]?.id || pages[0]?.value || "";
  const setPageId = (id) => onPageChange?.(id);
  const [name, setName] = useState("");
  const [initials, setInitials] = useState("");
  const [place, setPlace] = useState(PLACES[0].id);
  const [fontId, setFontId] = useState(FONTS[0].id);
  const [foilId, setFoilId] = useState(FOILS[0].id);
  const [picked, setPicked] = useState([]);
  const [cardNote, setCardNote] = useState("");
  const [step, setStep] = useState(0);
  const [previewLarge, setPreviewLarge] = useState(false);
  const [view, setView] = useState("cover");
  const closing = useRef(false);
  const closeRef = useRef(() => {});

  const cover = covers.find((item) => item.id === coverId) ?? covers[0];
  const colour = colours.find((item) => item.id === colourId);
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
  const addonTotal = addons.filter((item) => picked.includes(item.id)).reduce((sum, item) => sum + (item.price || 0), 0);
  const total = bindingPrice + (foilOn ? FOIL_PRICE : 0) + addonTotal;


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
    if (params.get("file")) setOwnFile(params.get("file"));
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
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open || closing.current) return;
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
        file: ownFile,
      },
      "replace",
    );
  }, [open, cover?.id, colourId, showColour, binding?.id, pageId, name, initials, place, fontId, foilId, picked, cardNote, ownFile]);

  const close = () => {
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
    const chosenAddons = addons.filter((item) => picked.includes(item.id));
    const summary = [
      ownFile ? `Own design: ${ownFile}` : cover?.name,
      showColour ? colour?.name : null,
      binding?.name,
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
      ownFile,
      showColour ? colourId : "",
      binding?.id,
      pageId,
      name.trim(),
      place,
      fontId,
      foilId,
      picked.slice().sort().join("+"),
      cardNote,
    ].join("|");
    addToBag({
      key,
      title: product.name,
      opts: summary,
      price: total,
      qty,
      img: previewSrc,
      config: {
        sku: product.sku,
        cover: ownFile || cover?.name,
        colour: showColour ? colour?.name : "",
        binding: binding?.name,
        pages: page?.name ?? page?.label ?? "",
        name,
        initials: initials.trim().toUpperCase(),
        place: spot.name,
        font: font.name,
        foil: foil.name,
        addons: chosenAddons.map((item) => item.name),
        note: cardNote,
        file: ownFile,
        total,
      },
    });
    close();
    openBag();
  };

  const personalisationText = [name.trim() && `Name ${mark(name)}`, initials.trim() && `Initials ${initials.trim().toUpperCase()}`, foilOn && `${spot.name}, ${font.name}, ${foil.name} foil`].filter(Boolean).join(", ");
  const addonsText = `${addons.filter((item) => picked.includes(item.id)).map((item) => item.name).join(", ") || "None"}${cardNote ? `. Card message: ${cardNote}` : ""}`;
  const extras = (foilOn ? FOIL_PRICE : 0) + addonTotal;

  // Share the choices with the product page so its WhatsApp link carries them too
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("customise:change", {
        detail: { personalisation: personalisationText, addons: addonsText === "None" ? "" : addonsText, extras },
      }),
    );
  }, [personalisationText, addonsText, extras]);

  const choice = (on) => `inline-flex h-8 items-center justify-center rounded-full border px-4 text-sm font-normal text-ink transition-[border-color,background-color] duration-200 ${on ? "border-brand-teal bg-brand-teal/10" : "border-ink/15 bg-white hover:border-ink/40"}`;
  const steps = [
    !isGift ? { id: "design", label: "Own design" } : null,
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
        role="dialog"
        aria-modal="true"
        aria-label="Customise"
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
            name={name}
            foil={foil.id}
            fontFamily={font.css}
            place={spot.id}
            pageStyle={page?.value || page?.id || product.preview?.pageStyle || "ruled"}
            addons={picked}
            showInside={pages.length > 0 || Boolean(product.innerPages?.length)}
            view={view}
            onView={setView}
            binding={[binding?.binding, binding?.id, binding?.name].filter(Boolean).join(" ")}
          />
        </div>
        <div className={`relative z-10 min-h-0 flex-1 flex-col bg-white md:w-[58%] ${previewLarge ? "hidden" : "flex"}`}>
        <header className="flex items-center justify-between px-5 py-3">
          <p className="text-[15px] font-normal text-[#111]">Customise</p>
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

          {currentStep?.id === "design" && (
            <div className="text-[15px] font-normal text-[#111]">
              {ownFile ? (
                <p>
                  {ownFile}{" "}
                  <button type="button" onClick={() => setOwnFile("")} className="underline">
                    Remove
                  </button>
                </p>
              ) : (
                <label className="cursor-pointer underline">
                  Upload your own design
                  <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(event) => setOwnFile(event.target.files?.[0]?.name ?? "")} />
                </label>
              )}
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
                value={name}
                maxLength={18}
                placeholder="Name"
                onChange={(event) => setName(event.target.value.slice(0, 18))}
                className="h-10 min-w-0 flex-1 rounded-none border border-[#e7e4de] bg-white px-2 text-[13px] font-normal text-[#111] outline-none"
              />
              <input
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
              <button type="button" onClick={add} className="h-10 rounded-full bg-brand-navy px-4 font-montreal text-[13px] font-normal text-white transition-opacity hover:opacity-90">
                {name.trim() || initials.trim() ? "Personalise and add to cart" : "Add to cart"}
              </button>
            ) : (
              <button type="button" onClick={() => setStep((current) => Math.min(steps.length - 1, current + 1))} className="h-8 rounded-full bg-brand-navy px-4 text-[13px] font-normal text-white transition-opacity hover:opacity-90">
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
