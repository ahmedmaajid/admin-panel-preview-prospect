// Local integration check. Creates only a temporary font and removes its own fixtures.
const mongoose = require("mongoose");
const { createHmac, createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");

(async () => {
  let created;
  let asset;
  try {
    await mongoose.connect(process.env.MONGODB_URI, { family: 4, serverSelectionTimeoutMS: 10000 });
    const admin = await mongoose.connection.collection("admins").findOne({ active: true }, { projection: { _id: 1, username: 1, sessionVersion: 1 } });
    assert.ok(admin, "An active local admin is required.");
    assert.ok(process.env.ADMIN_SESSION_SECRET?.length >= 32);
    const payload = Buffer.from(JSON.stringify({ sub: String(admin._id), username: admin.username, version: admin.sessionVersion || 0, exp: Math.floor(Date.now() / 1000) + 120 })).toString("base64url");
    const token = `${payload}.${createHmac("sha256", process.env.ADMIN_SESSION_SECRET).update(payload).digest("base64url")}`;
    const origin = "http://localhost:3000";
    const headers = { Cookie: `admin_session=${token}`, Origin: origin };
    const denied = await fetch(`${origin}/api/admin/fonts`);
    assert.equal(denied.status, 401);
    const rejected = await fetch(`${origin}/api/admin/fonts`, { method: "PATCH", headers: { ...headers, Origin: "https://untrusted.example", "Content-Type": "application/json" }, body: "{}" });
    assert.equal(rejected.status, 403);
    const before = await (await fetch(`${origin}/api/fonts`)).json();
    assert.ok(before.fonts.some(font => font.id === "montreal"));
    const name = `QA font ${Date.now()}`;
    const form = new FormData();
    form.set("name", name); form.set("order", "10000");
    form.set("file", new Blob([readFileSync("src/app/fonts/InstrumentSerif-Regular.ttf")]), "test-serif.ttf");
    const uploaded = await fetch(`${origin}/api/admin/fonts`, { method: "POST", headers, body: form });
    const data = await uploaded.json();
    assert.equal(uploaded.status, 201, data.message);
    created = data.fonts.find(font => font.name === name);
    assert.ok(created?.id && created.fileUrl);
    asset = await mongoose.connection.collection("personalisationfonts").findOne({ fontId: created.id });
    const binary = await fetch(created.fileUrl);
    assert.equal(binary.status, 200, "Font must be deliverable through the CDN.");
    const bytes = new Uint8Array(await binary.arrayBuffer());
    assert.deepEqual(Array.from(bytes.slice(0, 4)), [0, 1, 0, 0]);
    console.log("PASS: upload, stored file delivery, admin authentication and origin protection");
    for (const isActive of [false, true]) {
      const response = await fetch(`${origin}/api/admin/fonts`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ id: created.id, order: 10000, isActive }) });
      assert.equal(response.status, 200);
      const publicList = await (await fetch(`${origin}/api/fonts`)).json();
      assert.equal(publicList.fonts.some(font => font.id === created.id), isActive);
    }
    console.log("PASS: activation/deactivation is reflected in the customer catalogue");
    const target = data.fonts.find(font => font.id !== created.id);
    try {
      const swapped = await fetch(`${origin}/api/admin/fonts`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ id: created.id, order: target.order, isActive: true }) });
      assert.equal(swapped.status, 200);
      const reordered = (await swapped.json()).fonts;
      assert.equal(reordered.find(font => font.id === created.id).order, target.order);
      assert.equal(reordered.find(font => font.id === target.id).order, created.order);
      assert.equal(new Set(reordered.map(font => font.order)).size, reordered.length);
    } finally {
      const restored = await fetch(`${origin}/api/admin/fonts`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ id: created.id, order: created.order, isActive: true }) });
      assert.equal(restored.status, 200);
    }
    console.log("PASS: moving to an occupied position atomically swaps both fonts");
    const removed = await fetch(`${origin}/api/admin/fonts`, { method: "DELETE", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ id: created.id }) });
    assert.equal(removed.status, 200);
    const removedData = await removed.json();
    assert.equal(removedData.fonts.some(font => font.id === created.id), false);
    const remaining = await mongoose.connection.collection("personalisationfonts").findOne({ fontId: created.id });
    assert.equal(remaining.archived, true);
    assert.equal(remaining.fileUrl, created.fileUrl);
    const publicAfterDelete = await (await fetch(`${origin}/api/fonts`)).json();
    assert.equal(publicAfterDelete.fonts.some(font => font.id === created.id), false);
    console.log("PASS: deletion removes new choices while retaining the production file record");
  } finally {
    if (created) {
      assert.equal(await mongoose.connection.collection("orders").countDocuments({ "items.personalisation.fontId": created.id }), 0);
      // Remove only the font created by this test, never an existing catalogue font.
      await mongoose.connection.collection("personalisationfonts").deleteOne({ fontId: created.id });
    }
    if (asset?.publicId) {
      const raw = (process.env.CLOUDINARY_URI || "").replace(/^CLOUDINARY_URL=/, "");
      const config = new URL(raw);
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = createHash("sha1").update(`public_id=${asset.publicId}&timestamp=${timestamp}${decodeURIComponent(config.password)}`).digest("hex");
      const response = await fetch(`https://api.cloudinary.com/v1_1/${config.hostname}/raw/destroy`, { method: "POST", body: new URLSearchParams({ public_id: asset.publicId, timestamp, signature, api_key: decodeURIComponent(config.username) }) });
      assert.ok(response.ok, "Temporary upload cleanup failed.");
    }
    await mongoose.disconnect();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
