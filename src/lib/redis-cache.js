const redisUrl = () => process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
const redisToken = () => process.env.UPSTASH_REDIS_REST_TOKEN;
const redisEnvironment = () => process.env.VERCEL_ENV || process.env.NODE_ENV || "development";
export const redisKey = (key) => `colourpress:${redisEnvironment()}:${key}`;

async function command(parts) {
  const url = redisUrl();
  const token = redisToken();
  if (!url || !token) return null;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(parts),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.result ?? null;
  } catch {
    // Redis is an optimisation. MongoDB remains the source of truth.
    return null;
  }
}

export async function getRedisJson(key) {
  const value = await command(["GET", key]);
  if (typeof value !== "string") return null;
  try { return JSON.parse(value); } catch { return null; }
}

export async function setRedisJson(key, value, seconds = 86400) {
  await command(["SET", key, JSON.stringify(value), "EX", String(seconds)]);
}

export async function getStorefrontCacheVersion() {
  return String(await command(["GET", redisKey("storefront:products:version")]) || "1");
}

export async function invalidateStorefrontProducts() {
  const result = await command(["INCR", redisKey("storefront:products:version")]);
  if (!Number.isSafeInteger(Number(result))) {
    throw new Error("Redis catalogue-version invalidation did not complete.");
  }
  return Number(result);
}

