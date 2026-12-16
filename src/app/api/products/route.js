import { NextResponse } from "next/server";
import { getStorefrontProducts } from "@/lib/storefront-products";
import { CATALOGUE_TAGS } from "@/lib/catalogue-cache";

export const instant = false;

export async function GET(request) {
  try {
    const params = request.nextUrl.searchParams;
    const data = await getStorefrontProducts({
      page: params.get("page"),
      limit: params.get("limit"),
      sort: params.get("sort"),
      query: params.get("q"),
      category: params.get("category"),
      layout: params.get("layout"),
      cover: params.get("cover"),
      binding: params.get("binding"),
      pages: params.get("pages"),
      colour: params.get("colour"),
      price: params.get("price"),
      personal: params.get("personal"),
    });
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, max-age=0",
        "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
        "Vercel-Cache-Tag": CATALOGUE_TAGS.join(","),
        "X-Storefront-Cache": data.cache,
      },
    });
  } catch {
    return NextResponse.json({ message: "Unable to load products right now." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

