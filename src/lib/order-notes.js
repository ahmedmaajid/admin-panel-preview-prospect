export const BAG_NOTE_KEY = "cp-bag-note";
export const NOTE_LIMIT = 500;
export const COMBINED_NOTE_LIMIT = NOTE_LIMIT * 2 + 40;

export function combineOrderNotes(bagNotes, deliveryNotes) {
  const bag = String(bagNotes || "").trim();
  const delivery = String(deliveryNotes || "").trim();
  if (!bag) return delivery;
  return [`Order note:\n${bag}`, delivery ? `Delivery note:\n${delivery}` : ""].filter(Boolean).join("\n\n");
}

// Keep gift messages and delivery instructions when the bag hands notes over.
// Assigning the field replaces earlier bag notes instead of appending duplicates.
export function checkoutFormWithBagNote(form, note) {
  return { ...(form && typeof form === "object" && !Array.isArray(form) ? form : {}), bagNotes: String(note || "") };
}

export function clearSubmittedNotes(form, submitted) {
  const next = { ...form };
  for (const field of ["bagNotes", "notes", "giftMessage"]) {
    if (typeof submitted?.[field] === "string" && next[field] === submitted[field]) next[field] = "";
  }
  if (submitted?.gift === true && form.gift === true && form.giftMessage === submitted.giftMessage) next.gift = false;
  return next;
}
