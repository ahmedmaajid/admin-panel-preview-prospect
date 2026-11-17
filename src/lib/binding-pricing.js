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
  return { bindings, spiralColours };
}

export function cleanBindingPricing(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !["bindings", "spiralColours"].includes(key))) throw new Error("Enter valid price management details.");
  const cleanRows = (rows, kind) => {
    const max = kind === "binding" ? 30 : 30;
    if (!Array.isArray(rows) || rows.length < (kind === "binding" ? 1 : 0) || rows.length > max) throw new Error(`Enter between ${kind === "binding" ? "1 and" : "0 and"} ${max} ${kind === "binding" ? "bindings" : "spiral colours"}.`);
    const seen = new Set();
    return rows.map((row) => {
      if (!row || typeof row !== "object" || Array.isArray(row) || Object.keys(row).some((key) => !["value", "label", "surcharge", "hex", "active"].includes(key))) throw new Error(`Enter valid ${kind} details.`);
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
      return { value, label, hex, active: row.active };
    });
  };
  const bindings = cleanRows(body.bindings, "binding");
  const spiralColours = cleanRows(body.spiralColours, "spiral colour");
  if (!bindings.some((row) => row.active)) throw new Error("Keep at least one binding active.");
  return { bindings, spiralColours };
}
