import { randomUUID } from "crypto";
import { invalidateByTag } from "@vercel/functions";
import connectDB from "@/lib/mongodb";
import CacheInvalidation from "@/models/CacheInvalidation";
import { invalidateStorefrontProducts } from "@/lib/redis-cache";
import { markSitemapStale } from "@/lib/sitemap-cache";

export const CATALOGUE_TAGS = Object.freeze([
  "cp-catalogue", "cp-product-list", "cp-product-search", "cp-home-products", "cp-facets",
]);
export const CATEGORY_TAGS = Object.freeze(["cp-catalogue", "cp-categories", ...CATALOGUE_TAGS.slice(1)]);
export const PRICING_TAGS = Object.freeze([...CATALOGUE_TAGS, "cp-binding-pricing"]);

function delayFor(attempts) {
  return Math.min(60 * 60 * 1000, 30 * 1000 * (2 ** Math.max(0, attempts - 1)));
}

async function recordPending(operation, tags, error, eventId = randomUUID()) {
  try {
    await connectDB();
    const record = await CacheInvalidation.create({ eventId, operation, tags, status: "pending", attempts: 1, lastError: String(error?.message || error) });
    return record.eventId;
  } catch (recordError) {
    console.error("catalogue.cache_invalidation_record_failed", { operation, error: String(recordError?.message || recordError) });
    return eventId;
  }
}

export async function refreshCatalogueCache({ operation = "catalogue", tags = CATALOGUE_TAGS } = {}) {
  const uniqueTags = [...new Set(tags)];
  let redisError = null;
  let vercelError = null;
  try { await invalidateStorefrontProducts(); } catch (error) { redisError = error; }
  // Never invalidate the CDN before the Redis namespace has advanced. If the
  // CDN revalidates against the old Redis version, it can cache stale data.
  if (!redisError) {
    try { await invalidateByTag(uniqueTags); } catch (error) { vercelError = error; }
  }
  try { await markSitemapStale(); } catch (error) { console.error("sitemap.cache_stale_mark_failed", { operation, error: String(error?.message || error) }); }
  if (!redisError && !vercelError) return { status: "complete" };
  const errors = [redisError, vercelError].filter(Boolean);
  const eventId = await recordPending(operation, uniqueTags, errors[0]);
  console.error("catalogue.cache_invalidation_pending", { eventId, operation, tags: uniqueTags, errors: errors.map(error => String(error?.message || error)) });
  return { status: "pending", eventId, message: "Catalogue saved; cache refresh is pending. Retry it from the admin panel." };
}

export async function retryCatalogueCache(record) {
  const attempt = Number(record.attempts || 0) + 1;
  try {
    await invalidateStorefrontProducts();
    await invalidateByTag(record.tags);
    await CacheInvalidation.updateOne({ _id: record._id }, { $set: { status: "complete", completedAt: new Date(), leaseUntil: null, lastError: "" }, $inc: { attempts: 1 } });
    return { status: "complete", eventId: record.eventId };
  } catch (error) {
    const status = attempt >= 8 ? "failed" : "pending";
    await CacheInvalidation.updateOne({ _id: record._id }, { $set: { status, lastError: String(error?.message || error), nextAttemptAt: new Date(Date.now() + delayFor(attempt)), leaseUntil: null }, $inc: { attempts: 1 } });
    console.error("catalogue.cache_invalidation_retry_failed", { eventId: record.eventId, attempt, error: String(error?.message || error) });
    return { status, eventId: record.eventId, message: "Cache refresh is still pending." };
  }
}
