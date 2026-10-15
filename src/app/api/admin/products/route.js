import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { verifySessionToken } from "@/lib/admin-auth";
import Admin from "@/models/Admin";
import Product from "@/models/Product";
import Category from "@/models/Category";
import CoverDesign from "@/models/CoverDesign";
import AddOn from "@/models/AddOn";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
async function authorised(request) {
  const session = verifySessionToken(request.cookies.get("admin_session")?.value);
  if (!session || !/^[a-f0-9]{24}$/i.test(session.sub)) return false;
  await connectDB();
  return Boolean(await Admin.exists({ _id: session.sub, active: true }));
}

export async function GET(request) {
  try {
    if (!await authorised(request)) return json({ message: "Please sign in again." }, 401);
    const [categories, covers, addOns] = await Promise.all([
      Category.find().select("name").sort({ order: 1 }).lean(),
      CoverDesign.find().select("name").lean(),
      AddOn.find().select("name").lean(),
    ]);
    return json({ categories, covers, addOns });
  } catch { return json({ message: "Unable to load product options. Please retry." }, 503); }
}

export async function POST(request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await authorised(request)) return json({ message: "Please sign in again." }, 401);
    const raw = await request.text();
    if (raw.length > 64000) return json({ message: "Product details are too large." }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ message: "Invalid product details." }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ message: "Invalid product details." }, 400);
    const fields = ["name", "slug", "type", "category", "shortDescription", "description", "images", "basePrice", "quoteOnly", "layouts", "coverTypes", "bindings", "innerPages", "customisation", "addOns", "specs", "included", "processingDays", "isActive", "isFeatured", "isNew", "tags"];
    const data = Object.fromEntries(fields.filter((key) => Object.hasOwn(body, key)).map((key) => [key, body[key]]));
    if (typeof data.name !== "string" || !data.name.trim() || data.name.length > 200 || typeof data.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug) || data.slug.length > 200) return json({ message: "Enter a product name and a valid URL slug." }, 400);
    if (typeof data.basePrice !== "number" || !Number.isFinite(data.basePrice) || data.basePrice < 0 || !Number.isInteger(data.processingDays) || data.processingDays < 0) return json({ message: "Check the price and processing days." }, 400);
    if (typeof data.category !== "string" || !/^[a-f0-9]{24}$/i.test(data.category) || !await Category.exists({ _id: data.category })) return json({ message: "Select an existing category." }, 400);
    for (const [ids, Model] of [[data.addOns || [], AddOn], [data.customisation?.coverDesigns || [], CoverDesign]]) {
      if (!Array.isArray(ids) || ids.length > 100 || ids.some((id) => typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) || await Model.countDocuments({ _id: { $in: ids } }) !== new Set(ids).size) return json({ message: "Select valid cover designs and add-ons." }, 400);
    }
    const product = new Product(data);
    await product.validate();
    const prices = [...product.layouts.flatMap((row) => [row.hardcoverPrice, row.softcoverPrice]), ...product.innerPages.map((row) => row.priceAdd), product.customisation.ownDesignPrice, product.customisation.personalisationPrice];
    if (prices.some((price) => price != null && (!Number.isFinite(price) || price < 0)) || !Number.isInteger(product.customisation.maxNameLength) || product.customisation.maxNameLength < 1) return json({ message: "Prices must be positive or zero, and name length must be at least 1." }, 400);
    const urls = [...product.images.map((row) => row.url), ...product.innerPages.map((row) => row.image).filter(Boolean)];
    if (urls.some((url) => { try { return new URL(url).protocol !== "https:"; } catch { return true; } })) return json({ message: "Use valid HTTPS image URLs." }, 400);
    await product.save();
    return json({ id: product.id, name: product.name }, 201);
  } catch (error) {
    if (error.code === 11000) return json({ message: "That slug is already in use. Choose another." }, 409);
    if (error.name === "ValidationError" || error.name === "CastError") return json({ message: "Check the product fields and option values." }, 400);
    return json({ message: "Unable to save this product. Please retry." }, 503);
  }
}
