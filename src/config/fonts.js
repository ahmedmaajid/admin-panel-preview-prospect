export const BUILTIN_FONTS = [
  { id: "montreal", name: "Montreal", css: "var(--font-pp-montreal), sans-serif", order: 0, isActive: true, builtin: true, fileUrl: "" },
  { id: "clean", name: "Clean", css: "var(--font-switzer), sans-serif", order: 1, isActive: true, builtin: true, fileUrl: "" },
  { id: "plain", name: "Plain", css: "Arial, Helvetica, sans-serif", order: 2, isActive: true, builtin: true, fileUrl: "" },
];

export function isSouthKoreaSerif(font) {
  return /^south (?:korea|koera) serif$/i.test(font?.name?.trim() || "") && Boolean(font.fileUrl);
}

export function mergeFonts(rows = []) {
  const overrides = new Map(rows.map(row => [row.id, row]));
  return [...BUILTIN_FONTS.map(font => ({ ...font, ...overrides.get(font.id) })), ...rows.filter(row => !BUILTIN_FONTS.some(font => font.id === row.id))]
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export function normaliseFontOrder(fonts) {
  return fonts.filter(font => !font.archived).slice().sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
    .map((font, index) => ({ ...font, order: index + 1 }));
}

export function swapFontOrder(fonts, id, position) {
  const ordered = normaliseFontOrder(fonts);
  const from = ordered.findIndex(font => font.id === id);
  if (from === -1) throw new Error("Font not found.");
  const to = Math.max(0, Math.min(ordered.length - 1, position - 1));
  [ordered[from], ordered[to]] = [ordered[to], ordered[from]];
  return ordered.map((font, index) => ({ ...font, order: index + 1 }));
}

export function insertFontOrder(fonts, font, position) {
  const ordered = normaliseFontOrder(fonts);
  ordered.splice(Math.max(0, Math.min(ordered.length, position - 1)), 0, font);
  return ordered.map((font, index) => ({ ...font, order: index + 1 }));
}

export function fontNamesEqual(left, right) {
  return String(left || "").trim().replace(/\s+/g, " ").toLowerCase() === String(right || "").trim().replace(/\s+/g, " ").toLowerCase();
}

export function resolvePersonalisationFont(fonts, selection) {
  const byId = selection.fontId && fonts.find(font => font.id === selection.fontId && font.isActive !== false);
  if (byId) return byId;
  return fonts.find(font => fontNamesEqual(font.name, selection.font) && font.isActive !== false);
}

export function fontFileError(bytes, filename) {
  if (!bytes || bytes.length < 12 || bytes.length > 5 * 1024 * 1024) return "Choose a font file up to 5 MB.";
  const extension = filename.toLowerCase().split(".").pop();
  const signature = Array.from(bytes.slice(0, 4)).map(value => String.fromCharCode(value)).join("");
  const valid = (extension === "ttf" && bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0)
    || ((extension === "otf" || extension === "ttf") && signature === "OTTO")
    || (extension === "woff" && signature === "wOFF")
    || (extension === "woff2" && signature === "wOF2");
  return valid ? "" : "Upload a valid OTF, TTF, WOFF or WOFF2 font file.";
}
