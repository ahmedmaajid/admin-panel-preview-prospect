import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseCategoryInput } from "@/lib/category-input";
import Category from "@/models/Category";
import { CATEGORY_TAGS, refreshCatalogueCache } from "@/lib/catalogue-cache";

const json = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  if (!isSameOrigin(request))
    return json({ message: "Request not allowed." }, 403);
  try {
    if (!(await requireActiveAdmin(request)))
      return json({ message: "Please sign in again." }, 401);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 16000)
      return json({ message: "Category details are too large." }, 413);
    let body;
    try {
      body = JSON.parse(await request.text());
    } catch {
      return json({ message: "Invalid category details." }, 400);
    }
    const parsed = parseCategoryInput(body);
    if (parsed.error) return json({ message: parsed.error }, 400);
    if (await Category.exists({ previousSlugs: parsed.data.slug }))
      return json(
        { message: "That URL is reserved by an existing record." },
        409
      );
    const category = await Category.create(parsed.data);
    const cacheInvalidation = await refreshCatalogueCache({ operation: "category.create", tags: CATEGORY_TAGS });
    return json({ category: category.toObject(), cacheInvalidation }, 201);
  } catch (error) {
    if (error.code === 11000)
      return json({ message: "That category slug is already in use." }, 409);
    if (error.name === "ValidationError" || error.name === "CastError")
      return json({ message: "Check the category details." }, 400);
    return json(
      { message: "Unable to save this category. Please retry." },
      503
    );
  }
}

export async function GET(request) {
  try {
    if (!(await requireActiveAdmin(request)))
      return json({ message: "Please sign in again." }, 401);
    const categories = await Category.find().sort({ order: 1, name: 1 }).lean();
    return json({ categories });
  } catch {
    return json({ message: "Unable to load categories. Please retry." }, 503);
  }
}
