import { createHash } from "crypto";
import { BINDINGS, COVER_TYPES } from "@/config/pricing";
import connectDB from "@/lib/mongodb";
import { getRedisJson, getStorefrontCacheVersion, setRedisJson } from "@/lib/redis-cache";
import Category from "@/models/Category";
import Product from "@/models/Product";

const CATEGORY_IDS = { "2027-year-planners": "planners" };
const CATEGORY_SLUGS = { planners: "2027-year-planners" };
const SORTS = {
  featured: { isFeatured: -1, isNewArrival: -1, createdAt: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
  "price-asc": { basePrice: 1, _id: 1 },
  "price-desc": { basePrice: -1, _id: -1 },
};

const labelFor = (options, value) => options.find((option) => option.value === value)?.label || value;
const categoryId = (slug) => CATEGORY_IDS[slug] || slug;
const categorySlug = (id) => CATEGORY_SLUGS[id] || id;

function productCard(product, category) {
  const layout = product.layouts?.[0];
  const personal = Boolean(product.customisation?.allowPersonalisation || product.customisation?.allowOwnDesign);
  const categoryKey = categoryId(category.slug);
  return {
    id: String(product._id),
    slug: product.slug,
    name: product.name,
    cardName: product.name.split(",")[0],
    cardMeta: category.name,
    category: categoryKey,
    categoryIds: [...new Set([categoryKey, ...(personal ? ["personalised-stationery"] : [])])],
    categoryLabel: category.name,
    layout: layout?.value || product.type,
    layoutLabel: layout?.label || category.name,
    basePrice: Number(product.basePrice) || 0,
    quoteOnly: Boolean(product.quoteOnly),
    image: product.images?.[0]?.url || "",
    isNew: Boolean(product.isNewArrival),
    createdAt: product.createdAt?.toISOString?.() || product.createdAt || null,
    bestseller: Boolean(product.isFeatured),
    shortDescription: product.shortDescription || "",
    description: product.description || "",
    covers: (product.coverTypes || []).map((value) => ({ id: value, label: labelFor(COVER_TYPES, value) })),
    bindings: (product.bindings || []).map((value) => ({ id: value, label: labelFor(BINDINGS, value) })),
    spiralColours: product.spiralColours || [],
    pages: (product.innerPages || []).map((page) => ({ id: page.value, label: page.label })),
    colours: [],
    personal,
  };
}

export async function getStorefrontProducts(options = {}) {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 24));
  const sort = Object.hasOwn(SORTS, options.sort) ? options.sort : "featured";
  const query = String(options.query || "").trim().slice(0, 80);
  const requestedCategory = String(options.category || "").trim().toLowerCase().slice(0, 140);
  const filters = { page, limit, sort, query, category: requestedCategory };
  const version = await getStorefrontCacheVersion();
  const digest = createHash("sha256").update(JSON.stringify(filters)).digest("hex").slice(0, 24);
  const cacheKey = `colourpress:storefront:products:v${version}:${digest}`;
  const cached = await getRedisJson(cacheKey);
  if (cached) return { ...cached, cache: "redis" };

  await connectDB();
  const categories = await Category.find({ isActive: true })
    .select("name slug order")
    .sort({ order: 1, name: 1 })
    .lean();
  const categoryById = new Map(categories.map((category) => [String(category._id), category]));
  const filter = { isActive: true, category: { $in: categories.map((category) => category._id) }, "images.0.url": { $exists: true, $ne: "" } };
  if (requestedCategory) {
    const slug = categorySlug(requestedCategory);
    const match = categories.find((category) => category.slug === slug);
    if (!match) return { products: [], categories: categories.map(publicCategory), pagination: { page, limit, total: 0, pages: 0 }, cache: "miss" };
    filter.category = match._id;
  }
  if (query) filter.$text = { $search: query };

  const [rows, total] = await Promise.all([
    Product.find(filter)
      .select("name slug type category shortDescription description images basePrice quoteOnly layouts coverTypes bindings spiralColours innerPages customisation.allowOwnDesign customisation.allowPersonalisation isFeatured isNewArrival createdAt")
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  const result = {
    products: rows.map((product) => productCard(product, categoryById.get(String(product.category)))),
    categories: categories.map(publicCategory),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
  await setRedisJson(cacheKey, result, 120);
  return { ...result, cache: "miss" };
}

function publicCategory(category) {
  const id = categoryId(category.slug);
  return { id, label: category.name, href: `/shop/${id}` };
}

