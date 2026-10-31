import { NextResponse } from "next/server";
import { requireBrowserOrigin, requireOwner, readCheckoutJson, limitCheckout, requestNetwork } from "@/lib/checkout-security";
import connectDB from "@/lib/mongodb";
import { createSignedUpload } from "@/lib/cloudinary-upload";
import Product from "@/models/Product";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const maxBytes = 10 * 1024 * 1024;

export async function POST(request) {
  try {
    requireBrowserOrigin(request);
    const owner = requireOwner(request);
    await limitCheckout(`upload:${owner}`, 10, 3600);
    await limitCheckout(`upload-network:${requestNetwork(request)}`, 50, 3600);
    const body = await readCheckoutJson(request);
    const slug = typeof body?.slug === "string" ? body.slug : "";
    const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "";
    const size = Number(body?.size);
    const extension = fileName.toLowerCase().match(/\.(pdf|png)$/)?.[1];
    if (!safeSlug.test(slug) || !extension || !Number.isFinite(size) || size <= 0 || size > maxBytes) {
      return json({ message: "Choose a PDF or PNG smaller than 10 MB." }, 400);
    }

    await connectDB();
    const product = await Product.findOne({ slug, isActive: true }).select("customisation.allowOwnDesign").lean();
    const allowed = Boolean(product?.customisation?.allowOwnDesign);
    if (!allowed) return json({ message: "This product does not accept customer cover uploads." }, 404);

    const upload = createSignedUpload(`colourpress/files/customer-designs/${slug}/${owner}`, extension, "raw");
    if (!upload) return json({ message: "Customer design uploads are not configured right now." }, 503);
    return json({ upload });
  } catch (error) {
    return json({ message: error.status ? error.message : "Could not prepare your upload. Please try again." }, error.status || 503);
  }
}
