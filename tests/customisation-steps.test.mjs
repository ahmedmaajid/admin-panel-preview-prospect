import test from "node:test";
import assert from "node:assert/strict";
import { customisationSteps, textStepForLetteringChoice } from "../src/lib/customisation-steps.js";

test("lettering and foil steps remain available when optional text is left blank", () => {
  const steps = customisationSteps({ clientCatalogue: true, hasPages: true, addonCount: 5 });
  assert.deepEqual(steps.map(({ id, page }) => [id, page]), [
    ["options", undefined], ["pages", undefined], ["name", undefined],
    ["lettering", undefined], ["finish", undefined], ["addons", 0], ["addons", 1],
  ]);
  assert.equal(textStepForLetteringChoice(steps, false), 2);
});

test("entering a name or initials keeps lettering and placement/foil choices accessible", () => {
  const steps = customisationSteps({ clientCatalogue: true, hasPages: true });
  assert.deepEqual(steps.map(({ id }) => id), ["options", "pages", "name", "lettering", "finish"]);
  assert.equal(textStepForLetteringChoice(steps, true), -1);
});

test("gift sets omit page selection and uploaded covers retain their upload step", () => {
  const gift = customisationSteps({ isGift: true, hasPages: true, coverMode: "upload", addonCount: 1 });
  assert.deepEqual(gift.map(({ id }) => id), ["design", "name", "lettering", "finish", "addons"]);
});
