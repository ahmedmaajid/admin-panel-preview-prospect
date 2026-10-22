import test from "node:test";
import assert from "node:assert/strict";
import { boundedText, readCheckoutJson, requireBrowserOrigin, requireOwner, limitCheckout } from "../src/lib/checkout-security.js";

test("checkout mutations require an allowed browser origin", () => {
  const request = (headers) => new Request("https://shop.example/api/orders/create", { method: "POST", headers });
  assert.doesNotThrow(() => requireBrowserOrigin(request({ origin: "https://shop.example" })));
  assert.throws(() => requireBrowserOrigin(request({})), { status: 403 });
  assert.throws(() => requireBrowserOrigin(request({ origin: "https://evil.example" })), { status: 403 });
  assert.throws(() => requireBrowserOrigin(request({ origin: "https://shop.example", "sec-fetch-site": "cross-site" })), { status: 403 });
});
test("body caps apply with and without a Content-Length header", async () => {
  await assert.rejects(boundedText(new Request("http://localhost/", { method: "POST", body: "x".repeat(30) }), 20), { status: 413 });
  await assert.rejects(boundedText(new Request("http://localhost/", { method: "POST", body: "x", headers: { "content-length": "100" } }), 20), { status: 413 });
  await assert.rejects(readCheckoutJson(new Request("http://localhost/", { method: "POST", body: "{}" })), { status: 415 });
  await assert.rejects(readCheckoutJson(new Request("http://localhost/", { method: "POST", body: "{", headers: { "content-type": "application/json" } })), { status: 400 });
});
test("private order access requires a well-formed browser secret, stored as a hash", () => {
  const request = (token) => ({ cookies: { get: () => ({ value: token }) } });
  assert.throws(() => requireOwner(request("guess")), { status: 401 });
  const token = "a".repeat(64);
  const hash = requireOwner(request(token));
  assert.equal(hash.length, 64);
  assert.notEqual(hash, token);
});
test("rate limiter denies excess requests and fails closed on Redis failure", async () => {
  const oldFetch = globalThis.fetch;
  const oldUrl = process.env.UPSTASH_REDIS_REST_URL;
  const oldToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.example";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-only";
  try {
    globalThis.fetch = async () => Response.json({ result: 1 });
    await limitCheckout("test", 2, 60);
    globalThis.fetch = async () => Response.json({ result: 3 });
    await assert.rejects(limitCheckout("test", 2, 60), { status: 429 });
    globalThis.fetch = async () => { throw new Error("offline"); };
    await assert.rejects(limitCheckout("test", 2, 60), { status: 503 });
  } finally {
    globalThis.fetch = oldFetch;
    if (oldUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = oldUrl;
    if (oldToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = oldToken;
  }
});
