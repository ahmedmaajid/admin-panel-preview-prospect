import { NextResponse } from "next/server";

const encoder = new TextEncoder();

function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

async function validSession(token) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32 || typeof token !== "string") return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  try {
    const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const validSignature = await crypto.subtle.verify("HMAC", key, base64UrlToBytes(signature), encoder.encode(payload));
    const data = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload)));
    return validSignature && typeof data?.sub === "string" && Number.isInteger(data?.exp) && data.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}

export async function proxy(request) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/admin/login" || pathname === "/api/admin/login") return NextResponse.next();
  if (await validSession(request.cookies.get("admin_session")?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/admin/")) return NextResponse.json({ message: "Please sign in again." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const url = new URL("/admin/login", request.url);
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
