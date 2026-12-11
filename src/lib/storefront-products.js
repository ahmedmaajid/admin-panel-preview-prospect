import { createHash } from "crypto";
import { cache } from "react";
import { COVER_TYPES } from "@/config/pricing";
import connectDB from "@/lib/mongodb";
import { getRedisJson, getStorefrontCacheVersion, redisKey, setRedisJson } from "@/lib/redis-cache";
import Category from "@/models/Category";
import Product from "@/models/Product";
import BindingPricingSettings from "@/models/BindingPricingSettings";
import { BINDING_PRICING_KEY, bindingPricingFor } from "@/lib/binding-pricing";

const CATEGORY_IDS = { "2027-year-planners": "planners" };
const SORTS = {
  bestsellers: { isFeatured: -1, isNewArrival: -1, createdAt: -1, _id: -1 },
  new: { createdAt: -1, _id: -1 },
  "price-asc": { basePrice: 1, _id: 1 },
  "price-desc": { basePrice: -1, _id: -1 },
};
const labelFor = (options, value) => options.find((option) => option.value === value)?.label || value;
const categoryId = (slug) => CATEGORY_IDS[slug] || slug;
const values = (value) => [...new Set(String(value || "").split(",").map((item) => item.trim()).filter(Boolean))].slice(0, 20).sort();

function publicCategory(category) {
  const id = categoryId(category.slug);
  return { id, label: category.name, href: `/shop/${id}` };
}

const getCategoryRecords = cache(async () => {
  await connectDB();
  return Category.find({ isActive: true }).select("name slug description order").sort({ order: 1, name: 1 }).lean();
});

export const getStorefrontCategories = cache(async () => {
  const categories = await getCategoryRecords();
  return categories.map((category) => ({ ...publicCategory(category), description: category.description || "" }));
});

export function productCard(product, category) {
  const layout = product.layouts?.[0];
  const personal = Boolean(product.customisation?.allowPersonalisation || product.customisation?.allowOwnDesign);
  const categoryKey = categoryId(category.slug);
  return {
    id: String(product._id), slug: product.slug, name: product.name,
    href: (product.tags || []).includes("client-notebook") ? "/shop/notebooks" : (product.tags || []).includes("client-2027") ? `/shop?layout=${encodeURIComponent(layout?.value || "")}` : undefined,
    cardName: product.name.split(",")[0], cardMeta: category.name,
    category: categoryKey,
    categoryIds: [...new Set([categoryKey, ...(personal ? ["personalised-stationery"] : [])])],
    categoryLabel: category.name, layout: layout?.value || product.type,
    layoutLabel: layout?.label || category.name,
    basePrice: Number(product.basePrice) || 0, quoteOnly: Boolean(product.quoteOnly),
    image: product.images?.[0]?.url || "", imageAlt: product.images?.[0]?.alt || "", isNew: Boolean(product.isNewArrival),
    createdAt: product.createdAt?.toISOString?.() || product.createdAt || null,
    bestseller: Boolean(product.isFeatured), shortDescription: product.shortDescription || "",
    description: product.description || "", personal,
  };
}

function matchesBand(price, band) {
  return (band.min === undefined || price >= band.min) &&
    (band.max === undefined || price <= band.max) &&
    (band.minExclusive === undefined || price > band.minExclusive) &&
    (band.maxExclusive === undefined || price < band.maxExclusive);
}

function priceBands(prices) {
  if (!prices.length) return [];
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const format = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });
  if (min === max) return [{ id: `at-${min}`, label: `Rs ${format.format(min)}`, min, max: min }];
  const step = (max - min) / 3;
  const low = Math.round((min + step) / 100) * 100;
  const high = Math.round((min + step * 2) / 100) * 100;
  return [
    { id: `under-${low}`, label: `Under Rs ${format.format(low)}`, maxExclusive: low },
    { id: `${low}-${high}`, label: `Rs ${format.format(low)} to ${format.format(high)}`, min: low, max: high },
    { id: `above-${high}`, label: `Above Rs ${format.format(high)}`, minExclusive: high },
  ].filter((band) => prices.some((price) => matchesBand(price, band)));
}

function groupOptions(rows, labels) {
  return rows.filter((row) => row._id).map((row) => ({
    id: row._id,
    label: row.label || (labels ? labelFor(labels, row._id) : row._id),
  })).sort((a, b) => a.label.localeCompare(b.label));
}

