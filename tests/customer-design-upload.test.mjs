import assert from "node:assert/strict";
import { test } from "node:test";
import { uploadCustomerDesign } from "../src/lib/customer-design-upload.js";

const pdf = new Uint8Array([37, 80, 68, 70, 45, 49]);
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0]);

test("customer cover uploads accept genuine PDF and PNG files", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url === "/api/checkout/session") return { ok: true };
    if (url === "/api/uploads/customer-design") return { ok: true, json: async () => ({ upload: { url: "https://example.test/upload", apiKey: "key", timestamp: "1", folder: "folder", allowedFormats: "png", signature: "signature" } }) };
    return { ok: true, json: async () => ({ secure_url: "https://example.test/design.png", public_id: "design.png" }) };
  };
  try {
    for (const [name, type, bytes] of [["cover.pdf", "application/pdf", pdf], ["cover.png", "image/png", png]]) {
      const result = await uploadCustomerDesign(new File([bytes], name, { type }), "daily-planner");
      assert.equal(result.name, name);
      assert.equal(JSON.parse(calls.at(-2).options.body).fileName, name);
    }
  } finally { globalThis.fetch = originalFetch; }
});

test("customer cover uploads reject JPEG and disguised files before requesting a session", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => { throw new Error("Unexpected request"); };
  try {
    await assert.rejects(uploadCustomerDesign(new File([png], "cover.jpg", { type: "image/jpeg" }), "daily-planner"), /PDF or high-resolution PNG/);
    await assert.rejects(uploadCustomerDesign(new File([pdf], "cover.png", { type: "image/png" }), "daily-planner"), /valid PDF or PNG/);
    await assert.rejects(uploadCustomerDesign(new File([png], "cover.pdf", { type: "application/pdf" }), "daily-planner"), /valid PDF or PNG/);
  } finally { globalThis.fetch = originalFetch; }
});
