import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { createSignedUpload } from "@/lib/cloudinary-upload";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    let body;
    try { body = JSON.parse(await request.text()); } catch { return json({ message: "Invalid upload type." }, 400); }
    const pdf = body?.kind === "pdf";
    if (!pdf && body?.kind !== "image") return json({ message: "Choose a supported cover file." }, 400);
    const upload = createSignedUpload(pdf ? "colourpress/files/cover-designs" : "colourpress/images/cover-designs", pdf ? "pdf" : "jpg,jpeg,png,webp");
    if (!upload) return json({ message: "Cloudinary is not configured correctly." }, 503);
    return json({ upload });
  } catch {
    return json({ message: "Unable to prepare the cover upload. Please retry." }, 503);
  }
}