function categoryMatch(ids, categories) {
  if (!ids.length) return null;
  const selected = categories.filter((category) => ids.includes(categoryId(category.slug)));
  const clauses = [];
  if (selected.length) clauses.push({ category: { $in: selected.map((category) => category._id) } });
  if (ids.includes("personalised-stationery")) {
    clauses.push({ $or: [{ "customisation.allowPersonalisation": true }, { "customisation.allowOwnDesign": true }] });
  }
  return clauses.length ? { $or: clauses } : { _id: { $exists: false } };
}

async function getFacets(baseFilter, categoryScope, categories) {
  const scoped = categoryScope ? [{ $match: categoryScope }] : [];
  const [result] = await Product.aggregate([
    { $match: baseFilter },
    { $facet: {
      categories: [{ $group: { _id: "$category" } }],
      layouts: [...scoped, { $project: { layout: { $arrayElemAt: ["$layouts", 0] } } }, { $group: { _id: "$layout.value", label: { $first: "$layout.label" } } }],
      covers: [...scoped, { $unwind: "$coverTypes" }, { $group: { _id: "$coverTypes" } }],
      bindings: [...scoped, { $unwind: "$bindings" }, { $group: { _id: "$bindings" } }],
      pages: [...scoped, { $unwind: "$innerPages" }, { $group: { _id: "$innerPages.value", label: { $first: "$innerPages.label" } } }],
      prices: [...scoped, { $group: { _id: "$basePrice" } }],
      personal: [...scoped, { $match: { $or: [{ "customisation.allowPersonalisation": true }, { "customisation.allowOwnDesign": true }] } }, { $limit: 1 }, { $project: { _id: 0, yes: { $literal: true } } }],
    } },
  ]);
  const activeIds = new Set(result.categories.map((row) => String(row._id)));
  const pricing = bindingPricingFor(await BindingPricingSettings.findOne({ key: BINDING_PRICING_KEY }).lean());
  const activeBindingValues = new Set(pricing.bindings.filter((option) => option.active).map((option) => option.value));
  return {
    categories: categories.filter((category) => activeIds.has(String(category._id))).map(publicCategory),
    layout: groupOptions(result.layouts), cover: groupOptions(result.covers, COVER_TYPES),
    binding: groupOptions(result.bindings.filter((row) => activeBindingValues.has(row._id)), pricing.bindings.filter((option) => option.active)), pages: groupOptions(result.pages),
    colour: [], price: priceBands(result.prices.map((row) => row._id).filter(Number.isFinite)),
    personal: result.personal.length > 0,
  };
}

