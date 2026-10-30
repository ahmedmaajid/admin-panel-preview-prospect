import test from "node:test";
import assert from "node:assert/strict";
import { deliverySettingsFor, cleanDeliverySettings, validDeliveryDate } from "../src/lib/delivery-settings.js";
import { calculateDeliveryEstimate, formatDeliveryWindow } from "../src/lib/delivery-dates.js";

const at = new Date("2026-10-30T06:00:00Z");
const initial = () => deliverySettingsFor(null);

test("legacy settings retain ranges and the launch pre-order until admin changes them", () => {
  const settings = deliverySettingsFor({ normalMinWorkingDays: 8, normalMaxWorkingDays: 12 });
  assert.equal(settings.normalMinWorkingDays, 8);
  assert.equal(settings.preorder.enabled, true);
  assert.equal(calculateDeliveryEstimate(settings, at).deliveriesFrom, "2026-11-12");
  assert.equal(deliverySettingsFor({ preorder: { enabled: false } }).preorder.enabled, false);
});

test("pre-order switch, date and message drive the estimate without changing earlier snapshots", () => {
  const settings = initial();
  const original = calculateDeliveryEstimate(settings, at);
  const changed = cleanDeliverySettings({ ...settings, preorder: { enabled: true, deliveriesFrom: "2026-12-01", message: "  Holiday collection  " } });
  const later = calculateDeliveryEstimate(changed, at);
  assert.equal(later.deliveriesFrom, "2026-12-01");
  assert.match(formatDeliveryWindow(later), /1 December 2026 onwards\. Holiday collection/);
  assert.equal(original.deliveriesFrom, "2026-11-12");
  assert.equal(original.preorderMessage, "");
  const off = calculateDeliveryEstimate({ ...changed, preorder: { ...changed.preorder, enabled: false } }, at);
  assert.equal(off.preorder, undefined);
  assert.equal(off.earliestDate, "2026-11-10");
});

test("pre-orders take priority, then temporary dates and closures govern arrivals", () => {
  const settings = { ...initial(), temporaryOverride: { enabled: true, minWorkingDays: 1, maxWorkingDays: 2, startsOn: "2026-10-01", endsOn: "2026-11-30" }, nonWorkingDays: [{ date: "2026-11-13", name: "Closure" }] };
  assert.equal(calculateDeliveryEstimate(settings, at).preorder, true);
  const after = calculateDeliveryEstimate(settings, new Date("2026-11-12T06:00:00Z"));
  assert.equal(after.preorder, undefined);
  assert.equal(after.source, "temporary");
  assert.equal(after.earliestDate, "2026-11-16");
});

test("settings reject impossible dates, reversed ranges, duplicate closures and unsafe message lengths", () => {
  assert.equal(validDeliveryDate("2026-02-30"), false);
  assert.equal(validDeliveryDate("2028-02-29"), true);
  assert.throws(() => cleanDeliverySettings({ ...initial(), preorder: { enabled: true, deliveriesFrom: "2026-02-30" } }), /valid pre-order/);
  assert.throws(() => cleanDeliverySettings({ ...initial(), normalMinWorkingDays: 20, normalMaxWorkingDays: 2 }), /normal range/);
  assert.throws(() => cleanDeliverySettings({ ...initial(), preorder: { enabled: true, deliveriesFrom: "2026-12-01", message: "x".repeat(241) } }), /240/);
  assert.throws(() => cleanDeliverySettings({ ...initial(), nonWorkingDays: [{ date: "2026-12-01", name: "One" }, { date: "2026-12-01", name: "Two" }] }), /once/);
  assert.throws(() => cleanDeliverySettings(null), /valid delivery/);
});
