import mongoose from "mongoose";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { invalidateStorefrontProducts } from "../src/lib/redis-cache.js";

const folder = process.argv[2];
if (!folder) throw Error("Provide the extracted Inner page descriptions folder.");
const cloud = new URL((process.env.CLOUDINARY_URI || "").replace(/^CLOUDINARY_URL=/, ""));
const rows = [["daily", "1.png"], ["weekly", "2.png"], ["notebook-planner", "3.png"], ["dated-full", "4.png"], ["dated-half", "5.png"]];
const guides = [];
for (const [layout, file] of rows) {
  const bytes = await readFile(path.join(folder, file));
  const params = { folder: "colourpress/images/inner-layouts", public_id: `guide-${createHash("sha256").update(bytes).digest("hex").slice(0, 24)}`, timestamp: String(Math.floor(Date.now() / 1000)) };
  const signature = createHash("sha1").update(Object.keys(params).sort().map(k => `${k}=${params[k]}`).join("&") + decodeURIComponent(cloud.password)).digest("hex");
  const body = new FormData();
  for (const [k, v] of Object.entries(params)) body.set(k, v);
  body.set("signature", signature); body.set("api_key", decodeURIComponent(cloud.username)); body.set("file", new Blob([bytes], { type: "image/png" }), file);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud.hostname}/image/upload`, { method: "POST", body });
  const data = await response.json();
  if (!response.ok || !data.secure_url) throw Error(`Guide upload failed: ${layout}`);
  guides.push({ layout, url: data.secure_url });
}
await mongoose.connect(process.env.MONGODB_URI, { family: 4 });
try {
  const products = mongoose.connection.db.collection("products");
  for (const guide of guides) {
    const product = await products.findOne({ tags: "client-2027", "layouts.0.value": guide.layout });
    if (!product) throw Error(`Missing layout: ${guide.layout}`);
    const original = product.images[0];
    const patch = { images: [original, { url: guide.url, alt: `${product.name} inner page features` }] };
    if (guide.layout === "daily") {
      patch.description = "Give every day its own space. This flexible, undated daily layout has room for schedules, priorities, to-do lists, habit tracking and notes. Choose your cover and binding, then make it personal with your name.";
      patch.shortDescription = "Flexible, undated daily planning with schedules, priorities, to-do lists, habit trackers and notes.";
    }
    if (guide.layout === "notebook-planner") {
      patch.included = ["200 pages in your choice of ruled, dotted, mixed or blank layout", "2027 & 2028 Yearly Calendars", "Sri Lankan Public Holidays for 2027"];
      patch.innerPages = (product.innerPages || []).map(p => ({ ...p, image: guide.url }));
    }
    await products.updateOne({ _id: product._id }, { $set: patch });
    console.log(`Guide saved: ${guide.layout}`);
  }
} finally { await mongoose.disconnect(); }
await invalidateStorefrontProducts();
