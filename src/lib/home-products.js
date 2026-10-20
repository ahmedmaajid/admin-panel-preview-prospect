import "server-only";
import { cache } from "react";
import connectDB from "@/lib/mongodb";
import { getRedisJson, getStorefrontCacheVersion, setRedisJson } from "@/lib/redis-cache";
import { productCard } from "@/lib/storefront-products";
import Category from "@/models/Category";
import Product from "@/models/Product";

const newest = { createdAt: -1, _id: -1 };
const featured = { isFeatured: -1, ...newest };
const cardFields = { name: 1, slug: 1, type: 1, category: 1, shortDescription: 1, images: { $slice: ["$images", 1] }, basePrice: 1, layouts: { $slice: ["$layouts", 1] }, isFeatured: 1, isNewArrival: 1, createdAt: 1 };
const group = (filter, sort, limit) => [{ $match: filter }, { $sort: sort }, { $limit: limit }, { $project: cardFields }];

// Both sections share this result within a request. Redis shares it across requests;
// the storefront version changes whenever products or categories are changed.
export const getHomeProducts = cache(async () => {
  const version = await getStorefrontCacheVersion();
  const key = `colourpress:home:products:s1:v${version}`;
  const cached = await getRedisJson(key);
  if (Array.isArray(cached?.collection) && ["bestsellers", "new", "gifts", "under"].every((tab) => Array.isArray(cached?.mix?.[tab]))) return cached;

  await connectDB();
  const categories = await Category.find({ isActive: true }).select("name slug").lean();
  const categoryMap = new Map(categories.map((category) => [String(category._id), category]));
  const giftCategories = categories.filter((category) => category.slug === "gift-sets").map((category) => category._id);
  const [groups] = await Product.aggregate([
    { $match: { isActive: true, quoteOnly: { $ne: true }, basePrice: { $gt: 0 }, category: { $in: categories.map((category) => category._id) }, "images.0.url": { $exists: true, $ne: "" } } },
    { $facet: {
      collection: group({ type: "planner" }, featured, 8),
      bestsellers: group({}, featured, 12),
      new: group({ isNewArrival: true }, newest, 12),
      gifts: group({ $or: [{ type: "gift-set" }, { category: { $in: giftCategories } }, { tags: "gift" }] }, featured, 12),
      under: group({ basePrice: { $lt: 3000 } }, { basePrice: 1, _id: 1 }, 12),
    } },
  ]);
  const cards = (rows) => rows.map((product) => productCard(product, categoryMap.get(String(product.category))));
  const result = {
    collection: cards(groups.collection),
    mix: { bestsellers: cards(groups.bestsellers), new: cards(groups.new), gifts: cards(groups.gifts), under: cards(groups.under) },
  };
  await setRedisJson(key, result, 120);
  return result;
});
