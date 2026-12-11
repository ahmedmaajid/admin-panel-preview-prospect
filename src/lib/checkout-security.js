import { randomBytes } from "node:crypto";
import { CheckoutError, digest } from "./payment-core.js";
import { redisKey } from "./redis-cache.js";

export const OWNER_COOKIE = "cp_checkout";
export function ownerToken(request) {
  const token = request.cookies.get(OWNER_COOKIE)?.value;
  return /^[a-f0-9]{64}$/.test(token || "") ? token : null;
}
export function requireOwner(request) {
  const token = ownerToken(request);
  if (!token) throw new CheckoutError("Please refresh checkout and try again.", 401);
  return digest(token);
}
export function attachOwner(response, request) {
  if (!ownerToken(request)) response.cookies.set(OWNER_COOKIE, randomBytes(32).toString("hex"), {
    httpOnly: true, secure: request.headers.get("origin")?.startsWith("https:") || request.nextUrl.protocol === "https:",
    sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
export function requireBrowserOrigin(request) {
  const origin = request.headers.get("origin");
  const allowed = new Set([new URL(request.url).origin]);
  if (process.env.PAYHERE_BASE_URL) {
    try { allowed.add(new URL(process.env.PAYHERE_BASE_URL).origin); } catch { /* Config checked at payment. */ }
  }
  if (!origin || !allowed.has(origin) || request.headers.get("sec-fetch-site") === "cross-site") throw new CheckoutError("Request not allowed.", 403);
}
export async function boundedText(request, max = 48 * 1024) {
  if (Number(request.headers.get("content-length")) > max) throw new CheckoutError("Request is too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new CheckoutError("Request body is required.");
  const chunks = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) { await reader.cancel(); throw new CheckoutError("Request is too large.", 413); }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks).toString("utf8");
}
export async function readCheckoutJson(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new CheckoutError("JSON is required.", 415);
  const text = await boundedText(request);
  try { return JSON.parse(text); } catch { throw new CheckoutError("Invalid JSON."); }
}

// Security limits fail closed. Storefront cache failures remain fail-open.
// Atomic increment+expiry prevents leaked counters under concurrent requests.
export async function limitCheckout(key, limit, seconds) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new CheckoutError("Checkout is temporarily unavailable.", 503);
  try {
    const response = await fetch(url.replace(/\/$/, ""), {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n", "1", redisKey(`checkout:limit:${digest(key)}`), String(seconds)]),
      cache: "no-store", signal: AbortSignal.timeout(2500),
    });
    const body = await response.json();
    if (!response.ok || !Number.isInteger(body.result)) throw new Error("Limiter unavailable");
    if (body.result > limit) throw new CheckoutError("Too many requests. Please wait a few minutes.", 429);
  } catch (error) {
    if (error instanceof CheckoutError) throw error;
    throw new CheckoutError("Checkout is temporarily unavailable. Please try again shortly.", 503);
  }
}
export function requestNetwork(request) {
  // Vercel owns this header. Local/ngrok is a shared bucket, not a
  // client-supplied X-Forwarded-For which an attacker could rotate.
  return process.env.VERCEL ? (request.headers.get("x-vercel-forwarded-for") || "unknown").split(",")[0].trim() : "development";
}
