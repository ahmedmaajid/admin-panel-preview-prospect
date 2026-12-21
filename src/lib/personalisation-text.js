const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
export const personalisationCharacters = value => Array.from(segmenter.segment(String(value || "").normalize("NFC")), part => part.segment);
export const personalisationLength = value => personalisationCharacters(value).length;
export function personalisationLimit(product) {
  const limit = Number(product.customisation?.maxNameLength ?? product.maxNameLength);
  return Number.isInteger(limit) && limit > 0 ? Math.min(limit, 240) : 20;
}
export function limitPersonalisationText(value, limit) {
  const text = String(value || "").replace(/[\u0000-\u001f\u007f]/g, "");
  return personalisationCharacters(text).slice(0, Math.max(0, limit)).join("");
}
// Initials may contain short letter groups separated by spaces, dots, apostrophes
// or hyphens (for example `AJ`, `ABC`, `A J`, or `A.J.`), or a short numeric string.
export function isInitialsOnly(value) {
  const text = String(value || "").trim();
  return !text || /^(?:\d{1,3}|\p{L}{1,3}(?:[ .'-]+\p{L}{1,3}){0,3}\.?$)/u.test(text);
}
export function centreCharacter(value) {
  const text = limitPersonalisationText(String(value || "").trim(), 1);
  return /^[a-z]$/.test(text) ? text.toUpperCase() : text;
}

export function repeatedPersonalisationLetter(value) {
  const letters = String(value || "").normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase().match(/\p{L}/gu) || [];
  const seen = new Set();
  for (const letter of letters) {
    if (seen.has(letter)) return letter.toLocaleUpperCase();
    seen.add(letter);
  }
  return "";
}
