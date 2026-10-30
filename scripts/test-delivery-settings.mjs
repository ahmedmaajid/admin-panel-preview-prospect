// Exercise admin save -> public estimate with isolated MongoDB settings only.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks, createRequire } from "node:module";
import { existsSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";
import mongoose from "mongoose";

createRequire(import.meta.url)("@next/env").loadEnvConfig(process.cwd());
const root = process.cwd();
const collection = `delivery_settings_test_${randomUUID().replaceAll("-", "")}`;
const mocks = {
  "@/lib/mongodb": "export default async function connectDB() {}",
  "@/models/DeliverySettings": "export default globalThis.deliverySettingsTestModel",
  "@/lib/admin-request": "export async function requireActiveAdmin() { return globalThis.deliverySettingsTestAdmin ? { admin: { _id: 'delivery-test-admin' } } : null; } export const isSameOrigin = () => true",
};
const hooks = registerHooks({ resolve(specifier, context, next) {
  if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
  if (specifier === "next/server") return next(pathToFileURL(path.join(root, "node_modules/next/server.js")).href, context);
  if (specifier.startsWith("@/")) return next(pathToFileURL(path.join(root, "src", `${specifier.slice(2)}.js`)).href, context);
  if (specifier.startsWith(".") && context.parentURL?.startsWith(pathToFileURL(path.join(root, "src") + path.sep).href) && !path.extname(specifier)) {
    const url = new URL(`${specifier}.js`, context.parentURL);
    if (existsSync(fileURLToPath(url))) return next(url.href, context);
  }
  return next(specifier, context);
} });

try {
  const { default: Settings } = await import("../src/models/DeliverySettings.js");
  const TestSettings = mongoose.model(collection, Settings.schema.clone(), collection);
  globalThis.deliverySettingsTestModel = TestSettings;
  globalThis.deliverySettingsTestAdmin = true;
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000, autoCreate: false, autoIndex: false });
  await TestSettings.createIndexes();
  const admin = await import("../src/app/api/admin/settings/delivery/route.js");
  const storefront = await import("../src/app/api/delivery-estimate/route.js");
  const { currentDeliveryEstimate } = await import("../src/lib/delivery-estimate.js");
  const { NextRequest } = await import("next/server");
  const request = (method, body, origin = "http://localhost:3000") => new NextRequest("http://localhost:3000/api/admin/settings/delivery", { method, headers: { origin, "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const initial = await (await admin.GET(request("GET"))).json();
  assert.equal(initial.settings.preorder.enabled, true);
  const settings = { ...initial.settings, preorder: { enabled: true, deliveriesFrom: "2099-12-01", message: "Test collection" } };
  const saved = await admin.PUT(request("PUT", settings));
  assert.equal(saved.status, 200, JSON.stringify(await saved.clone().json()));
  let estimate = (await (await storefront.GET()).json()).estimate;
  assert.equal(estimate.deliveriesFrom, "2099-12-01");
  assert.equal(estimate.preorderMessage, "Test collection");
  assert.equal((await TestSettings.findOne().lean()).updatedBy, "delivery-test-admin");
  const snapshot = JSON.stringify(estimate);
  console.log("PASS: real admin save persists the pre-order date/message and the public checkout API uses them");
  const off = await admin.PUT(request("PUT", { ...settings, preorder: { ...settings.preorder, enabled: false }, temporaryOverride: { ...settings.temporaryOverride, enabled: false } }));
  assert.equal(off.status, 200);
  estimate = await currentDeliveryEstimate(new Date("2026-10-30T06:00:00Z"));
  assert.equal(estimate.preorder, undefined);
  assert.equal(estimate.earliestDate, "2026-11-10");
  assert.equal(JSON.parse(snapshot).deliveriesFrom, "2099-12-01");
  console.log("PASS: disabling pre-orders restores standard dates and leaves existing snapshots unchanged");
  const invalid = await admin.PUT(request("PUT", { ...settings, preorder: { enabled: true, deliveriesFrom: "2026-02-30", message: "" } }));
  assert.equal(invalid.status, 400);
  assert.equal((await TestSettings.findOne().lean()).preorder.enabled, false);
  assert.equal((await admin.PUT(request("PUT", settings, "https://untrusted.example"))).status, 403);
  globalThis.deliverySettingsTestAdmin = false;
  assert.equal((await admin.GET(request("GET"))).status, 401);
  assert.equal((await admin.PUT(request("PUT", settings))).status, 401);
  console.log("PASS: invalid dates, cross-origin writes and unauthenticated requests cannot change the schedule");
} finally {
  if (mongoose.connection.readyState === 1) {
    assert.match(collection, /^delivery_settings_test_[a-f0-9]{32}$/);
    try { await mongoose.connection.db.collection(collection).drop(); } catch (error) { if (error.code !== 26) throw error; }
  }
  await mongoose.disconnect();
  hooks.deregister();
  delete globalThis.deliverySettingsTestModel;
  delete globalThis.deliverySettingsTestAdmin;
}
