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
export function centreCharacter(value) {
  const text = limitPersonalisationText(String(value || "").trim(), 1);
  return /^[a-z]$/.test(text) ? text.toUpperCase() : text;
}
