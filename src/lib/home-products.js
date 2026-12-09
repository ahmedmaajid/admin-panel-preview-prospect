import "server-only";
import { cache } from "react";
import connectDB from "@/lib/mongodb";
import { getRedisJson, getStorefrontCacheVersion, redisKey, setRedisJson } from "@/lib/redis-cache";
import { productCard } from "@/lib/storefront-products";
import Category from "@/models/Category";
import Product from "@/models/Product";

export const HOME_SELECTIONS = ["collection", "bestsellers", "new", "gifts", "under"];
const newest = { createdAt: -1, _id: -1 };
const featured = { isFeatured: -1, ...newest };
const versionForRequest = cache(getStorefrontCacheVersion);
const categoriesForRequest = cache(async () => {
  await connectDB();
  return Category.find({ isActive: true }).select("name slug").lean();
});

// Exactly eight products at most, for this selection only. React deduplicates
// calls within a render; Redis shares results across requests for one hour.
export const getHomeProducts = cache(async (selection) => {
  if (!HOME_SELECTIONS.includes(selection)) throw new Error("Unknown homepage selection.");
  const version = await versionForRequest();
  const key = redisKey(`home:products:s3:v${version}:${selection}`);
  const cached = await getRedisJson(key);
  if (Array.isArray(cached?.products) && cached.products.length <= 8) return { ...cached, cache: "redis" };

  const categories = await categoriesForRequest();
  const categoryMap = new Map(categories.map((category) => [String(category._id), category]));
  const filter = { isActive: true, quoteOnly: { $ne: true }, basePrice: { $gt: 0 }, category: { $in: categories.map((category) => category._id) }, "images.0.url": { $exists: true, $ne: "" } };
  if (selection === "collection") filter.type = "planner";
  if (selection === "new") filter.isNewArrival = true;
  if (selection === "gifts") filter.$or = [{ type: "gift-set" }, { category: { $in: categories.filter((category) => category.slug === "gift-sets").map((category) => category._id) } }, { tags: "gift" }];
  if (selection === "under") filter.basePrice = { $gt: 0, $lt: 3000 };

  const rows = await Product.find(filter)
    .select("name slug type category shortDescription basePrice layouts tags isFeatured isNewArrival createdAt customisation.allowOwnDesign customisation.allowPersonalisation")
    .slice("images", 1)
    .sort(selection === "new" ? newest : selection === "under" ? { basePrice: 1, _id: 1 } : featured)
    .limit(8).lean();
  const result = { products: rows.map((product) => productCard(product, categoryMap.get(String(product.category)))) };
  await setRedisJson(key, result, 3600);
  return { ...result, cache: "miss" };
});
