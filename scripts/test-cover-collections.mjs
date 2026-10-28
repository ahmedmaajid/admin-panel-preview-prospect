import mongoose from "mongoose";
import { createHmac } from "node:crypto";
import assert from "node:assert/strict";

await mongoose.connect(process.env.MONGODB_URI, { family: 4, serverSelectionTimeoutMS: 10000 });
const origin = process.env.TEST_ORIGIN || "http://localhost:3000";
let fixture;
let original;
let cover;
try {
  const db = mongoose.connection.db;
  const admin = await db.collection("admins").findOne({ active: true });
  assert.ok(admin);
  const payload = Buffer.from(JSON.stringify({ sub: String(admin._id), username: admin.username, version: admin.sessionVersion || 0, exp: Math.floor(Date.now() / 1000) + 300 })).toString("base64url");
  const token = `${payload}.${createHmac("sha256", process.env.ADMIN_SESSION_SECRET).update(payload).digest("base64url")}`;
  const headers = { Cookie: `admin_session=${token}`, Origin: origin, "Content-Type": "application/json" };
  async function request(endpoint, method = "GET", body) {
    const response = await fetch(origin + endpoint, { method, headers, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, data: await response.json() };
  }
  const endpoint = "/api/admin/cover-collections";
  assert.equal((await fetch(origin + endpoint, { headers: { Origin: origin } })).status, 401);
  const name = `QA collection ${Date.now()}`;
  let result = await request(endpoint, "POST", { name });
  assert.equal(result.status, 200, JSON.stringify(result.data));
  fixture = result.data.collections.find(c => c.name === name)._id;
  assert.equal((await request(endpoint, "POST", { name: name.toUpperCase() })).status, 409);
  result = await request(endpoint, "PATCH", { id: fixture, name: name + " renamed" });
  assert.equal(result.status, 200);
  assert.ok(result.data.collections.some(c => c._id === fixture && c.name.endsWith("renamed")));
  cover = await db.collection("coverdesigns").findOne({ isActive: true });
  assert.ok(cover);
  original = cover.collection || null;
  const coverEndpoint = `/api/admin/cover-designs/${cover._id}`;
  const catalogue = (await request("/api/admin/cover-designs")).data.coverDesigns;
  const first = catalogue.find(c => c.isActive !== false);
  const other = catalogue.find(c => c.isActive !== false && c._id !== first._id);
  const reordered = await request(`/api/admin/cover-designs/${first._id}`, "PATCH", { order: other.order });
  assert.equal(reordered.status, 200);
  assert.equal(reordered.data.coverDesigns.find(c => c._id === first._id).order, other.order);
  assert.equal(reordered.data.coverDesigns.find(c => c._id === other._id).order, first.order);
  assert.equal(new Set(reordered.data.coverDesigns.map(c => c.order)).size, catalogue.length);
  assert.equal(reordered.data.coverDesigns.find(c => c._id === first._id).collection, first.collection);
  assert.equal((await request(`/api/admin/cover-designs/${first._id}`, "PATCH", { order: first.order })).status, 200);
  assert.equal((await request(coverEndpoint, "PATCH", { order: 0 })).status, 400);
  assert.equal((await request(coverEndpoint, "PATCH", { collection: "invalid" })).status, 400);
  assert.equal((await request(coverEndpoint, "PATCH", { collection: fixture })).status, 200);
  assert.equal((await request(endpoint, "DELETE", { id: fixture })).status, 409);
  assert.equal((await request(coverEndpoint, "PATCH", { collection: null })).status, 200);
  assert.equal((await request(coverEndpoint, "PATCH", { collection: original ? String(original) : null })).status, 200);
  assert.equal((await request(endpoint, "DELETE", { id: fixture })).status, 200);
  fixture = null;
  console.log("PASS: authentication, collection creation/rename, duplicate rejection, optional assignment, invalid assignment rejection, assigned collection deletion protection, and atomic order swapping without losing collection assignment.");
} finally {
  if (cover) await mongoose.connection.db.collection("coverdesigns").updateOne({ _id: cover._id }, { $set: { collection: original } });
  if (fixture) await mongoose.connection.db.collection("covercollections").deleteOne({ _id: new mongoose.Types.ObjectId(fixture) });
  await mongoose.disconnect();
}
