import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseProductInput, ProductInputError } from "@/lib/product-input";
import AddOn from "@/models/AddOn";
import Category from "@/models/Category";
import CoverDesign from "@/models/CoverDesign";
import Product from "@/models/Product";
import { invalidateStorefrontProducts } from "@/lib/redis-cache";

const MAX_REQUEST_SIZE = 64_000;

function json(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function readJson(request) {
  const raw = await request.text();
  if (raw.length > MAX_REQUEST_SIZE) throw new ProductInputError("Product details are too large.");
  try {
    return JSON.parse(raw);
  } catch {
    throw new ProductInputError("Invalid product details.");
  }
}

async function allReferencesExist(Model, ids) {
  if (ids.length === 0) return true;
  return await Model.countDocuments({ _id: { $in: ids } }) === ids.length;
}

async function validateReferences(product) {
  const [categoryExists, coverDesignsExist, addOnsExist] = await Promise.all([
    Category.exists({ _id: product.category }),
    allReferencesExist(CoverDesign, product.customisation.coverDesigns),
    allReferencesExist(AddOn, product.addOns),
  ]);

  if (!categoryExists) throw new ProductInputError("Select an existing category.");
  if (!coverDesignsExist) throw new ProductInputError("One or more selected cover designs no longer exist.");
  if (!addOnsExist) throw new ProductInputError("One or more selected add-ons no longer exist.");
}

function escapeSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function listProducts(request) {
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 80) || "";
  const filter = {};
  if (query) {
    const pattern = escapeSearch(query);
    filter.$or = [
      { name: { $regex: pattern, $options: "i" } },
      { slug: { $regex: pattern, $options: "i" } },
      { type: { $regex: pattern, $options: "i" } },
    ];
  }

  const products = await Product.find(filter)
    .select("name slug type category shortDescription description basePrice quoteOnly images coverTypes bindings spiralColours layouts isActive isFeatured isNewArrival tags")
    .populate("category", "name")
    .sort({ updatedAt: -1 })
    .limit(200)
    .lean();

  return json({
    products: products.map((product) => ({
      id: String(product._id),
      name: product.name,
      slug: product.slug,
      type: product.type,
      category: product.category?.name || "",
      shortDescription: product.shortDescription || "",
      description: product.description || "",
      basePrice: product.basePrice,
      quoteOnly: Boolean(product.quoteOnly),
      image: product.images?.[0]?.url || "",
      coverTypes: product.coverTypes || [],
      bindings: product.bindings || [],
      spiralColours: product.spiralColours || [],
      layouts: (product.layouts || []).map((layout) => layout.label),
      isActive: product.isActive !== false,
      isFeatured: Boolean(product.isFeatured),
      isNewArrival: Boolean(product.isNewArrival),
      tags: product.tags || [],
    })),
  });
}

export async function GET(request) {
  try {
    if (!await requireActiveAdmin(request)) {
      return json({ message: "Please sign in again." }, 401);
    }

    if (request.nextUrl.searchParams.get("catalogue") === "1") {
      return await listProducts(request);
    }

    const [categories, covers, addOns] = await Promise.all([
      Category.find().select("name").sort({ order: 1, name: 1 }).lean(),
      CoverDesign.find({ isActive: { $ne: false } }).select("name code image thumbnail priceAdd").sort({ order: 1, name: 1 }).lean(),
      AddOn.find({ isActive: true }).select("name price").sort({ order: 1, name: 1 }).lean(),
    ]);

    return json({ categories, covers, addOns });
  } catch {
    return json({ message: "Unable to load product options. Please retry." }, 503);
  }
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return json({ message: "Request not allowed." }, 403);
  }

  try {
    if (!await requireActiveAdmin(request)) {
      return json({ message: "Please sign in again." }, 401);
    }

    const productData = parseProductInput(await readJson(request));
    await validateReferences(productData);

    const product = new Product(productData);
    await product.save();
    await invalidateStorefrontProducts();

    return json({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        isActive: product.isActive,
      },
    }, 201);
  } catch (error) {
    if (error instanceof ProductInputError) {
      const status = error.message === "Product details are too large." ? 413 : 400;
      return json({ message: error.message }, status);
    }
    if (error?.code === 11000) {
      return json({ message: "That URL slug is already in use. Choose another." }, 409);
    }
    if (error?.name === "ValidationError" || error?.name === "CastError") {
      return json({ message: "Check the product fields and option values." }, 400);
    }
    return json({ message: "Unable to save this product. Please retry." }, 503);
  }
}
