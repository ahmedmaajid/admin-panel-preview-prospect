import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import Product from "@/models/Product";
import BindingPricingSettings from "@/models/BindingPricingSettings";
import connectDB from "@/lib/mongodb";
import { BINDING_PRICING_KEY, bindingPricingFor } from "@/lib/binding-pricing";
import { CATALOGUE_TAGS, refreshCatalogueCache } from "@/lib/catalogue-cache";
import { parseProductInput, ProductInputError } from "@/lib/product-input";
import { validateProductReferences } from "@/lib/product-references";
import StockMovement from "@/models/StockMovement";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validId = (id) => /^[a-f0-9]{24}$/i.test(id);

export async function GET(request, context) {
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid product." }, 400);
    const product = await Product.findById(id).lean();
    if (!product) return json({ message: "Product not found." }, 404);
    return json({ product: { ...product, isNew: Boolean(product.isNewArrival) } });
  } catch {
    return json({ message: "Unable to load this product. Please retry." }, 503);
  }
}

export async function PUT(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid product." }, 400);
    const raw = await request.text();
    if (raw.length > 64000) return json({ message: "Product details are too large." }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ message: "Invalid product details." }, 400); }
    const updatedAt = new Date(body.updatedAt);
    if (!body.updatedAt || Number.isNaN(updatedAt.getTime())) return json({ message: "Reload the product before saving." }, 400);
    await connectDB();
    const savedPricing = await BindingPricingSettings.findOne({ key: BINDING_PRICING_KEY }).lean();
    const pricing = bindingPricingFor(savedPricing);
    const data = parseProductInput(body, { bindingValues: new Set(pricing.bindings.map((item) => item.value)), spiralColourValues: new Set(pricing.spiralColours.map((item) => item.value)) });
    await validateProductReferences(data);
    const previous = await Product.findById(id).lean();
    for (const group of data.optionGroups || []) {
      const oldGroup = previous?.optionGroups?.find((row) => row.key === group.key);
      for (const choice of group.options || []) {
        const oldChoice = oldGroup?.options?.find((row) => row.key === choice.key);
        if (oldChoice) choice.appliedStockMovements = oldChoice.appliedStockMovements || [];
      }
    }
    if (await Product.exists({ _id: { $ne: id }, $or: [{ slug: data.slug }, { previousSlugs: data.slug }] })) return json({ message: "That URL is already reserved by another product." }, 409);
    const product = await Product.findOneAndUpdate({ _id: id, updatedAt }, { $set: data, ...(previous && previous.slug !== data.slug ? { $addToSet: { previousSlugs: previous.slug } } : {}) }, { new: true, runValidators: true });
    if (!product) {
      if (!await Product.exists({ _id: id })) return json({ message: "Product not found." }, 404);
      return json({ message: "This product changed since you opened it. Return to the list and reopen it before saving." }, 409);
    }
    for (const group of data.optionGroups || []) for (const choice of group.options || []) {
      const old = previous?.optionGroups?.find((row) => row.key === group.key)?.options?.find((row) => row.key === choice.key);
      const oldQuantity = old?.tracksStock ? Number(old.stockQuantity) : 0;
      if (choice.tracksStock && oldQuantity !== Number(choice.stockQuantity)) {
        await StockMovement.create({ key: `adjust:${product.id}:${group.key}:${choice.key}:${product.updatedAt.getTime()}`, orderId: "", productId: product._id, groupKey: group.key, choiceKey: choice.key, productName: product.name, choiceName: choice.name, quantity: Number(choice.stockQuantity) - oldQuantity, kind: "adjustment", state: "applied", note: old?.tracksStock ? "Stock quantity changed in the admin product form." : "Starting stock quantity entered in the admin product form." });
      }
    }
    const cacheInvalidation = await refreshCatalogueCache({ operation: "product.update", tags: CATALOGUE_TAGS });
    return json({ product: { id: product.id, name: product.name, isActive: product.isActive, updatedAt: product.updatedAt }, cacheInvalidation });
  } catch (error) {
    if (error instanceof ProductInputError) return json({ message: error.message }, 400);
    if (error?.code === 11000) return json({ message: "That URL slug is already in use. Choose another." }, 409);
    if (error?.name === "ValidationError" || error?.name === "CastError") return json({ message: "Check the product fields and option values." }, 400);
    return json({ message: "Unable to save this product. Please retry." }, 503);
  }
}

export async function POST(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid product." }, 400);
    await connectDB();
    const source = await Product.findById(id).lean();
    if (!source) return json({ message: "Product not found." }, 404);
    let body = {};
    const raw = await request.text();
    if (raw) {
      if (raw.length > 4000) return json({ message: "Duplicate details are too large." }, 413);
      try { body = JSON.parse(raw); } catch { return json({ message: "Invalid duplicate details." }, 400); }
    }
    const slugBase = String(body.slug || `${source.slug}-copy`).trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 190) || `${source.slug}-copy`;
    let slug = slugBase;
    let suffix = 2;
    while (await Product.exists({ $or: [{ slug }, { previousSlugs: slug }] })) slug = `${slugBase}-${suffix++}`;
    const copy = { ...source, _id: undefined, id: undefined, __v: undefined, name: String(body.name || `${source.name} (Copy)`).trim().slice(0, 200), slug, sku: "", previousSlugs: [], isActive: false, acceptingOrders: false, createdAt: undefined, updatedAt: undefined };
    const product = await new Product(copy).save();
    const cacheInvalidation = await refreshCatalogueCache({ operation: "product.duplicate", tags: CATALOGUE_TAGS });
    return json({ product: { id: product.id, name: product.name, slug: product.slug, isActive: product.isActive }, cacheInvalidation }, 201);
  } catch (error) {
    if (error?.name === "ValidationError" || error?.name === "CastError") return json({ message: "Unable to duplicate this product." }, 400);
    return json({ message: "Unable to duplicate this product. Please retry." }, 503);
  }
}

export async function DELETE(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);

  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid product." }, 400);
    const product = await Product.findByIdAndDelete(id);
    if (!product) return json({ message: "Product not found." }, 404);
    const cacheInvalidation = await refreshCatalogueCache({ operation: "product.delete", tags: CATALOGUE_TAGS });
    return json({ cacheInvalidation });
  } catch {
    return json({ message: "Unable to remove this product. Please retry." }, 503);
  }
}
