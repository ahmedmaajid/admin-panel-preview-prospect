import test from "node:test";
import assert from "node:assert/strict";
import { addWorkingDays, calculateDeliveryEstimate, effectiveDeliveryRange } from "../src/lib/delivery-dates.js";

const settings = {
  normalMinWorkingDays: 7,
  normalMaxWorkingDays: 10,
  temporaryOverride: { enabled: false, minWorkingDays: 12, maxWorkingDays: 15, startsOn: "2026-11-01", endsOn: "2026-11-30" },
  nonWorkingDays: [],
};

test("working-day calculation skips weekends", () => {
  assert.equal(addWorkingDays("2026-10-23", 1), "2026-10-26");
  assert.equal(addWorkingDays("2026-10-20", 10), "2026-11-03");
});

test("working-day calculation skips admin non-working dates", () => {
  assert.equal(addWorkingDays("2026-10-23", 1, ["2026-10-26"]), "2026-10-27");
});

test("temporary range activates only inside its date window", () => {
  const enabled = { ...settings, temporaryOverride: { ...settings.temporaryOverride, enabled: true } };
  assert.deepEqual(effectiveDeliveryRange(enabled, "2026-11-10"), { minWorkingDays: 12, maxWorkingDays: 15, source: "temporary" });
  assert.deepEqual(effectiveDeliveryRange(enabled, "2026-12-01"), { minWorkingDays: 7, maxWorkingDays: 10, source: "normal" });
});

test("estimate stores concrete dates for an order snapshot", () => {
  const estimate = calculateDeliveryEstimate(settings, new Date("2026-10-20T06:00:00.000Z"));
  assert.equal(estimate.placedOn, "2026-10-20");
  assert.equal(estimate.earliestDate, "2026-10-29");
  assert.equal(estimate.latestDate, "2026-11-03");
});
