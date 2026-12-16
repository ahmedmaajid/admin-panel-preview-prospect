import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseCategoryInput } from "@/lib/category-input";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { CATEGORY_TAGS, refreshCatalogueCache } from "@/lib/catalogue-cache";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validId = (id) => /^[a-f0-9]{24}$/i.test(id);

export async function PATCH(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid category." }, 400);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 16000) return json({ message: "Category details are too large." }, 413);
    let body;
    try { body = JSON.parse(await request.text()); } catch { return json({ message: "Invalid category details." }, 400); }
    const parsed = parseCategoryInput(body);
    if (parsed.error) return json({ message: parsed.error }, 400);
    const previous = await Category.findById(id).lean();
    if (await Category.exists({ _id: { $ne: id }, $or: [{ slug: parsed.data.slug }, { previousSlugs: parsed.data.slug }] })) return json({ message: "That URL is already reserved by another category." }, 409);
    const category = await Category.findByIdAndUpdate(id, { $set: parsed.data, ...(previous && previous.slug !== parsed.data.slug ? { $addToSet: { previousSlugs: previous.slug } } : {}) }, { new: true, runValidators: true }).lean();
    if (!category) return json({ message: "Category not found." }, 404);
    const cacheInvalidation = await refreshCatalogueCache({ operation: "category.update", tags: CATEGORY_TAGS });
    return json({ category, cacheInvalidation });
  } catch (error) {
    if (error.code === 11000) return json({ message: "That category slug is already in use." }, 409);
    if (error.name === "ValidationError" || error.name === "CastError") return json({ message: "Check the category details." }, 400);
    return json({ message: "Unable to update this category. Please retry." }, 503);
  }
}

export async function DELETE(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid category." }, 400);
    if (await Product.exists({ category: id })) return json({ message: "This category is used by products. Reassign them or hide the category instead." }, 409);
    const category = await Category.findByIdAndDelete(id);
    if (!category) return json({ message: "Category not found." }, 404);
    const cacheInvalidation = await refreshCatalogueCache({ operation: "category.delete", tags: CATEGORY_TAGS });
    return json({ cacheInvalidation });
  } catch {
    return json({ message: "Unable to remove this category. Please retry." }, 503);
  }
}
