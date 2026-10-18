import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import Product from "@/models/Product";
import { invalidateStorefrontProducts } from "@/lib/redis-cache";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validId = (id) => /^[a-f0-9]{24}$/i.test(id);

export async function DELETE(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);

  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid product." }, 400);
    const product = await Product.findByIdAndDelete(id);
    if (!product) return json({ message: "Product not found." }, 404);
    await invalidateStorefrontProducts();
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch {
    return json({ message: "Unable to remove this product. Please retry." }, 503);
  }
}
