// Runs the real route handlers against a unique temporary order collection.
// Catalogue data is read only. No gateway calls or email sends are made.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks, createRequire } from "node:module";
import { existsSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";
import mongoose from "mongoose";

createRequire(import.meta.url)("@next/env").loadEnvConfig(process.cwd());
const root = process.cwd();
const collection = `whatsapp_checkout_test_${randomUUID().replaceAll("-", "")}`;
let sequence = 0;
const owner = "a".repeat(64);
const mocks = {
  "@/lib/mongodb": "export default async function connectDB() {}",
  "@/models/Order": "export default globalThis.whatsappCheckoutTestModel",
  "@/lib/order-reference": "export const nextOrderReference = () => globalThis.whatsappCheckoutTestReference()",
  "@/lib/email/after-response": "export function scheduleOrderEmails() {}",
  "@/lib/admin-request": "export async function requireActiveAdmin() { return { admin: { _id: 'integration-admin' } }; } export const isSameOrigin = () => true",
};
const securityUrl = pathToFileURL(path.join(root, "src/lib/checkout-security.js")).href;
mocks["@/lib/checkout-security"] = `export { requireBrowserOrigin, requireOwner, readCheckoutJson, requestNetwork } from ${JSON.stringify(securityUrl)}; export async function limitCheckout() {}`;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    if (specifier === "next/server") return next(pathToFileURL(path.join(root, "node_modules/next/server.js")).href, context);
    if (specifier.startsWith("@/")) return next(pathToFileURL(path.join(root, "src", `${specifier.slice(2)}.js`)).href, context);
    if (specifier.startsWith(".") && context.parentURL?.startsWith(pathToFileURL(path.join(root, "src") + path.sep).href) && !path.extname(specifier)) {
      const url = new URL(`${specifier}.js`, context.parentURL);
      if (existsSync(fileURLToPath(url))) return next(url.href, context);
    }
    return next(specifier, context);
  },
});
try {
  const { default: Order } = await import("../src/models/Order.js");
  const TestOrder = mongoose.model(collection, Order.schema.clone(), collection);
  globalThis.whatsappCheckoutTestModel = TestOrder;
  globalThis.whatsappCheckoutTestReference = () => `TEST-WA-${++sequence}`;
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000, autoCreate: false, autoIndex: false });
  await TestOrder.createIndexes();
  const { default: Product } = await import("../src/models/Product.js");
  const { SOLID_COVER_ID, SOLID_COVERS } = await import("../src/config/solid-covers.js");
  const product = await Product.findOne({ isActive: true, tags: "client-2027", slug: "2027-weekly-planner" }).lean();
  assert.ok(product, "Weekly planner fixture must exist in the read-only catalogue");
  const layout = product.layouts[0];
  const coverType = product.coverTypes[0];
  const binding = product.bindings[0];
  const payload = {
    currency: "LKR", paymentMethod: "whatsapp", customer: { firstName: "Automated", lastName: "Test", email: "test@example.invalid", phone: "+94771234567", company: "" },
    fulfilment: { method: "delivery", areaId: "delivery", address: { line1: "Test only - not a real order", city: "Colombo", district: "Colombo", postalCode: "00100", country: "LK" } },
    billingAddress: null, gift: { isGift: false, message: "" }, note: "Integration fixture", orderAddOnSlugs: [],
    items: [{ productSlug: product.slug, quantity: 1, selection: { layout: layout?.value || "", coverType, binding, spiralColour: binding === "spiral" ? product.spiralColours[0] : "", cover: SOLID_COVER_ID, colour: SOLID_COVERS[0].name, pages: product.innerPages[0]?.value || "", paper: product.paperOptions[0] || "", finish: product.finishOptions[0] || "", optionsConfirmed: true }, personalisation: { name: "", initials: "", font: "", fontId: "", placement: "", foil: "" }, addOnSlugs: [], designFileName: "", designFileUrl: "", note: "" }],
  };
  const { NextRequest } = await import("next/server");
  const { priceCheckout } = await import("../src/lib/checkout-pricing.js");
  await assert.rejects(priceCheckout({ ...payload, items: [{ ...payload.items[0], selection: { ...payload.items[0].selection, optionsConfirmed: false } }] }, owner), /confirm its cover, binding and finish/);
  payload.acceptedTotalMinor = (await priceCheckout(payload, owner)).totalMinor;
  const request = (url, method, body, key = randomUUID()) => new NextRequest(`http://localhost:3000${url}`, { method, headers: { origin: "http://localhost:3000", "content-type": "application/json", cookie: `cp_checkout=${owner}`, "idempotency-key": key }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const create = await import("../src/app/api/orders/create/route.js");
  const key = randomUUID();
  const changedPrice = await create.POST(request("/api/orders/create", "POST", { ...payload, acceptedTotalMinor: 1 }));
  assert.equal(changedPrice.status, 409);
  assert.equal((await changedPrice.json()).code, "PRICE_CHANGED");
  assert.equal(await TestOrder.countDocuments(), 0);
  const response = await create.POST(request("/api/orders/create", "POST", payload, key));
  const data = await response.json();
  assert.equal(response.status, 200, JSON.stringify(data));
  assert.equal(data.channel, "whatsapp");
  assert.match(data.trackingId, /^CPTRK-[A-F0-9]{32}$/);
  const retry = await create.POST(request("/api/orders/create", "POST", payload, key));
  assert.equal((await retry.json()).orderId, data.orderId);
  assert.equal(await TestOrder.countDocuments(), 1);
  let saved = await TestOrder.findOne({ orderId: data.orderId }).select("+checkoutInput").lean();
  assert.equal(saved.status, "confirmed"); assert.equal(saved.paymentStatus, "unpaid");
  assert.deepEqual(saved.checkoutInput, payload);
  assert.equal(saved.emailEvents.length, 2);
  console.log("PASS: real checkout handler prices and saves the customer snapshot, queues confirmations and deduplicates retries");
  const track = await import("../src/app/api/track-order/route.js");
  const trackingResponse = await track.GET(request(`/api/track-order?id=${data.trackingId}`, "GET"));
  assert.equal(trackingResponse.status, 200);
  assert.equal((await trackingResponse.json()).order.paymentStatus, "unpaid");
  console.log("PASS: customer tracking works before payment");
  const admin = await import("../src/app/api/admin/orders/route.js");
  const paymentBody = { action: "mark-paid", orderId: saved.orderId, updatedAt: saved.updatedAt.toISOString(), confirmation: "paid", note: "Integration test transfer" };
  const changes = await Promise.all([1, 2].map(() => admin.PATCH(request("/api/admin/orders", "PATCH", paymentBody))));
  assert.deepEqual(changes.map(r => r.status).sort(), [200, 409]);
  saved = await TestOrder.findById(saved._id).select("+checkoutInput").lean();
  assert.equal(saved.paymentStatus, "paid"); assert.equal(saved.captureVerified, false);
  assert.equal(saved.manualPaymentEvents.length, 1); assert.deepEqual(saved.checkoutInput, payload);
  console.log("PASS: concurrent manual payment confirmations apply once and preserve the original customer submission");
  const processing = await admin.PATCH(request("/api/admin/orders", "PATCH", { orderId: saved.orderId, updatedAt: saved.updatedAt.toISOString(), status: "processing", confirmation: "processing" }));
  assert.equal(processing.status, 200, JSON.stringify(await processing.clone().json()));
  const gateway = await TestOrder.create({ ...saved, _id: new mongoose.Types.ObjectId(), orderId: `CP${randomUUID().replaceAll("-", "").toUpperCase()}`, orderReference: "TEST-PAYHERE", trackingId: undefined, activeCheckoutKey: undefined, idempotencyHash: undefined, channel: "payhere", paymentStatus: "unpaid" });
  const forbidden = await admin.PATCH(request("/api/admin/orders", "PATCH", { ...paymentBody, orderId: gateway.orderId, updatedAt: gateway.updatedAt.toISOString() }));
  assert.equal(forbidden.status, 409);
  console.log("PASS: paid WhatsApp orders can enter production and PayHere payments cannot be marked paid manually");
} finally {
  if (mongoose.connection.readyState === 1) {
    assert.match(collection, /^whatsapp_checkout_test_[a-f0-9]{32}$/);
    try { await mongoose.connection.db.collection(collection).drop(); } catch (error) { if (error.code !== 26) throw error; }
  }
  await mongoose.disconnect();
  hooks.deregister();
  delete globalThis.whatsappCheckoutTestModel;
  delete globalThis.whatsappCheckoutTestReference;
}
