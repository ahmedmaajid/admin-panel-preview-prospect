"use client";

import { useEffect, useId, useRef, useState } from "react";
import CustomPreview from "@/components/product/CustomPreview";
import { BUILTIN_FONTS } from "@/config/fonts";
import { orderMockup } from "@/lib/order-mockup";
import MockupMagnifier from "./MockupMagnifier";

function MockupDialog({ item, reference, onClose }) {
  const dialog = useRef(null);
  const titleId = useId();
  const fontId = `order-preview-${titleId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const preview = orderMockup(item);
  const personal = item.personalisation || {};
  const builtin = BUILTIN_FONTS.find(font => font.id === personal.fontId || font.name === personal.font);
  const needsFont = Boolean(personal.text && personal.fontUrl);
  const [fontState, setFontState] = useState(needsFont ? "loading" : personal.text && !builtin ? "missing" : "ready");
  const [imageState, setImageState] = useState(preview.image ? "loading" : "ready");

  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current.showModal();
    return () => { document.body.style.overflow = overflow; previous?.focus?.(); };
  }, []);

  useEffect(() => {
    if (!preview.image) return;
    let active = true;
    const image = new window.Image();
    image.onload = () => { if (active) setImageState("ready"); };
    image.onerror = () => { if (active) setImageState("error"); };
    image.src = preview.image;
    return () => { active = false; image.onload = null; image.onerror = null; };
  }, [preview.image]);

  useEffect(() => {
    if (!needsFont) return;
    let active = true;
    let face;
    try {
      if (!/^https:\/\//i.test(personal.fontUrl)) throw new Error();
      face = new FontFace(fontId, `url(${JSON.stringify(personal.fontUrl)})`);
      face.load().then(loaded => {
        if (!active) return;
        document.fonts.add(loaded);
        setFontState("ready");
      }).catch(() => { if (active) setFontState("error"); });
    } catch { Promise.resolve().then(() => { if (active) setFontState("error"); }); }
    return () => { active = false; if (face) document.fonts.delete(face); };
  }, [needsFont, personal.fontUrl, fontId]);

  const fontFamily = needsFont ? `"${fontId}"` : builtin?.css || "Arial, sans-serif";
  const ready = preview.available && imageState === "ready" && fontState === "ready";
  return <dialog ref={dialog} aria-labelledby={titleId} onClose={onClose} className="fixed m-auto max-h-[94svh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-md border border-neutral-200 bg-white p-0 text-neutral-900 backdrop:bg-black/35">
    <header className="flex items-start justify-between gap-4 border-b border-neutral-200 px-5 py-4">
      <div><h2 id={titleId} className="text-base font-medium">Personalised mockup</h2><p className="mt-1 text-xs text-neutral-500">{reference} · {item.name}</p></div>
      <button type="button" onClick={onClose} className="min-h-9 rounded-sm px-2 text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-600">Close</button>
    </header>
    <div className="p-4 sm:p-5">
      {!preview.available ? <p className="rounded-sm bg-neutral-50 p-4 text-sm leading-relaxed">{preview.reason}</p> : <>
        {ready ? <MockupMagnifier>
          <CustomPreview bare designImage={preview.image} colour={preview.colour} preview={{coverImage: ""}}
            name={preview.name} monogram={preview.monogram} fontFamily={fontFamily} monogramFontFamily={fontFamily}
            foil={preview.foil} foilHex={preview.foilHex} place={preview.place} binding={preview.binding} spiralColour={preview.spiralColour}
            addons={preview.addons} bandColour={preview.bandColour} ribbonColour={preview.ribbonColour} />
        </MockupMagnifier> : <p role="status" className="rounded-sm bg-neutral-50 p-5 text-sm leading-relaxed">{imageState === "error" ? "The saved cover image could not load. Check the order specifications or try opening this preview again." : ["error", "missing"].includes(fontState) ? "The original font is unavailable, so a reliable personalised mockup cannot be shown. The saved text and font name are listed below." : "Loading the saved cover and personalisation font…"}</p>}
        <p className="mt-3 text-xs leading-relaxed text-neutral-500">{preview.historical ? "Recreated from an older order’s saved details. This is not an original screenshot and may differ from the customer’s preview." : "Recreated from the artwork, colours and personalisation saved with this order. This is a visual guide, not print-ready artwork."} Customer notes and later changes must be checked separately.</p>
      </>}
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        {[["Cover", item.cover?.name], ["Colour", item.colour?.name], ["Personalisation", personal.text || "None"], ["Font", personal.font], ["Placement", personal.placement], ["Lettering", personal.foil], ["Binding", item.binding]].filter(([,value]) => value).map(([label,value]) => <div key={label}><dt className="text-xs text-neutral-500">{label}</dt><dd className="mt-1 break-words font-medium">{value}</dd></div>)}
      </dl>
      {item.note && <p className="mt-4 whitespace-pre-wrap break-words rounded-sm bg-neutral-50 p-3 text-sm leading-relaxed"><span className="mb-1 block font-medium">Item instructions</span>{item.note}</p>}
    </div>
  </dialog>;
}

export default function OrderMockup({ item, reference }) {
  const [open, setOpen] = useState(false);
  if (item.ownDesignUrl) return null;
  return <div className="mt-3">
    <button type="button" onClick={() => setOpen(true)} className="min-h-10 rounded-sm border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">View personalised mockup</button>
    {open && <MockupDialog item={item} reference={reference} onClose={() => setOpen(false)} />}
  </div>;
}
