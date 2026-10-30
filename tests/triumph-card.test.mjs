import assert from "node:assert/strict";
import test from "node:test";
import { centreLetterPreview, hasCentreLetter, isTriumphCardDesign } from "../src/lib/triumph-card.js";
import { isSouthKoreaSerif } from "../src/config/fonts.js";
import { parseCoverDesignInput } from "../src/lib/cover-design-input.js";

test("recognises the Triumph Card even when its imported catalogue code is missing", () => {
  assert.equal(isTriumphCardDesign({ name: "The Triumph Card" }), true);
  assert.equal(isTriumphCardDesign({ name: "The Trump Card" }), true);
  assert.equal(isTriumphCardDesign({ code: "2027-GAME-23", name: "Card design" }), true);
  assert.equal(isTriumphCardDesign({ name: "Another card" }), false);
});

test("admin checkbox controls centre-letter covers and preserves the Triumph Card default", () => {
  assert.equal(hasCentreLetter({ name: "The Trump Card" }), true);
  assert.equal(hasCentreLetter({ name: "The Trump Card", centreLetterEnabled: false }), false);
  assert.equal(hasCentreLetter({ name: "Bluebell", centreLetterEnabled: true }), true);
  assert.equal(hasCentreLetter({ name: "Bluebell" }), false);
  assert.equal(centreLetterPreview({ name: "The Trump Card" }), "/images/covers/triumph-card-blank.png");
  assert.equal(centreLetterPreview({ name: "Bluebell", centreLetterPreview: { url: "https://example.com/blank.png" } }), "https://example.com/blank.png");
});

test("accepts the uploaded South Koera Serif font as well as the correctly spelled name", () => {
  assert.equal(isSouthKoreaSerif({ name: "South Koera Serif", fileUrl: "https://example.com/font.woff2" }), true);
  assert.equal(isSouthKoreaSerif({ name: "South Korea Serif", fileUrl: "https://example.com/font.woff2" }), true);
  assert.equal(isSouthKoreaSerif({ name: "South Koera Serif", fileUrl: "" }), false);
});

test("new centre-letter covers require their own blank artwork", () => {
  const cover = {
    name: "Bluebell", code: "BLUEBELL", collection: "", description: "",
    image: { url: "https://res.cloudinary.com/demo/image/upload/colourpress/images/cover-designs/bluebell.png", publicId: "colourpress/images/cover-designs/bluebell" },
    sourceFile: { url: "", publicId: "" },
    centreLetterEnabled: true, centreLetterPreview: { url: "", publicId: "" },
    priceAdd: 0, order: 0, allowsColour: false, colours: [], isActive: true,
  };
  assert.match(parseCoverDesignInput(cover).error, /blank cover artwork/i);
  const blank = { url: "https://res.cloudinary.com/demo/image/upload/colourpress/images/cover-designs/bluebell-blank.png", publicId: "colourpress/images/cover-designs/bluebell-blank" };
  assert.equal(parseCoverDesignInput({ ...cover, centreLetterPreview: blank }).data.centreLetterEnabled, true);
});
