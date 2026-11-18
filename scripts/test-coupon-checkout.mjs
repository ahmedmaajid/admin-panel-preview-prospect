// End-to-end coupon pricing and WhatsApp order test on a disposable localhost database.
// Never reads .env.local credentials, external payment services, or email providers.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import mongoose from "mongoose";

const dbName = `colourpress_coupon_test_${randomUUID().replaceAll("-", "")}`;
if (!/^colourpress_coupon_test_[a-f0-9]{32}$/.test(dbName)) throw new Error("Unsafe test database name.");
process.env.MONGODB_URI = `mongodb://127.0.0.1:27017/${dbName}`;
process.env.NODE_ENV = "test";
const root = process.cwd();
const collection = `coupon_test_orders_${randomUUID().replaceAll("-", "")}`;
let sequence = 0;
const mocks = {
  "@/lib/mongodb": "export default async function connectDB() {}",
  "@/models/Order": "export default globalThis.couponTestOrderModel",
  "@/lib/order-reference": "export const nextOrderReference = () => `TEST-COUPON-${++globalThis.couponTestSequence}`",
  "@/lib/email/after-response": "export function scheduleOrderEmails() {}",
  "@/lib/email/events": "export function emailEvent({ orderId, customer }, kind) { return { key: `${orderId}:${kind}`, kind, recipient: customer.email, state: 'pending', createdAt: new Date() }; }",
  "@/lib/delivery-estimate": "export async function currentDeliveryEstimate() { return { source: 'normal', calculatedAt: new Date() }; }",
};
mocks["@/lib/checkout-security"] = `export const requireBrowserOrigin = () => {}; export const boundedText = request => request.text(); export const requireOwner = () => 'isolated-test-owner'; export const readCheckoutJson = request => request.json(); export const limitCheckout = async () => {}; export const requestNetwork = () => 'isolated-test-network';`;
mocks["@/lib/admin-request"] = `export async function requireActiveAdmin() { return globalThis.couponTestAdmin || null; } export const isSameOrigin = () => true;`;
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
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 3000, autoCreate: false, autoIndex: false });
  const { default: Order } = await import("../src/models/Order.js");
  const TestOrder = mongoose.model(collection, Order.schema.clone(), collection);
  globalThis.couponTestOrderModel = TestOrder;
  globalThis.couponTestSequence = sequence;
  await TestOrder.createIndexes();
  const { default: Category } = await import("../src/models/Category.js");
  const { default: Product } = await import("../src/models/Product.js");
  const { default: AddOn } = await import("../src/models/AddOn.js");
  const { default: Coupon } = await import("../src/models/Coupon.js");
  await Coupon.collection.createIndex({ code: 1 }, { unique: true, name: "coupon_code_unique" });
  await Coupon.collection.createIndex({ normalizedCode: 1 }, { unique: true, partialFilterExpression: { normalizedCode: { $type: "string" } }, name: "coupon_normalized_code_unique" });
  const category = await Category.create({ name: "Coupon test", slug: "coupon-test", isActive: true });
  const product = await Product.create({
    name: "Coupon Test Planner", slug: "coupon-test-planner", type: "planner", category: category._id,
    basePrice: 5000, layouts: [{ label: "Weekly", value: "weekly", hardcoverPrice: 5000, softcoverPrice: 4500 }],
    coverTypes: ["hardcover"], bindings: ["hardbound"], spiralColours: [], innerPages: [], isActive: true,
  });
  const reviewProduct = await Product.create({
    name: "Coupon Review Planner", slug: "coupon-review-planner", type: "planner", category: category._id,
    basePrice: 5000, layouts: [{ label: "Weekly", value: "weekly", hardcoverPrice: 5000, softcoverPrice: 4500 }],
    coverTypes: ["hardcover"], bindings: ["hardbound"], spiralColours: [], innerPages: [], isActive: true,
    tags: ["pricing-review", "client-2027"],
  });
  const spiralProduct = await Product.create({
    name: "Coupon Spiral Planner", slug: "coupon-spiral-planner", type: "planner", category: category._id,
    basePrice: 5000, layouts: [{ label: "Weekly", value: "weekly", hardcoverPrice: 5000, softcoverPrice: 4500 }],
    coverTypes: ["hardcover"], bindings: ["spiral", "hardbound"], spiralColours: ["black", "white"], innerPages: [], isActive: true,
  });
  await AddOn.create({ name: "Gift wrap", slug: "gift-wrap", price: 500, showAtCheckout: true, isActive: true });
  const savedCoupon = await Coupon.create({ code: "WELCOME300", normalizedCode: "WELCOME300", assignedEmail: "coupon@example.invalid", normalizedEmail: "coupon@example.invalid", customerName: "Isolated Test", customerPhone: "+94771234567", discountType: "fixed", discountValue: 300, minimumOrderAmount: 4000, isActive: true, status: "active" });
  const payload = {
    currency: "LKR", paymentMethod: "whatsapp", couponCode: "welcome300", acceptedTotalMinor: 570000,
    customer: { firstName: "Isolated", lastName: "Test", email: "coupon@example.invalid", phone: "+94771234567", company: "" },
    fulfilment: { method: "delivery", areaId: "delivery", address: { line1: "Test address", city: "Colombo", district: "Colombo", postalCode: "00100", country: "LK" } },
    billingAddress: null, gift: { isGift: false, message: "" }, note: "Isolated coupon checkout", orderAddOnSlugs: ["gift-wrap"],
    items: [{ productSlug: product.slug, quantity: 1, selection: { layout: "weekly", coverType: "hardcover", cover: "", colour: "", binding: "hardbound", spiralColour: "", pages: "", optionsConfirmed: true }, personalisation: { name: "", initials: "", font: "", fontId: "", placement: "", foil: "" }, addOnSlugs: [], designFileName: "", designFileUrl: "", note: "" }],
  };
  const { priceCheckout } = await import("../src/lib/checkout-pricing.js");
  const quote = await priceCheckout(payload, "isolated-test-owner");
  assert.equal(quote.subtotalMinor, 500000);
  assert.equal(quote.discountMinor, 30000);
  assert.equal(quote.feeMinor, 50000);
  assert.equal(quote.totalMinor, 570000);
  const { NextRequest } = await import("next/server");
  const validate = await import("../src/app/api/coupons/validate/route.js");
  const validationResponse = await validate.POST(new NextRequest("http://localhost:3000/api/coupons/validate", { method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json" }, body: JSON.stringify(payload) }));
  assert.equal(validationResponse.status, 200);
  assert.equal(validationResponse.headers.get("cache-control"), "no-store");
  assert.equal((await validationResponse.json()).totalMinor, 570000);
  const reviewPayload = { ...payload, paymentMethod: "payhere", items: payload.items.map(item => ({ ...item, productSlug: reviewProduct.slug })) };
  const reviewResponse = await validate.POST(new NextRequest("http://localhost:3000/api/coupons/validate", { method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json" }, body: JSON.stringify(reviewPayload) }));
  assert.equal(reviewResponse.status, 200, JSON.stringify(await reviewResponse.json()));
  const adminCoupons = await import("../src/app/api/admin/coupons/route.js");
  const unauthenticated = await adminCoupons.POST(new NextRequest("http://localhost:3000/api/admin/coupons", { method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json" }, body: JSON.stringify({ code: "FORGED", discountType: "fixed", discountValue: 1, isActive: true }) }));
  assert.equal(unauthenticated.status, 401);
  await TestOrder.create({ orderId: "CP-COUPON-CUSTOMER-SEED", customer: { name: "Isolated Test", email: "coupon@example.invalid", phone: "+94771234567" }, items: [{ name: "Test order", quantity: 1, unitPrice: 100, lineTotal: 100 }], subtotal: 100, fulfilment: { type: "pickup", fee: 0 }, total: 100 });
  globalThis.couponTestAdmin = { admin: { _id: "isolated-admin" } };
  const adminCreate = await adminCoupons.POST(new NextRequest("http://localhost:3000/api/admin/coupons", { method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json" }, body: JSON.stringify({ assignedEmail: "coupon@example.invalid", code: "admin50", discountType: "fixed", discountValue: 50, minimumOrderAmount: null, expiresAt: null }) }));
  assert.equal(adminCreate.status, 201);
  const createdCoupon = (await adminCreate.json()).coupon;
  const adminDetail = await import("../src/app/api/admin/coupons/[id]/route.js");
  const adminCancel = await adminDetail.PATCH(new NextRequest(`http://localhost:3000/api/admin/coupons/${createdCoupon._id}`, { method: "PATCH", headers: { origin: "http://localhost:3000", "content-type": "application/json" }, body: JSON.stringify({ action: "cancel" }) }), { params: Promise.resolve({ id: createdCoupon._id }) });
  assert.equal(adminCancel.status, 200);
  assert.equal((await adminCancel.json()).coupon.status, "cancelled");
  const customersApi = await import("../src/app/api/admin/coupons/customers/route.js");
  const beforeOrders = await customersApi.GET(new NextRequest("http://localhost:3000/api/admin/coupons/customers", { headers: { origin: "http://localhost:3000" } }));
  assert.equal(beforeOrders.status, 200);
  assert.equal((await beforeOrders.json()).customers[0].couponCount, 2);
  const bindingPricingRoute = await import("../src/app/api/admin/settings/binding-pricing/route.js");
  const bindingPricingSave = await bindingPricingRoute.PUT(new NextRequest("http://localhost:3000/api/admin/settings/binding-pricing", { method: "PUT", headers: { origin: "http://localhost:3000", "content-type": "application/json" }, body: JSON.stringify({ bindings: [{ value: "spiral", label: "Spiral bound", surcharge: 450, active: true }, { value: "hardbound", label: "Hardbound", surcharge: 250, active: true }, { value: "perfectbound", label: "Perfect bound", surcharge: 0, active: true }, { value: "linen-bound", label: "Linen bound", surcharge: 800, active: true }], spiralColours: [{ value: "black", label: "Black", hex: "#202020", active: true }, { value: "white", label: "White", hex: "#F5F3EE", active: true }, { value: "rose-gold", label: "Rose gold", hex: "#B76E79", active: true }] }) }));
  assert.equal(bindingPricingSave.status, 200);
  assert.equal((await bindingPricingRoute.GET(new NextRequest("http://localhost:3000/api/admin/settings/binding-pricing"))).status, 200);
  payload.acceptedTotalMinor = 595000;
  const hardboundQuote = await priceCheckout(payload, "isolated-test-owner");
  assert.equal(hardboundQuote.items[0].unitMinor, 525000);
  assert.deepEqual(hardboundQuote.items[0].addOns, [{ name: "Hardbound surcharge", price: 250 }]);
  await Product.updateOne({ _id: spiralProduct._id }, { $addToSet: { bindings: "linen-bound", spiralColours: "rose-gold" } });
  const spiralPayload = { ...payload, items: payload.items.map(item => ({ ...item, productSlug: spiralProduct.slug, selection: { ...item.selection, binding: "spiral", spiralColour: "rose-gold" } })) };
  const spiralQuote = await priceCheckout(spiralPayload, "isolated-test-owner");
  assert.equal(spiralQuote.items[0].unitMinor, 545000);
  assert.equal(spiralQuote.items[0].spiralColourLabel, "Rose gold");
  assert.deepEqual(spiralQuote.items[0].addOns, [{ name: "Spiral binding surcharge", price: 450 }]);
  const newBindingPayload = { ...payload, items: payload.items.map(item => ({ ...item, productSlug: spiralProduct.slug, selection: { ...item.selection, binding: "linen-bound", spiralColour: "" } })) };
  const newBindingQuote = await priceCheckout(newBindingPayload, "isolated-test-owner");
  assert.equal(newBindingQuote.items[0].unitMinor, 580000);
  assert.equal(newBindingQuote.items[0].bindingLabel, "Linen bound");
  const create = await import("../src/app/api/orders/create/route.js");
  const response = await create.POST(new NextRequest("http://localhost:3000/api/orders/create", { method: "POST", headers: { origin: "http://localhost:3000", "content-type": "application/json", "idempotency-key": randomUUID() }, body: JSON.stringify(payload) }));
  const result = await response.json();
  assert.equal(response.status, 200, JSON.stringify(result));
  const order = await TestOrder.findOne({ orderId: result.orderId }).lean();
  assert.equal(order.totalMinor, 595000);
  assert.equal(order.discountMinor, 30000);
  assert.equal(order.coupon.code, "WELCOME300");
  assert.equal(order.coupon.assignedEmail, undefined);
  assert.equal(order.coupon.discountAmountMinor, 30000);
  assert.equal((await Coupon.findById(savedCoupon._id)).status, "redeemed");
  assert.equal(String((await Coupon.findById(savedCoupon._id)).redeemedOrderId), String(order._id));
  assert.equal((await Coupon.findById(createdCoupon._id)).status, "cancelled", "another coupon issued to the same email keeps its own lifecycle");
  const afterOrders = await customersApi.GET(new NextRequest("http://localhost:3000/api/admin/coupons/customers", { headers: { origin: "http://localhost:3000" } }));
  const customer = (await afterOrders.json()).customers.find(row => row.normalizedEmail === "coupon@example.invalid");
  assert.equal(customer.totalOrders, 2, "multiple orders for the same email aggregate into one customer");
  assert.equal(customer.couponCount, 2);
  assert.equal(customer.redeemedCouponCount, 1);
  const couponDetailsApi = await import("../src/app/api/admin/coupons/[id]/route.js");
  const couponDetailsResponse = await couponDetailsApi.GET(new NextRequest(`http://localhost:3000/api/admin/coupons/${savedCoupon._id}`, { headers: { origin: "http://localhost:3000" } }), { params: Promise.resolve({ id: String(savedCoupon._id) }) });
  const couponDetails = await couponDetailsResponse.json();
  assert.equal(couponDetailsResponse.status, 200);
  assert.equal(couponDetails.order.orderId, order.orderId, "admin coupon details link back to the redeemed order");
  const customerDetailResponse = await customersApi.GET(new NextRequest("http://localhost:3000/api/admin/coupons/customers?email=coupon%40example.invalid", { headers: { origin: "http://localhost:3000" } }));
  assert.equal((await customerDetailResponse.json()).coupons.length, 2);
  const abandonedCoupon = await Coupon.create({ code: "ABANDON10", normalizedCode: "ABANDON10", assignedEmail: "coupon@example.invalid", normalizedEmail: "coupon@example.invalid", discountType: "fixed", discountValue: 10, isActive: true, status: "reserved", reservedOrderId: "CP-ABANDONED", reservationExpiresAt: new Date(Date.now() - 60_000) });
  await TestOrder.create({ orderId: "CP-ABANDONED", customer: { name: "Isolated Test", email: "coupon@example.invalid", phone: "+94771234567" }, items: [{ name: "Abandoned", quantity: 1, unitPrice: 100, lineTotal: 100 }], subtotal: 100, fulfilment: { type: "pickup", fee: 0 }, total: 100, paymentStatus: "unpaid", paymentExpiresAt: new Date(Date.now() - 60_000) });
  const expiredPendingCoupon = await Coupon.create({ code: "PENDING10", normalizedCode: "PENDING10", assignedEmail: "coupon@example.invalid", normalizedEmail: "coupon@example.invalid", discountType: "fixed", discountValue: 10, isActive: true, status: "reserved", reservedOrderId: "CP-PENDING", reservationExpiresAt: new Date(Date.now() - 60_000) });
  await TestOrder.create({ orderId: "CP-PENDING", customer: { name: "Isolated Test", email: "coupon@example.invalid", phone: "+94771234567" }, items: [{ name: "Pending", quantity: 1, unitPrice: 100, lineTotal: 100 }], subtotal: 100, fulfilment: { type: "pickup", fee: 0 }, total: 100, paymentStatus: "pending", paymentStartedAt: new Date(Date.now() - 60_000), paymentExpiresAt: new Date(Date.now() - 60_000) });
  const adminCouponList = await adminCoupons.GET(new NextRequest("http://localhost:3000/api/admin/coupons", { headers: { origin: "http://localhost:3000" } }));
  assert.equal(adminCouponList.status, 200);
  assert.equal((await Coupon.findById(abandonedCoupon._id)).status, "active", "abandoned unpaid orders release expired reservations");
  assert.equal((await Coupon.findById(expiredPendingCoupon._id)).status, "reserved", "an unresolved PayHere attempt keeps its reservation despite the lease time");
  assert.match(result.whatsappUrl, /Promo%20code/);
  const { gatewayItems } = await import("../src/lib/payment-attempts.js");
  const paymentFields = gatewayItems(order);
  assert.match(paymentFields.items, /Promo WELCOME300/);
  let gatewayTotal = 0;
  for (let index = 1; paymentFields[`amount_${index}`] !== undefined; index++) gatewayTotal += Math.round(Number(paymentFields[`amount_${index}`]) * 100) * Number(paymentFields[`quantity_${index}`]);
  assert.equal(gatewayTotal, order.totalMinor);
  await assert.rejects(Coupon.create({ code: "WELCOME300", normalizedCode: "WELCOME300", assignedEmail: "coupon@example.invalid", normalizedEmail: "coupon@example.invalid", discountType: "fixed", discountValue: 100, isActive: true, status: "active" }), error => error.code === 11000);
  await assert.rejects(priceCheckout(payload, "isolated-test-owner"), /already been redeemed/);
  await Coupon.collection.insertOne({ code: "LEGACY10", discountType: "fixed", discountValue: 100, isActive: true, createdAt: new Date(), updatedAt: new Date() });
  await assert.rejects(priceCheckout({ ...payload, couponCode: "LEGACY10" }, "isolated-test-owner"), /invalid or unavailable/);
  const raceCoupon = await Coupon.create({ code: "RACE10", normalizedCode: "RACE10", assignedEmail: "coupon@example.invalid", normalizedEmail: "coupon@example.invalid", discountType: "percentage", discountValue: 10, isActive: true, status: "active" });
  const { reserveCoupon } = await import("../src/lib/coupon-lifecycle.js");
  const reservationResults = await Promise.allSettled(["order-race-a", "order-race-b"].map(orderId => reserveCoupon(Coupon, { couponId: String(raceCoupon._id), code: "RACE10" }, { orderId, email: "coupon@example.invalid", expiresAt: new Date(Date.now() + 30 * 60 * 1000), OrderModel: TestOrder })));
  assert.equal(reservationResults.filter(row => row.status === "fulfilled").length, 1, "only one concurrent order reserves the coupon");
  console.log("PASS: isolated server pricing binds coupons to email, applies the admin-managed Spiral surcharge, preserves delivery and snapshots the WhatsApp amount.");
  console.log("PASS: order placement atomically reserves and redeems a coupon once; customer history aggregates, legacy shared codes stay disabled and only one concurrent reservation succeeds.");
} finally {
  if (mongoose.connection.readyState === 1) {
    const activeName = mongoose.connection.db.databaseName;
    if (!/^colourpress_coupon_test_[a-f0-9]{32}$/.test(activeName)) throw new Error("Refusing to drop a database outside the isolated coupon test namespace.");
    await mongoose.connection.db.dropDatabase();
  }
  await mongoose.disconnect();
  hooks.deregister();
  delete globalThis.couponTestOrderModel;
  delete globalThis.couponTestSequence;
  delete globalThis.couponTestAdmin;
}
