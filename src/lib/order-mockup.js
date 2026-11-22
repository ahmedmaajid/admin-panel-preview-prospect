import { findSolidCover } from "../config/solid-covers.js";
import { BAND_COLOURS, RIBBON_COLOURS } from "../config/book-accessories.js";
import { centreLetterPreview } from "./triumph-card.js";

const safeImage = value => typeof value === "string" && (value.startsWith("/images/") || /^https:\/\//i.test(value)) ? value : "";
const hex = value => /^#[\da-f]{6}$/i.test(value || "") ? value : "";
const accessoryColour = (note, label, colours) => {
  const name = String(note || "").match(new RegExp(`${label} colour:\\s*([^·\\n]+)`, "i"))?.[1]?.trim();
  return colours.find(([value]) => value === name)?.[1] || "";
};

// A visual specification, not a screenshot or production artwork. Only the
// server writes it, using validated selections and authoritative catalogue art.
export function mockupSnapshot({ designImage = "", colourHex = "", centre = false, accessorySlugs = [], bandColourHex = "", ribbonColourHex = "" }) {
  return { version: 1, designImage: safeImage(designImage), colourHex: hex(colourHex), centre,
    addons: accessorySlugs.map(slug => ({ "book-band": "band", "book-ribbon": "ribbon" })[slug] || slug),
    bandColour: hex(bandColourHex),
    ribbonColour: hex(ribbonColourHex) };
}

export function orderMockup(item) {
  if (item.ownDesignUrl) return { available: false, reason: "This item uses uploaded artwork. Use View design to open the original file." };
  const saved = item.mockup?.version === 1 ? item.mockup : null;
  const solid = item.cover?.name === "Solid colour";
  const centre = saved ? saved.centre : item.personalisation?.placement === "Centre" || /Centre character:/i.test(item.note || "");
  const image = saved ? safeImage(saved.designImage) : centre ? centreLetterPreview({ name: item.cover?.name }) : safeImage(item.cover?.thumbnail);
  const colour = saved ? hex(saved.colourHex) : hex(item.colour?.hex) || (solid ? findSolidCover(item.colour?.name)?.hex : "");
  if (!(solid ? colour : image)) return { available: false, reason: "The artwork or colour needed for this older order was not saved. Use its written specifications; a reliable mockup cannot be shown." };
  const text = item.personalisation?.text || "";
  const foilName = String(item.personalisation?.foil || "").toLowerCase();
  const addons = saved?.addons || (item.addOns || []).flatMap(addon => /book band/i.test(addon.name) ? ["band"] : /book ribbon/i.test(addon.name) ? ["ribbon"] : []);
  return { available: true, historical: !saved, image, colour,
    name: centre ? "" : text, monogram: centre ? text : "",
    place: String(item.personalisation?.placement || "").toLowerCase(),
    foil: foilName.includes("designer") ? "designer" : foilName === "rose gold" ? "rose" : foilName,
    foilHex: hex(item.personalisation?.foilHex),
    binding: item.binding || "", spiralColour: item.spiralColour || "black",
    addons: addons.filter(slug => slug !== "ribbon" || ["hardbound", "perfectbound"].includes(item.binding)),
    bandColour: saved?.bandColour || accessoryColour(item.note, "Book band", BAND_COLOURS),
    ribbonColour: saved?.ribbonColour || accessoryColour(item.note, "Book ribbon", RIBBON_COLOURS) };
}
