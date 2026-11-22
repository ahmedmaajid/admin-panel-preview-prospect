export const BINDING_PRICING_KEY = "binding-pricing";
export const MAX_BINDING_SURCHARGE = 1000000;
export const DEFAULT_BINDINGS = [
  { value: "spiral", label: "Spiral bound", surcharge: 300, active: true },
  { value: "hardbound", label: "Hardbound", surcharge: 0, active: true },
  { value: "perfectbound", label: "Perfect bound", surcharge: 0, active: true },
];
export const DEFAULT_SPIRAL_COLOURS = [
  { value: "black", label: "Black", hex: "#202020", active: true },
  { value: "white", label: "White", hex: "#f5f3ee", active: true },
];
import { BAND_COLOURS, RIBBON_COLOURS } from "../config/book-accessories.js";
import { SOLID_COVER_GROUPS, PRINTED_LETTERING_COLOURS } from "../config/solid-covers.js";
const colourRows = (rows) => rows.map(([label, hex]) => ({ value: label.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), label, hex, active: true }));
export const DEFAULT_BAND_COLOURS = colourRows(BAND_COLOURS);
export const DEFAULT_RIBBON_COLOURS = colourRows(RIBBON_COLOURS);
const slug = (value) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const DEFAULT_SOLID_COVER_COLOURS = SOLID_COVER_GROUPS.flatMap(({ name: group, colours }) => colours.map(([label, hex]) => ({ value: `${slug(group)}-${slug(label)}`, label, hex, group, active: true })));
export const DEFAULT_PRINTED_LETTERING_COLOURS = PRINTED_LETTERING_COLOURS.map(({ name: label, hex }) => ({ value: slug(label), label, hex, active: true }));
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safeAmount = (value, fallback = 0) => Number.isSafeInteger(value) && value >= 0 && value <= MAX_BINDING_SURCHARGE ? value : fallback;

export function bindingPricingFor(saved) {
  const bindings = Array.isArray(saved?.bindings) ? saved.bindings.map((row) => ({
    value: row.value, label: row.label, surcharge: safeAmount(row.surcharge), active: row.active !== false,
  })) : DEFAULT_BINDINGS.map((row) => ({ ...row }));
  // Keep the first Spiral-only version readable if this is the first visit after upgrade.
  if (!Array.isArray(saved?.bindings) && Number.isSafeInteger(saved?.spiralSurcharge)) bindings[0].surcharge = safeAmount(saved.spiralSurcharge, 300);
  const spiralColours = Array.isArray(saved?.spiralColours) ? saved.spiralColours.map((row) => ({
    value: row.value, label: row.label, hex: row.hex, active: row.active !== false,
  })) : DEFAULT_SPIRAL_COLOURS.map((row) => ({ ...row }));
  const bandColours = Array.isArray(saved?.bandColours) ? saved.bandColours.map((row) => ({ value: row.value, label: row.label, hex: row.hex, active: row.active !== false })) : DEFAULT_BAND_COLOURS.map((row) => ({ ...row }));
  const ribbonColours = Array.isArray(saved?.ribbonColours) ? saved.ribbonColours.map((row) => ({ value: row.value, label: row.label, hex: row.hex, active: row.active !== false })) : DEFAULT_RIBBON_COLOURS.map((row) => ({ ...row }));
  const solidCoverColours = Array.isArray(saved?.solidCoverColours) ? saved.solidCoverColours.map((row) => ({ value: row.value, label: row.label, hex: row.hex, group: row.group, active: row.active !== false })) : DEFAULT_SOLID_COVER_COLOURS.map((row) => ({ ...row }));
  const printedLetteringColours = Array.isArray(saved?.printedLetteringColours) ? saved.printedLetteringColours.map((row) => ({ value: row.value, label: row.label, hex: row.hex, active: row.active !== false })) : DEFAULT_PRINTED_LETTERING_COLOURS.map((row) => ({ ...row }));
  return { bindings, spiralColours, bandColours, ribbonColours, solidCoverColours, printedLetteringColours };
}

export function cleanBindingPricing(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !["bindings", "spiralColours", "bandColours", "ribbonColours", "solidCoverColours", "printedLetteringColours"].includes(key))) throw new Error("Enter valid price management details.");
  const cleanRows = (rows, kind) => {
    const max = kind === "solid cover colour" ? 200 : 30;
    if (!Array.isArray(rows) || rows.length < (kind === "binding" ? 1 : 0) || rows.length > max) throw new Error(`Enter between ${kind === "binding" ? "1 and" : "0 and"} ${max} ${kind === "binding" ? "bindings" : "spiral colours"}.`);
    const seen = new Set();
    return rows.map((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row) || Object.keys(row).some((key) => !["value", "label", "surcharge", "hex", "active", "group"].includes(key))) throw new Error(`Enter valid ${kind} details.`);
      const value = typeof row.value === "string" ? row.value.trim().toLowerCase() : "";
      const label = typeof row.label === "string" ? row.label.trim() : "";
      if (!slugPattern.test(value) || !label || label.length > 60 || seen.has(value)) throw new Error(`Each ${kind} needs a unique short name.`);
      seen.add(value);
      if (typeof row.active !== "boolean") throw new Error(`Choose whether ${label} is active.`);
      if (kind === "binding") {
        if (!Number.isSafeInteger(row.surcharge) || row.surcharge < 0 || row.surcharge > MAX_BINDING_SURCHARGE) throw new Error(`${label} price must be a whole LKR amount from 0 to 1,000,000.`);
        return { value, label, surcharge: row.surcharge, active: row.active };
      }
      const hex = typeof row.hex === "string" ? row.hex.toUpperCase() : "";
      if (!/^#[0-9A-F]{6}$/.test(hex)) throw new Error(`${label} needs a valid colour.`);
      const colour = { value, label, hex, active: row.active };
      if (kind === "solid cover colour") {
        const group = typeof row.group === "string" ? row.group.trim() : "";
        if (!group || group.length > 60) throw new Error(`${label} needs a colour family name.`);
        colour.group = group;
      }
      return colour;
    });
  };
  const bindings = cleanRows(body.bindings, "binding");
  const spiralColours = cleanRows(body.spiralColours, "spiral colour");
  const bandColours = cleanRows(body.bandColours, "book band colour");
  const ribbonColours = cleanRows(body.ribbonColours, "book ribbon colour");
  const solidCoverColours = cleanRows(body.solidCoverColours, "solid cover colour");
  const printedLetteringColours = cleanRows(body.printedLetteringColours, "printed lettering colour");
  if (!bindings.some((row) => row.active)) throw new Error("Keep at least one binding active.");
  if (!bandColours.some((row) => row.active)) throw new Error("Keep at least one book band colour available.");
  if (!ribbonColours.some((row) => row.active)) throw new Error("Keep at least one book ribbon colour available.");
  if (!solidCoverColours.some((row) => row.active)) throw new Error("Keep at least one solid cover colour available.");
  if (!printedLetteringColours.some((row) => row.active)) throw new Error("Keep at least one printed lettering colour available.");
  return { bindings, spiralColours, bandColours, ribbonColours, solidCoverColours, printedLetteringColours };
}
