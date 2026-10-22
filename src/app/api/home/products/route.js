import { getHomeProducts, HOME_SELECTIONS } from "@/lib/home-products";

export async function GET(request) {
  const selection = request.nextUrl.searchParams.get("selection") || "bestsellers";
  if (!HOME_SELECTIONS.includes(selection)) return Response.json({ message: "Unknown product selection." }, { status: 400 });
  try {
    const data = await getHomeProducts(selection);
    return Response.json({ products: data.products }, { headers: { "Cache-Control": "no-store", "X-Storefront-Cache": data.cache } });
  } catch {
    return Response.json({ message: "Products are temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
