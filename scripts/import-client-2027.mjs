// Run after extracting both client mockup ZIPs into .catalogue-backups/catalogue-assets/{signature,game}.
// Keeps product IDs/slugs for existing orders and hides unrelated placeholder records.
import mongoose from "mongoose";
import { createHash } from "node:crypto";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const source = path.resolve(".catalogue-backups/catalogue-assets");
const cloud = new URL((process.env.CLOUDINARY_URI || "").replace(/^CLOUDINARY_URL=/, ""));
const secret = decodeURIComponent(cloud.password);
const sign = params => createHash("sha1").update(Object.keys(params).sort().map(k => `${k}=${params[k]}`).join("&") + secret).digest("hex");
async function upload(filepath, folder) {
  const bytes = await readFile(filepath);
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 24);
  const params = { folder: `colourpress/images/${folder}`, public_id: `2027-${hash}`, timestamp: String(Math.floor(Date.now() / 1000)) };
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.set(k, v);
  form.set("api_key", decodeURIComponent(cloud.username)); form.set("signature", sign(params));
  form.set("file", new Blob([bytes]), path.basename(filepath));
  let error;
  for (let n = 0; n < 3; n++) {
    try {
      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud.hostname}/image/upload`, { method: "POST", body: form, signal: AbortSignal.timeout(120000) });
      const data = await response.json();
      if (!response.ok || !data.secure_url) throw Error(data.error?.message || `Upload ${response.status}`);
      return { url: data.secure_url, publicId: data.public_id };
    } catch (e) { error = e; }
  }
  throw error;
}
const shared = ["2027 & 2028 Yearly Calendars", "Sri Lankan Public Holidays for 2027", "2 Page Vision Board Spread", "Goal Planner - 6 Goals", "Important Dates Tracker", "Financial Year-at-a-Glance", "Personal Growth Plan", "12 Monthly Planner Layouts"];
const weekly = ["Undated Vertical Weekly Spreads for flexible planning (2 page spread per week)", ...shared, "Dedicated To-Do List Pages"];
const diary = ["2027 & 2028 Yearly Calendars", "Sri Lankan Public Holidays for 2027"];
const rows = [
  { layout: "daily", name: "Daily Planner", file: "daily.jpeg", binding: "hardbound", description: null, included: ["365 Daily Planning Pages with schedules, priorities, to-do lists, habit trackers and notes", ...shared] },
  { layout: "weekly", name: "Weekly Planner", file: "weekly.jpeg", binding: "hardbound", description: null, included: weekly },
  { layout: "notebook-planner", name: "Notebook Planner", file: "notebook-planner.jpeg", binding: "perfectbound", description: "Your ideas. Your goals. Your space to grow. Bring your thoughts to life, organise your plans, and turn inspiration into action with a versatile notebook thoughtfully designed to support the way you think, plan, and create.", included: ["200 pages in your choice of ruled, dotted, mixed or blank layout", ...diary] },
  { layout: "dated-full", name: "Dated Diary — Full Page per Day", file: "dated-full.png", binding: "perfectbound", description: "A page for every day, a place for every thought. Capture your ideas, organise your days, and keep track of the moments that matter with a timeless diary designed for everyday use.", included: ["365 Ruled Pages with Date and Day Headers - 1 page per day", ...diary] },
  // The half-page image confirms two days per page. Unconfirmed weekly-planner
  // bullets supplied for this diary are kept in the review note, not advertised.
  { layout: "dated-half", name: "Dated Diary — Half Page per Day", file: "dated-half.png", binding: "perfectbound", description: "A little space every day for what matters. Capture your thoughts, organise your day, and record life’s moments in a timeless diary designed to keep you writing, reflecting, and moving forward.", included: ["Dated ruled pages with date and day headers — two days per page", ...diary] },
];
await mongoose.connect(process.env.MONGODB_URI, { family: 4, serverSelectionTimeoutMS: 20000 });
try {
  const db = mongoose.connection.db;
  const products = db.collection("products"), covers = db.collection("coverdesigns");
  const allProducts = await products.find().toArray();
  const selected = rows.map(row => {
    const matches = allProducts.filter(p => p.layouts?.[0]?.value === row.layout && !p.tags?.includes("archived-placeholder"));
    const product = matches.find(p => p.tags?.includes("client-2027")) || matches.find(p => p.type === "planner");
    if (!product) throw Error(`Missing base product for ${row.layout}`);
    return { ...row, product };
  });
  await mkdir(".catalogue-backups", { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  await writeFile(`.catalogue-backups/catalogue-${stamp}.json`, JSON.stringify({ products: allProducts, covers: await covers.find().toArray(), collections: await db.collection("covercollections").find().toArray() }, null, 2));
  console.log("Catalogue export saved before changes.");
  const coverUpdates = [];
  const signatureFiles = (await readdir(path.join(source, "signature"))).filter(f => f.endsWith(".png") && !/^\d+\.png$/.test(f));
  const normal = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace("solistice", "solstice");
  const signature = await covers.find({ code: /^2027-SIG-/ }).toArray();
  for (const cover of signature) {
    const filename = signatureFiles.find(f => normal(f.slice(0, -4)) === normal(cover.name));
    if (!filename) throw Error(`Missing named mockup: ${cover.name}`);
    const mockup = await upload(path.join(source, "signature", filename), "cover-mockups");
    coverUpdates.push({ id: cover._id, mockup, name: filename.slice(0, -4).normalize("NFC") });
    console.log(`Prepared Signature: ${filename}`);
  }
  for (const [code, file] of [["2027-GAME-19", "18.png"], ["2027-GAME-20", "12.png"], ["2027-GAME-21", "15.png"], ["2027-GAME-22", "7.png"], ["2027-GAME-23", "9.png"]]) {
    const cover = await covers.findOne({ code });
    if (!cover) throw Error(`Missing ${code}`);
    const mockup = await upload(path.join(source, "game", file), "cover-mockups");
    coverUpdates.push({ id: cover._id, mockup, name: cover.name });
    console.log(`Prepared Game Plan: ${cover.name}`);
  }
  if (coverUpdates.length !== 23) throw Error("Expected exactly 23 cover mockups.");
  for (const row of selected) row.layoutImage = await upload(path.resolve("public/images/layouts", row.file), "inner-layouts");
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      for (const row of coverUpdates) await covers.updateOne({ _id: row.id }, { $set: { mockup: row.mockup, name: row.name, updatedAt: new Date() } }, { session });
      for (const row of selected) {
        const specs = [
          { label: "Paper", value: "80 gsm Brilliant White / Premium Off-White" },
          { label: "Cover", value: "Customisable laminated cover in Matte or Gloss" },
          { label: "Size", value: "A5" },
          { label: "Binding", value: `Spiral or ${row.binding === "hardbound" ? "Hard-Bound" : "Perfect-Bound"}` },
          ...(row.layout === "notebook-planner" ? [{ label: "Pages", value: "200 pages in your choice of Ruled, Dotted, Mixed or Blank" }] : []),
        ];
        await products.updateOne({ _id: row.product._id }, { $set: {
          name: row.name, description: row.description ?? row.product.description,
          shortDescription: row.description || row.product.shortDescription,
          images: [{ url: row.layoutImage.url, alt: `${row.name} inner page layout` }],
          layouts: [{ ...row.product.layouts[0], label: row.name }],
          bindings: ["spiral", row.binding], coverTypes: ["hardcover", "softcover"],
          paperOptions: ["80 gsm Brilliant White", "Premium Off-White"], finishOptions: ["Matte", "Gloss"],
          innerPages: row.layout === "notebook-planner" ? [
            { label: "Ruled", value: "ruled", priceAdd: 0, image: row.layoutImage.url },
            { label: "Dotted", value: "dotted", priceAdd: 0, image: row.layoutImage.url },
            { label: "Mixed — ruled and dotted", value: "mixed", priceAdd: 0, image: row.layoutImage.url },
            { label: "Blank", value: "blank", priceAdd: 0 },
          ] : [],
          specs, included: row.included, tags: ["client-2027", "pricing-review"],
          isActive: true, acceptingOrders: false, isFeatured: true, isNewArrival: true,
          "customisation.allowOwnDesign": true, "customisation.allowPersonalisation": true,
          "customisation.coverDesigns": coverUpdates.map(c => c.id), updatedAt: new Date(),
        } }, { session });
      }
      await products.updateMany({ _id: { $nin: selected.map(row => row.product._id) } }, { $set: { isActive: false, isFeatured: false, acceptingOrders: false }, $addToSet: { tags: "archived-placeholder" } }, { session });
    });
  } finally { await session.endSession(); }
  // Existing Redis catalogue caches must not advertise the previous placeholder data.
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL, redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    const r = await fetch(redisUrl, { method: "POST", headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" }, body: JSON.stringify(["INCR", "colourpress:storefront:products:version"]) });
    if (!r.ok) throw Error("Catalogue updated but storefront cache refresh failed.");
  }
  console.log("Imported five client base products and 23 mockups; placeholders archived; prices review-only.");
} finally { await mongoose.disconnect(); }
