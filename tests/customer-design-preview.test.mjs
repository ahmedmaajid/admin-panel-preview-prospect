import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

const owner = "a".repeat(64);
const mocks = {
  "@/lib/checkout-security": `export function requireBrowserOrigin(r) { if(r.headers.get('origin')!=='https://shop.test') throw Object.assign(new Error(),{status:403}); }
    export function requireOwner(r) {if(!r.headers.get('cookie')) throw Object.assign(new Error(),{status:401});return '${owner}';}
    export async function readCheckoutJson(r) {return r.json()}
    export async function limitCheckout() {}`,
  "@/lib/cloudinary-upload": `export function createCustomerDesignDownload(url) {return typeof url==='string' && url.startsWith('https://res.cloudinary.com/test/raw/upload/') ? 'https://download.test/original' : null;}`,
};
const hook = registerHooks({resolve(specifier, context, next) {
  return mocks[specifier] ? {url:`data:text/javascript,${encodeURIComponent(mocks[specifier])}`,shortCircuit:true} : next(specifier,context);
}});
const { POST } = await import("../src/app/api/uploads/customer-design/preview/route.js");
hook.deregister();
function request(url, headers={}) {
  return new Request("https://shop.test/api/uploads/customer-design/preview",{method:"POST",headers:{origin:"https://shop.test",cookie:"owner","Content-Type":"application/json",...headers},body:JSON.stringify({url})});
}
const url = (who=owner, extension="pdf") => `https://res.cloudinary.com/test/raw/upload/v123/colourpress/files/customer-designs/notebook/${who}/cover.${extension}`;

test("preview requires the current owner's artwork and browser origin before fetching",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=()=>{throw new Error("Must not fetch another customer's file")};
  try {
    assert.equal((await POST(request(url("b".repeat(64))))).status,404);
    assert.equal((await POST(request(url(),{origin:"https://other.test"}))).status,403);
    assert.equal((await POST(request(url(),{cookie:""}))).status,401);
    assert.equal((await POST(request("https://other.test/cover.png"))).status,404);
    assert.equal((await POST(request(url(owner,"jpg")))).status,404);
  } finally {globalThis.fetch=original;}
});

test("owned PDF and PNG previews are served privately without altering orders",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>new Response("original bytes");
  try {
    for(const extension of ["pdf","png"]) {
      const result=await POST(request(url(owner,extension)));
      assert.equal(result.status,200);
      assert.equal(result.headers.get("cache-control"),"private, no-store");
      assert.equal(result.headers.get("content-type"),extension==="pdf"?"application/pdf":"image/png");
      assert.equal(await result.text(),"original bytes");
    }
  } finally {globalThis.fetch=original;}
});

test("oversized original previews are rejected even without Content-Length",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>new Response(new Uint8Array(10*1024*1024+1));
  try {await assert.rejects((await POST(request(url()))).arrayBuffer(),/Preview too large/);} finally {globalThis.fetch=original;}
});
