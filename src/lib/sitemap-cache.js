import { getRedisJson, redisKey, setRedisJson } from "@/lib/redis-cache";

export const SITEMAP_CACHE_KEY = redisKey("sitemap:v1");
const FRESH_FOR_MS = 14 * 24 * 60 * 60 * 1000;
const RETAIN_FOR_SECONDS = 30 * 24 * 60 * 60;

export async function getCachedSitemap() {
  const cached = await getRedisJson(SITEMAP_CACHE_KEY);
  if (!cached || !Array.isArray(cached.entries)) return null;
  return { entries: cached.entries, fresh: Date.now() - Number(cached.generatedAt || 0) < FRESH_FOR_MS };
}

export async function saveSitemap(entries) { await setRedisJson(SITEMAP_CACHE_KEY, { generatedAt: Date.now(), entries }, RETAIN_FOR_SECONDS); }
export async function markSitemapStale() { const cached = await getRedisJson(SITEMAP_CACHE_KEY); if (cached?.entries) await setRedisJson(SITEMAP_CACHE_KEY, { ...cached, generatedAt: 0 }, RETAIN_FOR_SECONDS); }
