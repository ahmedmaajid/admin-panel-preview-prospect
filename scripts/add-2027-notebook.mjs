// Run once with: node --env-file=.env.local scripts/add-2027-notebook.mjs
// Creates the dedicated notebook from the current Notebook Planner's price and
// production options. Re-running leaves an existing notebook and admin prices alone.
import mongoose from "mongoose";

const slug = "2027-notebook";
const pageStyles = [
  ["Ruled", "ruled", "Evenly spaced lines for notes, lists and everyday writing."],
  ["Dotted", "dotted", "A flexible dot grid for planning, diagrams and ideas."],
  ["Blank", "blank", "Open pages for sketches, free writing and whatever comes to mind."],
  ["Mixed — ruled and dotted", "mixed", "Ruled pages for writing and dotted pages for plans, sketches and ideas."],
];

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
await mongoose.connect(process.env.MONGODB_URI, { family: 4, serverSelectionTimeoutMS: 20000 });
try {
  const db = mongoose.connection.db;
  const products = db.collection("products");
  if (await products.findOne({ slug }, { projection: { _id: 1 } })) {
    let updated = 0;
    for (const [, value, description] of pageStyles) {
      const result = await products.updateOne(
        { slug, innerPages: { $elemMatch: { value, $or: [{ description: { $exists: false } }, { description: "" }] } } },
        { $set: { "innerPages.$.description": description } },
      );
      updated += result.modifiedCount;
    }
    console.log(`The 2027 Notebook already exists. Filled ${updated} missing page descriptions; prices and other admin edits were left alone.`);
  } else {
    const source = await products.findOne({ "layouts.value": "notebook-planner", tags: "client-2027", isActive: true });
    const category = await db.collection("categories").findOne({ slug: "notebooks" });
    if (!source?.layouts?.[0] || !category) throw new Error("Notebook Planner or Notebooks category is missing. No changes made.");
    const layout = source.layouts.find(row => row.value === "notebook-planner");
    const hardcoverPrice = Number(layout.hardcoverPrice);
    const softcoverPrice = Number(layout.softcoverPrice);
    if (!Number.isFinite(hardcoverPrice) || !Number.isFinite(softcoverPrice)) throw new Error("Notebook Planner prices are unavailable. No changes made.");
    const now = new Date();
    const notebook = {
      ...source,
      _id: new mongoose.Types.ObjectId(),
      name: "Notebook",
      slug,
      sku: "2027-NOTEBOOK",
      type: "notebook",
      category: category._id,
      shortDescription: "200 notebook pages in your choice of ruled, dotted, blank or mixed.",
      description: "A notebook made for ideas, lists, sketches and everything in between. Choose ruled, dotted, blank or mixed pages, then make it yours with a cover, binding and personal touches. Unlike the Notebook Planner, this notebook has no calendar or planner pages.",
      images: pageStyles.map(([label, value]) => ({ url: `/images/layouts/notebooks/${value}.png`, alt: `${label} notebook inner pages` })),
      basePrice: Math.min(hardcoverPrice, softcoverPrice),
      layouts: [{ label: "Notebook", value: "notebook", hardcoverPrice, softcoverPrice }],
      innerPages: pageStyles.map(([label, value, description]) => ({ label, value, priceAdd: 0, image: `/images/inner-pages/${value}.png`, description })),
      included: ["200 notebook pages in your choice of ruled, dotted, blank or mixed layout", "No calendar or planner pages"],
      specs: [
        ...(source.specs || []).filter(spec => !/^(pages|inside|layout|content)$/i.test(spec.label || "")),
        { label: "Pages", value: "200 pages — Ruled, Dotted, Blank or Mixed" },
      ],
      isActive: true,
      isFeatured: false,
      isNewArrival: true,
      tags: [...new Set([...(source.tags || []), "client-notebook"])],
      createdAt: now,
      updatedAt: now,
    };
    delete notebook.__v;
    await products.insertOne(notebook);
    if (category.isActive === false) await db.collection("categories").updateOne({ _id: category._id }, { $set: { isActive: true, updatedAt: now } });
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (redisUrl && redisToken) {
      const response = await fetch(redisUrl, { method: "POST", headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" }, body: JSON.stringify(["INCR", "colourpress:storefront:products:version"]), signal: AbortSignal.timeout(5000) });
      if (!response.ok) console.warn("Notebook created; storefront cache may take up to two minutes to refresh.");
    }
    console.log(`Created ${slug} from the Notebook Planner prices: softcover ${softcoverPrice}, hardcover ${hardcoverPrice}.`);
  }
} finally {
  await mongoose.disconnect();
}
