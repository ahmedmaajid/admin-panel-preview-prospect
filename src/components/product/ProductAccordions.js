"use client";

import { useState } from "react";
import { ADD_ONS, DELIVERY_AREAS, FOIL_COLOURS, PROCESSING_TIME } from "@/config/pricing";

const rs = (n) => `LKR ${new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;
const addOn = (slug) => ADD_ONS.find((a) => a.slug === slug);
const COVER = { hardcover: "Hardcover", softcover: "Softcover" };
const BIND = { spiral: "Spiral bound", hardbound: "Hardbound" };
const bindingName = (b) => (typeof b === "string" ? BIND[b] || b : b?.name || BIND[b?.binding] || b?.binding || "");
const bindingNames = (list) => [...new Set((list || []).map(bindingName).filter(Boolean))];

function sectionsFor(product) {
  const layout = product.layouts?.[0];
  const extras = ["book-ribbon", "book-band", "off-white-pages", "gift-wrap"].map(addOn).filter(Boolean);
  const foiling = addOn("custom-foiling");
  const express = addOn("express");
  const sections = [];

  if (product.description) {
    // Description in Aesop's manner: copy, then short "Label: value" lines from real fields
    const lines = [
      layout && ["Layout", layout.label],
      product.coverTypes?.length && ["Cover", product.coverTypes.map((c) => COVER[c] || c).join(" or ")],
      product.bindings?.length && ["Binding", bindingNames(product.bindings).join(" or ")],
      // TODO: inner page options per product (innerPages) once the client confirms them
      product.innerPages?.length && ["Pages", product.innerPages.map((p) => p.label).join(", ")],
      ["Personalisation", `Your name in ${FOIL_COLOURS.join(", ").toLowerCase()} foil`],
    ].filter(Boolean);
    sections.push({
      id: "description",
      title: "Description",
      body: (
        <>
          <div className="space-y-3">
            {product.description.split(/\n\n+/).map((paragraph) => (
              <p key={paragraph.slice(0, 32)}>{paragraph}</p>
            ))}
          </div>
          <ul className="mt-5 grid gap-1">
            {lines.map(([label, value]) => (
              <li key={label}>
                <span className="font-medium text-head">{label}:</span> {value}
              </li>
            ))}
          </ul>
        </>
      ),
    });
  }

  const details = [];
  if (layout) details.push([layout.label, "Layout"]);
  if (product.coverTypes?.length) details.push([product.coverTypes.map((c) => COVER[c] || c).join(", "), "Cover"]);
  if (product.bindings?.length) details.push([bindingNames(product.bindings).join(" or "), "Binding"]);
  if (product.innerPages?.length) details.push([product.innerPages.map((p) => p.label).join(", "), "Pages"]);
  (product.specs || []).forEach((s) => s?.label && details.push([s.value, s.label]));
  (product.included || []).forEach((line) => details.push([line, "Included"]));
  details.push([PROCESSING_TIME, "Made to order, processing"]);
  const shownAddons = product.addons?.length ? product.addons : extras;
  shownAddons.forEach((a) => details.push([rs(a.price), a.name]));
  if (details.length) {
    sections.push({
      id: "details",
      title: "Details",
      body: (
        <ul className="grid gap-2">
          {details.map(([value, label]) => (
            <li key={`${label}-${value}`}>
              <span className="text-head">{label}: </span>
              {value}
            </li>
          ))}
        </ul>
      ),
    });
  }

  if (product.customisation?.allowPersonalisation !== false) {
    sections.push({
      id: "personalisation",
      title: "Personalisation",
      body: (
        <p>
          Add your name or initials in {FOIL_COLOURS.slice(0, -1).join(", ").toLowerCase()} or {FOIL_COLOURS.at(-1).toLowerCase()} foil
          {foiling ? `, ${rs(foiling.price)}` : ""}.
          {product.customisation?.maxNameLength ? ` Up to ${product.customisation.maxNameLength} characters.` : ""}
          {product.customisation?.allowOwnDesign ? " You can also upload your own cover as a PDF." : ""}
        </p>
      ),
    });
  }

  sections.push({
    id: "delivery",
    title: "Delivery and pickup",
    body: (
      <ul className="grid gap-2">
        {DELIVERY_AREAS.map((area) => (
          <li key={area.id}>
            {area.label}: {rs(area.fee)}, {area.time} after dispatch.
          </li>
        ))}
        <li>Processing: {PROCESSING_TIME} before dispatch, as every book is made to order.</li>
        <li>Free pickup, in person or by PickMe Flash.</li>
        {express && <li>Express service from {rs(express.price)}, confirmed on WhatsApp.</li>}
      </ul>
    ),
  });

  return sections;
}

export default function ProductAccordions({ product }) {
  const sections = sectionsFor(product);
  const [active, setActive] = useState(sections[0]?.id);

  if (!sections.length) return null;
  const current = sections.find((s) => s.id === active) ?? sections[0];

  return (
    <div className="max-w-[1180px]">
      {/* Desktop and tablet: Aesop-style tab row, underline on the active tab, hairline under the row */}
      <div className="hidden md:block">
        <div className="flex border-b border-[#D6D2C4]" role="tablist" aria-label="Product information">
          {sections.map((s) => {
            const on = s.id === current.id;
            return (
              <button
                key={s.id}
                id={`tab-${s.id}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={`panel-${s.id}`}
                onClick={() => setActive(s.id)}
                className={`-mb-px min-w-[clamp(140px,16vw,220px)] shrink-0 border-b-2 pr-8 pb-4 text-left text-[clamp(18px,1.6vw,22px)] font-normal transition-colors duration-300 ${
                  on ? "border-head text-head" : "border-transparent text-mid hover:text-head"
                }`}
              >
                {s.title}
              </button>
            );
          })}
        </div>
        <div
          id={`panel-${current.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${current.id}`}
          className="max-w-[60rem] pt-7 text-[14px] leading-[1.7] font-normal text-mid"
        >
          {current.body}
        </div>
      </div>

      {/* Mobile: the same sections as an accordion list */}
      <div className="md:hidden">
        {sections.map((s, i) => (
          <details key={s.id} open={i === 0} className="group border-b border-[#D6D2C4]">
            <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[16px] font-normal text-head [&::-webkit-details-marker]:hidden">
              {s.title}
              <span aria-hidden="true" className="text-[18px] text-mid">
                <span className="group-open:hidden">+</span>
                <span className="hidden group-open:inline">−</span>
              </span>
            </summary>
            <div className="pb-5 text-[14px] leading-[1.7] font-normal text-mid">{s.body}</div>
          </details>
        ))}
      </div>
    </div>
  );
}
