import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import Product from "@/models/Product";
import BindingPricingSettings from "@/models/BindingPricingSettings";
import connectDB from "@/lib/mongodb";
import { BINDING_PRICING_KEY, bindingPricingFor } from "@/lib/binding-pricing";
import { invalidateStorefrontProducts } from "@/lib/redis-cache";
import { parseProductInput, ProductInputError } from "@/lib/product-input";
import { validateProductReferences } from "@/lib/product-references";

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
    if (await Product.exists({ _id: { $ne: id }, $or: [{ slug: data.slug }, { previousSlugs: data.slug }] })) return json({ message: "That URL is already reserved by another product." }, 409);
    const product = await Product.findOneAndUpdate({ _id: id, updatedAt }, { $set: data, ...(previous && previous.slug !== data.slug ? { $addToSet: { previousSlugs: previous.slug } } : {}) }, { new: true, runValidators: true });
    if (!product) {
      if (!await Product.exists({ _id: id })) return json({ message: "Product not found." }, 404);
      return json({ message: "This product changed since you opened it. Return to the list and reopen it before saving." }, 409);
    }
    await invalidateStorefrontProducts();
    return json({ product: { id: product.id, name: product.name, isActive: product.isActive, updatedAt: product.updatedAt } });
  } catch (error) {
    if (error instanceof ProductInputError) return json({ message: error.message }, 400);
    if (error?.code === 11000) return json({ message: "That URL slug is already in use. Choose another." }, 409);
    if (error?.name === "ValidationError" || error?.name === "CastError") return json({ message: "Check the product fields and option values." }, 400);
    return json({ message: "Unable to save this product. Please retry." }, 503);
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
    await invalidateStorefrontProducts();
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch {
    return json({ message: "Unable to remove this product. Please retry." }, 503);
  }
}
