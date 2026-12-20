"use client";

import { ADD_ONS, DELIVERY_AREAS, FOIL_COLOURS, FULFILMENT, PROCESSING_TIME } from "@/config/pricing";
import { isPremiumCategory } from "@/lib/product-category";

const rs = (n) => `LKR ${new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;
const addOn = (slug) => ADD_ONS.find((a) => a.slug === slug);
const COVER = { hardcover: "Hardcover", softcover: "Softcover" };
const BIND = { spiral: "Spiral bound", hardbound: "Hardbound", perfectbound: "Perfect bound" };
const bindingName = (b) => (typeof b === "string" ? BIND[b] || b : b?.name || BIND[b?.binding] || b?.binding || "");
const bindingNames = (list) => [...new Set((list || []).map(bindingName).filter(Boolean))];

function sectionsFor(product) {
  const layout = product.layouts?.[0];
  const premiumProduct = isPremiumCategory(product.category);
  const extras = ["book-ribbon", "book-band", "off-white-pages", "gift-wrap"].map(addOn).filter(Boolean);
  const foiling = addOn("custom-foiling");
  const sections = [];

  if (product.description) {
    // Description in Aesop's manner: copy, then short "Label: value" lines from real fields
    const lines = [
      layout && ["Layout", layout.label],
      product.coverTypes?.length && ["Cover", product.coverTypes.map((c) => COVER[c] || c).join(" or ")],
      product.bindings?.length && ["Binding", bindingNames(product.bindings).join(" or ")],
      // TODO: inner page options per product (innerPages) once the client confirms them
      product.innerPages?.length && ["Pages", product.innerPages.map((p) => p.label).join(", ")],
      ["Personalisation", premiumProduct ? "Your name or initials in an elegant debossed finish" : `Your name in ${FOIL_COLOURS.join(", ").toLowerCase()} foil`],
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
  const shownAddons = product.clientCatalogue ? product.addons || [] : product.addons?.length ? product.addons : extras;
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
          {premiumProduct ? (
            <>Personalise your cover with your name or initials in an elegant debossed finish.{product.customisation?.maxNameLength ? ` Up to ${product.customisation.maxNameLength} characters.` : ""}</>
          ) : (
            <>
              Add your name or initials in {FOIL_COLOURS.slice(0, -1).join(", ").toLowerCase()} or {FOIL_COLOURS.at(-1).toLowerCase()} foil
              {foiling ? `, ${rs(foiling.price)}` : ""}.
              {product.customisation?.maxNameLength ? ` Up to ${product.customisation.maxNameLength} characters.` : ""}
              {product.customisation?.allowOwnDesign ? " You can also upload your own cover as a PDF." : ""}
            </>
          )}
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
        <li>Free pickup from {FULFILMENT.pickup.location}, in person or by PickMe Flash.</li>
      </ul>
    ),
  });

  return sections;
}

export default function ProductAccordions({ product }) {
  const sections = sectionsFor(product);

  if (!sections.length) return null;

  return (
    <div className="max-w-[1180px]">
      <div className="border-t border-neutral-200 font-glacial">
        {sections.map((s) => (
          <details key={s.id} className="group border-b border-neutral-200">
            <summary className="flex cursor-pointer list-none items-center justify-between py-6 font-montreal text-[14px] font-medium text-neutral-900 [&::-webkit-details-marker]:hidden">
              {s.title}
              <span aria-hidden="true" className="text-[18px] text-mid">
                <span className="group-open:hidden">+</span>
                <span className="hidden group-open:inline">−</span>
              </span>
            </summary>
            <div className="pb-5 text-[16px] leading-[1.7] font-normal text-mid">{s.body}</div>
          </details>
        ))}
      </div>
    </div>
  );
}
