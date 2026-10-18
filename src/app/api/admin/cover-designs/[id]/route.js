import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import CoverDesign from "@/models/CoverDesign";
import Product from "@/models/Product";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validId = (id) => /^[a-f0-9]{24}$/i.test(id);

export async function DELETE(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid cover design." }, 400);
    if (await Product.exists({ "customisation.coverDesigns": id })) {
      return json({ message: "This cover is still assigned to a product. Remove it from the product before deleting it." }, 409);
    }
    const coverDesign = await CoverDesign.findByIdAndDelete(id);
    if (!coverDesign) return json({ message: "Cover design not found." }, 404);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch {
    return json({ message: "Unable to remove this cover design. Please retry." }, 503);
  }
}
