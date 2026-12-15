import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BUILTIN_FONTS, mergeFonts, resolvePersonalisationFont, fontFileError, normaliseFontOrder, swapFontOrder, insertFontOrder } from "../src/config/fonts.js";
import { buildCheckoutPayload } from "../src/lib/checkout-inputs.js";

test("font uploads accept actual bundled OTF, TTF and WOFF2 files and reject disguised files", () => {
  for (const name of ["PPNeueMontreal-Regular.otf", "InstrumentSerif-Regular.ttf", "GlacialIndifference-Regular.woff2"]) {
    const bytes = readFileSync(new URL(`../src/app/fonts/${name}`, import.meta.url));
    assert.equal(fontFileError(bytes, name), "");
  }
  assert.ok(fontFileError(Buffer.from("<script>alert(1)</script>"), "inter.ttf"));
  assert.ok(fontFileError(new Uint8Array(6 * 1024 * 1024), "inter.ttf"));
  assert.ok(fontFileError(new Uint8Array([0, 1]), "inter.ttf"));
});

test("included fonts can be hidden and reordered without reappearing as duplicate defaults", () => {
  const rows = mergeFonts([{ id: "montreal", name: "Montreal", order: 5, isActive: false }, { id: "font-inter", name: "Inter", order: 0, isActive: true, fileUrl: "https://example.com/inter.ttf" }]);
  assert.equal(rows.filter(row => row.id === "montreal").length, 1);
  assert.equal(rows.find(row => row.id === "montreal").isActive, false);
  assert.equal(rows.find(row => row.id === "montreal").css, BUILTIN_FONTS[0].css);
  assert.ok(rows.findIndex(row => row.id === "font-inter") < rows.findIndex(row => row.id === "montreal"));
});

test("checkout resolves uploaded fonts by ID or current name and rejects inactive or invented selections", () => {
  const font = { id: "font-inter", name: "Inter Regular", fileUrl: "https://example.com/inter.ttf", isActive: true };
  assert.equal(resolvePersonalisationFont([font], { fontId: font.id, font: "Forged name" }), font);
  assert.equal(resolvePersonalisationFont([{ ...font, isActive: false }], { fontId: font.id }), undefined);
  assert.equal(resolvePersonalisationFont([font], { font: font.name }), font);
  assert.equal(resolvePersonalisationFont(BUILTIN_FONTS, { font: "Montreal" }).id, "montreal");
  assert.equal(resolvePersonalisationFont([], { font: "Montreal" }), undefined);
});

test("cart checkout preserves font identity but does not trust a client font URL", () => {
  const { payload } = buildCheckoutPayload({ items: [{ key: "notebook", qty: 1, price: 1, config: { name: "Maya", font: "Inter Regular", fontId: "font-inter", fontUrl: "https://untrusted.test/font.ttf" } }], orderAddons: [], form: { firstName: "Maya", lastName: "Perera", email: "maya@example.com", phone: "0771234567", area: "pickup" } });
  assert.equal(payload.items[0].personalisation.fontId, "font-inter");
  assert.equal(payload.items[0].personalisation.fontUrl, undefined);
});

test("duplicate legacy positions become consecutive unique positions", () => {
  const fonts = [{ id: "a", name: "Alpha", order: 1 }, { id: "b", name: "Beta", order: 1 }, { id: "c", name: "Gamma", order: 9 }];
  assert.deepEqual(normaliseFontOrder(fonts).map(font => font.order), [1, 2, 3]);
  assert.deepEqual(fonts.map(font => font.order), [1, 1, 9]);
});

test("moving to an occupied position swaps exactly those two fonts", () => {
  const fonts = [{ id: "a", name: "Alpha", order: 1 }, { id: "b", name: "Beta", order: 2 }, { id: "c", name: "Gamma", order: 3 }];
  const swapped = swapFontOrder(fonts, "c", 1);
  assert.deepEqual(swapped.map(font => font.id), ["c", "b", "a"]);
  assert.deepEqual(swapped.map(font => font.order), [1, 2, 3]);
  assert.deepEqual(swapFontOrder(swapped, "c", 3).map(font => font.id), ["a", "b", "c"]);
  assert.throws(() => swapFontOrder(fonts, "missing", 1));
});

test("inserting a new font shifts later positions instead of creating duplicates", () => {
  const fonts = [{ id: "a", name: "Alpha", order: 1 }, { id: "b", name: "Beta", order: 2 }];
  const added = insertFontOrder(fonts, { id: "c", name: "Gamma" }, 1);
  assert.deepEqual(added.map(font => font.id), ["c", "a", "b"]);
  assert.deepEqual(added.map(font => font.order), [1, 2, 3]);
});
