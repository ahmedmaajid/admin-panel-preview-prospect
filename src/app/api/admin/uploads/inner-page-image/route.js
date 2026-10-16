import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { createSignedImageUpload } from "@/lib/cloudinary-upload";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const upload = createSignedImageUpload("colourpress/images/products/inner-pages");
    if (!upload) return json({ message: "Cloudinary is not configured correctly." }, 503);
    return json({ upload });
  } catch {
    return json({ message: "Unable to prepare the image upload. Please retry." }, 503);
  }
}
