import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import { getProductBySlug } from "@/lib/products";
import { createSignedUpload } from "@/lib/cloudinary-upload";
import Product from "@/models/Product";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const maxBytes = 10 * 1024 * 1024;

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);

  try {
    const body = await request.json();
    const slug = typeof body?.slug === "string" ? body.slug : "";
    const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "";
    const size = Number(body?.size);
    if (!safeSlug.test(slug) || !fileName.toLowerCase().endsWith(".pdf") || !Number.isFinite(size) || size <= 0 || size > maxBytes) {
      return json({ message: "Choose a PDF smaller than 10 MB." }, 400);
    }

    const staticProduct = await getProductBySlug(slug);
    let allowed = Boolean(staticProduct);
    if (!allowed) {
      await connectDB();
      const product = await Product.findOne({ slug, isActive: true }).select("customisation.allowOwnDesign").lean();
      allowed = Boolean(product?.customisation?.allowOwnDesign);
    }
    if (!allowed) return json({ message: "This product does not accept customer cover uploads." }, 404);

    const upload = createSignedUpload(`colourpress/files/customer-designs/${slug}`, "pdf", "raw");
    if (!upload) return json({ message: "Customer design uploads are not configured right now." }, 503);
    return json({ upload });
  } catch {
    return json({ message: "Could not prepare your upload. Please try again." }, 503);
  }
}