export async function getStorefrontProducts(options = {}) {
  const page = Math.max(1, Math.min(10000, Number(options.page) || 1));
  const limit = Math.min(20, Math.max(1, Number(options.limit) || 20));
  const sort = Object.hasOwn(SORTS, options.sort) ? options.sort : "bestsellers";
  const query = String(options.query || "").trim().slice(0, 80);
  const selectedCategories = values(options.category);
  const selected = {
    layout: values(options.layout), cover: values(options.cover), binding: values(options.binding),
    pages: values(options.pages), colour: values(options.colour), price: values(options.price),
    personal: options.personal === "1" || options.personal === true,
  };
  const filters = { page, limit, sort, query, category: selectedCategories, ...selected };
  const version = await getStorefrontCacheVersion();
  const digest = createHash("sha256").update(JSON.stringify(filters)).digest("hex").slice(0, 24);
  const cacheKey = redisKey(`storefront:products:s3:v${version}:${digest}`);
  const cached = await getRedisJson(cacheKey);
  if (cached) return { ...cached, cache: "redis" };

  await connectDB();
  const categories = await getCategoryRecords();
  const categoryById = new Map(categories.map((category) => [String(category._id), category]));
  const baseFilter = {
    isActive: true, category: { $in: categories.map((category) => category._id) },
    "images.0.url": { $exists: true, $ne: "" },
  };
  if (query) baseFilter.$text = { $search: query };
  const scope = categoryMatch(selectedCategories, categories);
  const facetDigest = createHash("sha256").update(JSON.stringify({ query, selectedCategories })).digest("hex").slice(0, 24);
  const facetKey = redisKey(`storefront:facets:v${version}:${facetDigest}`);
  // On a cache miss, calculate filters alongside the product query.
  // Price filters alone need those bands before their query can be built.
  const facetsRequest = (async () => {
    const cachedFacets = await getRedisJson(facetKey);
    if (cachedFacets) return cachedFacets;
    const fresh = await getFacets(baseFilter, scope, categories);
    await setRedisJson(facetKey, fresh, 3600);
    return fresh;
  })();
  // Attach the rejection handler immediately while other queries are prepared.
  const facetsResult = facetsRequest.then(value => ({ value }), error => ({ error }));
  const conditions = [];
  if (scope) conditions.push(scope);
  if (selected.layout.length) conditions.push({ "layouts.0.value": { $in: selected.layout } });
  if (selected.cover.length) conditions.push({ coverTypes: { $in: selected.cover } });
  if (selected.binding.length) conditions.push({ bindings: { $in: selected.binding } });
  if (selected.pages.length) conditions.push({ "innerPages.value": { $in: selected.pages } });
  if (selected.colour.length) conditions.push({ _id: { $exists: false } });
  if (selected.personal) conditions.push({ $or: [{ "customisation.allowPersonalisation": true }, { "customisation.allowOwnDesign": true }] });
  if (selected.price.length) {
    const priceFacets = await facetsResult;
    if (priceFacets.error) throw priceFacets.error;
    const bands = priceFacets.value.price.filter((band) => selected.price.includes(band.id));
    conditions.push(bands.length ? { $or: bands.map((band) => {
      const range = {};
      if (band.min !== undefined) range.$gte = band.min;
      if (band.max !== undefined) range.$lte = band.max;
      if (band.minExclusive !== undefined) range.$gt = band.minExclusive;
      if (band.maxExclusive !== undefined) range.$lt = band.maxExclusive;
      return { basePrice: range };
    }) } : { _id: { $exists: false } });
  }
  const filter = conditions.length ? { ...baseFilter, $and: conditions } : baseFilter;
  const [rows, total, resolvedFacets] = await Promise.all([
    Product.find(filter)
      .select("name slug type category shortDescription description basePrice quoteOnly layouts tags isFeatured isNewArrival createdAt customisation.allowOwnDesign customisation.allowPersonalisation")
      .slice("images", 1)
      .sort(SORTS[sort]).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
    facetsResult,
  ]);
  if (resolvedFacets.error) throw resolvedFacets.error;
  const facets = resolvedFacets.value;
  const result = {
    products: rows.map((product) => productCard(product, categoryById.get(String(product.category)))),
    categories: facets.categories, facets,
    pagination: { page, limit, total, pages: Math.ceil(total / limit), hasMore: page * limit < total },
  };
  await setRedisJson(cacheKey, result, 3600);
  return { ...result, cache: "miss" };
}

export async function getStorefrontSearchResults(value) {
  const query = String(value || "").trim().replace(/\s+/g, " ").slice(0, 80);
  if (query.length < 2) return { products: [], cache: "empty" };

  const version = await getStorefrontCacheVersion();
  const digest = createHash("sha256").update(query.toLowerCase()).digest("hex").slice(0, 24);
  const cacheKey = redisKey(`storefront:search:v${version}:${digest}`);
  const cached = await getRedisJson(cacheKey);
  if (cached) return { ...cached, cache: "redis" };

  await connectDB();
  const categories = await Category.find({ isActive: true }).select("name").lean();
  const categoryById = new Map(categories.map((category) => [String(category._id), category.name]));
  const rows = await Product.find(
    {
      isActive: true,
      category: { $in: categories.map((category) => category._id) },
      "images.0.url": { $exists: true, $ne: "" },
      $text: { $search: query },
    },
    { score: { $meta: "textScore" } },
  )
    .select("name slug shortDescription basePrice quoteOnly category images score")
    .sort({ score: { $meta: "textScore" }, isFeatured: -1, _id: 1 })
    .limit(6)
    .lean();

  const result = {
    products: rows.map((product) => ({
      id: String(product._id),
      slug: product.slug,
      name: product.name,
      meta: product.shortDescription || categoryById.get(String(product.category)) || "Colour Press",
      price: Number(product.basePrice) || 0,
      quoteOnly: Boolean(product.quoteOnly),
      image: product.images?.[0]?.url || "",
    })),
  };
  await setRedisJson(cacheKey, result, 3600);
  return { ...result, cache: "miss" };
}
