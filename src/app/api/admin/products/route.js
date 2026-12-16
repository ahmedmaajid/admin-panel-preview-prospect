import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseProductInput, ProductInputError } from "@/lib/product-input";
import { validateProductReferences } from "@/lib/product-references";
import AddOn from "@/models/AddOn";
import Category from "@/models/Category";
import CoverDesign from "@/models/CoverDesign";
import Product from "@/models/Product";
import BindingPricingSettings from "@/models/BindingPricingSettings";
import { getPersonalisationFonts } from "@/lib/font-catalogue";
import connectDB from "@/lib/mongodb";
import { BINDING_PRICING_KEY, bindingPricingFor } from "@/lib/binding-pricing";
import { CATALOGUE_TAGS, refreshCatalogueCache } from "@/lib/catalogue-cache";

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

  const [products, savedPricing] = await Promise.all([Product.find(filter)
    .select("name slug type category shortDescription description basePrice quoteOnly images coverTypes bindings spiralColours layouts isActive isFeatured isNewArrival tags createdAt")
    .populate("category", "name")
    .sort({ updatedAt: -1 })
    .limit(200)
    .lean(), BindingPricingSettings.findOne({ key: BINDING_PRICING_KEY }).lean()]);
  const pricing = bindingPricingFor(savedPricing);
  const bindingLabels = new Map(pricing.bindings.map((option) => [option.value, option.label]));
  const spiralColourLabels = new Map(pricing.spiralColours.map((option) => [option.value, option.label]));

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
      bindings: (product.bindings || []).map((value) => bindingLabels.get(value) || value),
      spiralColours: (product.spiralColours || []).map((value) => spiralColourLabels.get(value) || value),
      layouts: (product.layouts || []).map((layout) => layout.label),
      isActive: product.isActive !== false,
      isFeatured: Boolean(product.isFeatured),
      isNewArrival: Boolean(product.isNewArrival),
      tags: product.tags || [],
      createdAt: product.createdAt?.toISOString() || null,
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

    const includeInactive = request.nextUrl.searchParams.get("includeInactive") === "1";
    const [categories, covers, addOns, savedPricing, fonts] = await Promise.all([
      Category.find().select("name").sort({ order: 1, name: 1 }).lean(),
      CoverDesign.find(includeInactive ? {} : { isActive: { $ne: false } }).select("name code image thumbnail priceAdd isActive").sort({ order: 1, name: 1 }).lean(),
      AddOn.find(includeInactive ? {} : { isActive: true }).select("name price isActive").sort({ order: 1, name: 1 }).lean(),
      BindingPricingSettings.findOne({ key: BINDING_PRICING_KEY }).lean(),
      getPersonalisationFonts(),
    ]);

    return json({ categories, covers, addOns, fonts, bindingPricing: bindingPricingFor(savedPricing) });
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

    await connectDB();
    const savedPricing = await BindingPricingSettings.findOne({ key: BINDING_PRICING_KEY }).lean();
    const pricing = bindingPricingFor(savedPricing);
    const productData = parseProductInput(await readJson(request), { bindingValues: new Set(pricing.bindings.map((item) => item.value)), spiralColourValues: new Set(pricing.spiralColours.map((item) => item.value)) });
    await validateProductReferences(productData);

    if (await Product.exists({ previousSlugs: productData.slug })) return json({ message: "That URL is reserved by an existing record." }, 409);
    const product = new Product(productData);
    await product.save();
    const cacheInvalidation = await refreshCatalogueCache({ operation: "product.create", tags: CATALOGUE_TAGS });

    return json({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        isActive: product.isActive,
      },
      cacheInvalidation,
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
