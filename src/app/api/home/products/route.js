import { getHomeProducts, HOME_SELECTIONS } from "@/lib/home-products";
import { CATALOGUE_TAGS } from "@/lib/catalogue-cache";

export async function GET(request) {
  const selection = request.nextUrl.searchParams.get("selection") || "bestsellers";
  if (!HOME_SELECTIONS.includes(selection)) return Response.json({ message: "Unknown product selection." }, { status: 400 });
  try {
    const data = await getHomeProducts(selection);
    return Response.json({ products: data.products }, { headers: { "Cache-Control": "public, max-age=0", "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600", "Vercel-Cache-Tag": CATALOGUE_TAGS.join(","), "X-Storefront-Cache": data.cache } });
  } catch {
    return Response.json({ message: "Products are temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
