import { NextResponse } from "next/server";
import { getStorefrontSearchResults } from "@/lib/storefront-products";
import { CATALOGUE_TAGS } from "@/lib/catalogue-cache";

export async function GET(request) {
  try {
    const data = await getStorefrontSearchResults(request.nextUrl.searchParams.get("q"));
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, max-age=0",
        "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
        "Vercel-Cache-Tag": CATALOGUE_TAGS.join(","),
        "X-Storefront-Cache": data.cache,
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Unable to search products right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
