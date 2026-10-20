import { NextResponse } from "next/server";
import { getStorefrontProducts } from "@/lib/storefront-products";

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
        "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
        "X-Storefront-Cache": data.cache,
      },
    });
  } catch {
    return NextResponse.json({ message: "Unable to load products right now." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

