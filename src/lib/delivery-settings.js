export const DEFAULT_DELIVERY_SETTINGS = Object.freeze({
  key: "delivery",
  normalMinWorkingDays: 7,
  normalMaxWorkingDays: 10,
  temporaryOverride: { enabled: false, minWorkingDays: 7, maxWorkingDays: 10, startsOn: "", endsOn: "" },
  // Initial launch values also cover existing settings saved before pre-orders.
  preorder: { enabled: true, deliveriesFrom: "2026-11-12", message: "" },
  nonWorkingDays: [],
});

export function deliverySettingsFor(saved) {
  return {
    ...DEFAULT_DELIVERY_SETTINGS, ...saved,
    temporaryOverride: { ...DEFAULT_DELIVERY_SETTINGS.temporaryOverride, ...saved?.temporaryOverride },
    preorder: { ...DEFAULT_DELIVERY_SETTINGS.preorder, ...saved?.preorder },
    nonWorkingDays: saved?.nonWorkingDays || [],
  };
}

const validDays = value => Number.isInteger(value) && value >= 1 && value <= 60;
export function validDeliveryDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function cleanDeliverySettings(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Enter valid delivery settings.");
  const normalMinWorkingDays = Number(body.normalMinWorkingDays);
  const normalMaxWorkingDays = Number(body.normalMaxWorkingDays);
  const temporaryOverride = {
    enabled: body.temporaryOverride?.enabled === true,
    minWorkingDays: Number(body.temporaryOverride?.minWorkingDays),
    maxWorkingDays: Number(body.temporaryOverride?.maxWorkingDays),
    startsOn: String(body.temporaryOverride?.startsOn || ""),
    endsOn: String(body.temporaryOverride?.endsOn || ""),
  };
  if (!body.preorder || typeof body.preorder.enabled !== "boolean") throw new Error("Choose whether pre-orders are enabled.");
  const preorder = {
    enabled: body.preorder.enabled,
    deliveriesFrom: String(body.preorder.deliveriesFrom || ""),
    message: typeof body.preorder.message === "string" ? body.preorder.message.trim() : "",
  };
  if ((preorder.enabled || preorder.deliveriesFrom) && !validDeliveryDate(preorder.deliveriesFrom)) throw new Error("Choose a valid pre-order delivery start date.");
  if (preorder.message.length > 240 || /[\u0000-\u001f\u007f]/.test(preorder.message)) throw new Error("Keep the pre-order message to 240 characters on one line.");
  if (!validDays(normalMinWorkingDays) || !validDays(normalMaxWorkingDays) || normalMinWorkingDays > normalMaxWorkingDays) throw new Error("Enter a normal range from 1 to 60 working days.");
  if (!validDays(temporaryOverride.minWorkingDays) || !validDays(temporaryOverride.maxWorkingDays) || temporaryOverride.minWorkingDays > temporaryOverride.maxWorkingDays) throw new Error("Enter a valid temporary range.");
  if (temporaryOverride.enabled && (!validDeliveryDate(temporaryOverride.startsOn) || !validDeliveryDate(temporaryOverride.endsOn) || temporaryOverride.startsOn > temporaryOverride.endsOn)) throw new Error("Choose a valid start and end date for the temporary range.");
  if (!Array.isArray(body.nonWorkingDays) || body.nonWorkingDays.length > 366) throw new Error("Use up to 366 non-working dates.");
  const nonWorkingDays = body.nonWorkingDays.map(row => ({ date: String(row?.date || ""), name: String(row?.name || "").trim(), excluded: true }));
  if (nonWorkingDays.some(row => !validDeliveryDate(row.date) || !row.name || row.name.length > 80 || /[\u0000-\u001f\u007f]/.test(row.name))) throw new Error("Each non-working day needs a valid date and a name of up to 80 characters.");
  if (new Set(nonWorkingDays.map(row => row.date)).size !== nonWorkingDays.length) throw new Error("Each non-working date can be added once.");
  return { normalMinWorkingDays, normalMaxWorkingDays, temporaryOverride, preorder, nonWorkingDays };
}
