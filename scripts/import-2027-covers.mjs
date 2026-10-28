// Run with node --env-file=.env.local scripts/import-2027-covers.mjs <source-folder>
import mongoose from "mongoose";
import { createHash } from "node:crypto";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.argv[2];
if (!root) throw new Error("Provide the extracted 2027 folder.");
const names = ["Signature Collection", "Game Plan Edit"];
const uri = new URL((process.env.CLOUDINARY_URI || "").replace(/^CLOUDINARY_URL=/, ""));
const secret = decodeURIComponent(uri.password);
const sign = params => createHash("sha1").update(Object.keys(params).sort().map(k => `${k}=${params[k]}`).join("&") + secret).digest("hex");
await mongoose.connect(process.env.MONGODB_URI, { family: 4, serverSelectionTimeoutMS: 15000 });
try {
  const db = mongoose.connection.db;
  const covers = db.collection("coverdesigns");
  const collections = db.collection("covercollections");
  await collections.createIndex({ key: 1 }, { unique: true });
  const files = [];
  for (const collection of names) {
    for (const filename of (await readdir(path.join(root, collection))).filter(n => n.toLowerCase().endsWith(".png")).sort()) {
      files.push({ collection, filename, filepath: path.join(root, collection, filename) });
    }
  }
  if (files.length !== 23) throw new Error(`Expected 23 covers, found ${files.length}.`);
  const backupFolder = path.join(process.cwd(), ".next", "catalogue-backups");
  await mkdir(backupFolder, { recursive: true });
  await writeFile(path.join(backupFolder, `covers-${Date.now()}.json`), JSON.stringify(await covers.find().toArray(), null, 2));
  const ids = [];
  for (const [order, item] of files.entries()) {
    const name = item.filename.replace(/\.png$/i, "").normalize("NFC").replace(/^Rose.*$/, "Rose");
    const code = `2027-${item.collection === names[0] ? "SIG" : "GAME"}-${String(order + 1).padStart(2, "0")}`;
    let collection = await collections.findOne({ key: item.collection.toLowerCase() });
    if (!collection) {
      const result = await collections.insertOne({ name: item.collection, key: item.collection.toLowerCase(), createdAt: new Date(), updatedAt: new Date() });
      collection = { _id: result.insertedId };
    }
    const bytes = await readFile(item.filepath);
    const hash = createHash("sha256").update(bytes).digest("hex");
    const existing = await covers.findOne({ code });
    let image = existing?.importHash === hash ? existing.image : null;
    if (!image) {
      const params = { folder: "colourpress/images/cover-designs", public_id: `2027-${hash.slice(0, 24)}`, timestamp: String(Math.floor(Date.now() / 1000)) };
      const body = new FormData();
      for (const [key, value] of Object.entries(params)) body.set(key, value);
      body.set("api_key", decodeURIComponent(uri.username)); body.set("signature", sign(params));
      body.set("file", new Blob([bytes], { type: "image/png" }), item.filename);
      const response = await fetch(`https://api.cloudinary.com/v1_1/${uri.hostname}/image/upload`, { method: "POST", body, signal: AbortSignal.timeout(120000) });
      const uploaded = await response.json();
      if (!response.ok || !uploaded.secure_url) throw new Error(`Upload failed for ${name}: ${uploaded.error?.message || response.status}`);
      image = { url: uploaded.secure_url, publicId: uploaded.public_id };
    }
    const result = await covers.findOneAndUpdate({ code }, { $set: { name, collection: collection._id, image, thumbnail: image.url, importHash: hash, order: order + 1, updatedAt: new Date() }, $setOnInsert: { isActive: false, priceAdd: 0, allowsColour: false, colours: [], description: "", createdAt: new Date() } }, { upsert: true, returnDocument: "after" });
    ids.push(result._id);
    console.log(`Prepared ${order + 1}/23: ${item.collection} / ${name}`);
  }
  // Switch only after every upload and record succeeded. Retain all historic records/assets.
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await covers.updateMany({ _id: { $nin: ids } }, { $set: { isActive: false, updatedAt: new Date() } }, { session });
      await covers.updateMany({ _id: { $in: ids } }, { $set: { isActive: true, updatedAt: new Date() } }, { session });
    });
  } finally { await session.endSession(); }
  const active = await covers.find({ isActive: true }).toArray();
  if (active.length !== 23) throw new Error("Unexpected active cover count after import.");
  console.log(`Verified: ${active.length} active covers. Previous covers retained inactive.`);
} finally { await mongoose.disconnect(); }
