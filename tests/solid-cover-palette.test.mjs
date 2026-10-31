import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SOLID_COVER, PRINTED_LETTERING_COLOURS, SOLID_COVER_GROUPS, SOLID_COVERS, findSolidCover } from "../src/config/solid-covers.js";

test("the supplied solid-cover palette stays grouped and orderable", () => {
  assert.equal(SOLID_COVER_GROUPS.length, 11);
  assert.ok(SOLID_COVER_GROUPS.every(group => group.colours.length === 10));
  assert.equal(SOLID_COVERS.length, 110);
  assert.equal(new Set(SOLID_COVERS.map(colour => colour.name)).size, 110);
  assert.ok(SOLID_COVERS.every(colour => /^#[0-9A-F]{6}$/.test(colour.hex)));
  assert.equal(findSolidCover("Navy")?.hex, "#0B2247");
  assert.equal(findSolidCover("Teal")?.hex, "#4CAEB2");
  assert.equal(findSolidCover("Pure White")?.hex, "#FFFFFF");
  assert.ok(findSolidCover(DEFAULT_SOLID_COVER));
});

test("lettering choices remain separate and old solid-cover baskets remain valid", () => {
  assert.deepEqual(PRINTED_LETTERING_COLOURS.map(colour => colour.name), ["Navy", "Teal", "Lime", "Purple", "Pink"]);
  assert.equal(findSolidCover("Purple")?.hex, "#a150d1");
  assert.equal(findSolidCover("Pink")?.hex, "#e71880");
});
