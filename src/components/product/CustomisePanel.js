"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { addToBag, openBag } from "@/components/cart/bag";
import { ADD_ONS } from "@/config/pricing";
import { orderText } from "@/lib/orderText";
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

function Group({ label, value, open, onToggle, children }) {
  return (
    <div className="border-t border-[#e7e4de] py-3">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-baseline gap-3 text-left">
        <span className="text-[13px] font-normal text-[#111] uppercase">{label}</span>
        <span className="ml-auto truncate text-[12px] font-normal text-[#111]">{value}</span>
        <span className="text-[13px] font-normal text-[#111]">{open ? "−" : "+"}</span>
      </button>
      {open && <div className="pt-3">{children}</div>}
    </div>
  );
}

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
    bindings.find((item) => item.cover === selection.cover && item.binding === selection.binding)?.id ?? bindings[0]?.id ?? "";
  const pageId = selection.innerPage || pages[0]?.id || pages[0]?.value || "";
  const setPageId = (id) => onPageChange?.(id);
  const [name, setName] = useState("");
  const [initials, setInitials] = useState("");
  const [place, setPlace] = useState(PLACES[0].id);
  const [fontId, setFontId] = useState(FONTS[0].id);
  const [foilId, setFoilId] = useState(FOILS[0].id);
  const [picked, setPicked] = useState([]);
  const [cardNote, setCardNote] = useState("");
  const [opened, setOpened] = useState("name");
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
      binding: urlBinding?.binding,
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

  const waText = orderText({
    name: product.name,
    sku: product.sku || product.slug,
    qty,
    cover: ownFile || cover?.name || "",
    binding: isGift ? "" : binding?.name,
    colour: showColour ? colour?.name : "",
    pages: isGift ? "" : page?.name ?? page?.label,
    personalisation: personalisationText,
    addons: addonsText,
    total: total * qty,
  });
  const waNumber = (site.contact?.whatsapp ?? "").replace(/\D/g, "");
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`;

  const toggle = (id) => setOpened((current) => (current === id ? "" : id));
  const choice = (on) => `grid size-10 place-items-center border bg-white text-[12px] font-normal text-[#111] ${on ? "border-[#111]" : "border-[#e7e4de]"}`;

  return (
    <div className={`fixed inset-0 z-[80] font-montreal ${open ? "" : "pointer-events-none"}`} aria-hidden={!open} inert={!open}>
      <button type="button" aria-label="Close customisation" onClick={close} className={`absolute inset-0 bg-[#1c1916]/20 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Customise"
        className={`absolute flex flex-col rounded-none bg-[#f3f1ec] transition-transform duration-500 ease-smooth max-md:inset-0 md:inset-0 md:flex-row ${
          open ? "translate-y-0" : "max-md:translate-y-full md:translate-x-full"
        }`}
      >
        <div className="h-[45dvh] shrink-0 overflow-hidden md:sticky md:top-0 md:h-full md:w-[55%]">
          <CustomPreview
            preview={product.preview || {}}
            colour={showColour && !(cover?.image || product.preview?.coverImage) ? colour?.hex : ""}
            designImage={cover?.image || product.preview?.coverImage || ""}
            name={name}
            foil={foil.id}
            fontFamily={font.css}
            pageStyle={page?.value || page?.id || product.preview?.pageStyle || "ruled"}
            addons={picked}
            showInside={pages.length > 0 || Boolean(product.innerPages?.length)}
            view={view}
            onView={setView}
          />
        </div>
        <div className="relative z-10 flex min-h-0 flex-1 flex-col bg-white md:w-[45%]">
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
              <p className="mt-1 text-[14px] font-normal text-[#111]">{rs(total)}</p>
            </div>
          </div>

          <p className="border-b border-[#e7e4de] py-3 text-[12px] font-normal text-[#111] uppercase">
            {[ownFile ? `Own design: ${ownFile}` : cover?.name, showColour ? colour?.name : null, isGift ? null : binding?.name].filter(Boolean).join(", ")}
          </p>

          {!isGift && (
            <Group label="Own design" value={ownFile || "None"} open={opened === "design"} onToggle={() => toggle("design")}>
            <div className="text-[13px] font-normal text-[#111]">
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
            </Group>
          )}

          {!isGift && pages.length > 0 && (
            <Group label="Pages" value={page?.name ?? page?.label ?? ""} open={opened === "format"} onToggle={() => toggle("format")}>
                <div className="mt-3 grid grid-cols-3 gap-2">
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
            </Group>
          )}

          <Group label="Personalisation" value={name.trim() || "None"} open={opened === "name"} onToggle={() => toggle("name")}>
            <div className="flex items-center gap-3">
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
            {foilOn && (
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
                    <button key={item.id} type="button" aria-pressed={place === item.id} onClick={() => setPlace(item.id)} className={`h-10 rounded-none border bg-white px-3 text-[12px] font-normal text-[#111] ${place === item.id ? "border-[#111]" : "border-[#e7e4de]"}`}>
                      {item.name}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  {FOILS.map((item) => (
                    <button key={item.id} type="button" aria-pressed={foilId === item.id} onClick={() => setFoilId(item.id)} className={`flex h-16 w-16 flex-col items-center justify-center gap-1 rounded-none ${foilId === item.id ? "border border-[#111] bg-[#FAF7F0]" : "border border-[#e7e4de] bg-white"}`}>
                      <span className="size-4" style={{ background: `linear-gradient(135deg, ${item.stops[0]}, ${item.stops[1]})` }} />
                      <span className="text-[12px] font-normal text-[#111] uppercase">{item.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Group>

          {addons.length > 0 && (
            <Group label="Add-ons" value={picked.length ? `${picked.length} selected` : "None"} open={opened === "addons"} onToggle={() => toggle("addons")}>
              <div className="grid grid-cols-2 gap-2">
                {addons.map((item) => {
                  const on = picked.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setPicked((current) => (current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]))}
                      className={`flex min-h-24 flex-col items-start rounded-none p-2 text-left ${on ? "border border-[#111] bg-[#FAF7F0]" : "border border-[#e7e4de] bg-white"}`}
                    >
                      <span className={`size-3.5 border border-[#111] ${on ? "bg-[#111]" : "bg-white"}`} />
                      <span className="mt-2 text-[12px] font-normal text-[#111] uppercase">{item.name}</span>
                      {item.price > 0 && <span className="mt-auto text-[12px] font-normal text-[#111]">{rs(item.price)}</span>}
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
            </Group>
          )}
        </div>

        <footer className="border-t border-[#e7e4de] bg-white px-5 py-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[14px] font-normal text-[#111]">{rs(total)}</p>
            <button type="button" onClick={add} className="h-10 rounded-none border border-[#111] bg-white px-4 text-[13px] font-normal text-[#111]">
              {name.trim() || initials.trim() ? "Personalise and add to cart" : "Add to cart"}
            </button>
          </div>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="mt-2 block text-center text-[12px] font-normal text-[#111] underline">
            or order on WhatsApp
          </a>
        </footer>
        </div>
      </aside>
    </div>
  );
}
