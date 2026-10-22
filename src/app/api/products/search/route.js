import { NextResponse } from "next/server";
import { getStorefrontSearchResults } from "@/lib/storefront-products";

export async function GET(request) {
  try {
    const data = await getStorefrontSearchResults(request.nextUrl.searchParams.get("q"));
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=300",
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
