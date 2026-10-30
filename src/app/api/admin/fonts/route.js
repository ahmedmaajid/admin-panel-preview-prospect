import { randomUUID } from "crypto";
import { requireActiveAdmin, isSameOrigin } from "@/lib/admin-request";
import { getPersonalisationFonts, updateFontCatalogue } from "@/lib/font-catalogue";
import { createSignedUpload } from "@/lib/cloudinary-upload";
import { fontFileError } from "@/config/fonts";

const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    return json({ fonts: await getPersonalisationFonts(false) });
  } catch { return json({ message: "Unable to load fonts." }, 503); }
}

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    if (Number(request.headers.get("content-length")) > 5 * 1024 * 1024 + 16000) return json({ message: "Font files must be at most 5 MB." }, 413);
    const form = await request.formData();
    const name = String(form.get("name") || "").trim();
    const order = Number(form.get("order"));
    const file = form.get("file");
    if (!name || name.length > 80 || /[\u0000-\u001f]/.test(name) || !Number.isSafeInteger(order) || order < 1 || order > 10000) return json({ message: "Enter a name and valid display order." }, 400);
    if (!file || typeof file.arrayBuffer !== "function" || file.size > 5 * 1024 * 1024) return json({ message: "Choose a font file up to 5 MB." }, 400);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const error = fontFileError(bytes, file.name);
    if (error) return json({ message: error }, 400);
    const signature = String.fromCharCode(...bytes.subarray(0, 4));
    const uploadFilename = signature === "OTTO" && file.name.toLowerCase().endsWith(".ttf")
      ? `${file.name.slice(0, -4)}.otf`
      : file.name;
    if ((await getPersonalisationFonts(false)).some(font => font.name.toLowerCase() === name.toLowerCase())) return json({ message: "Use a distinct font name, including its weight if needed." }, 409);
    const upload = createSignedUpload("colourpress/files/fonts", "otf,ttf,woff,woff2", "raw");
    if (!upload) return json({ message: "Font storage is not configured." }, 503);
    const payload = new FormData();
    payload.set("file", new Blob([bytes]), uploadFilename);
    for (const [key, value] of Object.entries({ api_key: upload.apiKey, timestamp: upload.timestamp, folder: upload.folder, allowed_formats: upload.allowedFormats, signature: upload.signature })) payload.set(key, value);
    const response = await fetch(upload.url, { method: "POST", body: payload, signal: AbortSignal.timeout(30000) });
    const asset = await response.json();
    if (!response.ok || !asset.secure_url || !asset.public_id || asset.resource_type !== "raw") return json({ message: "Font upload failed. Please retry." }, 502);
    await updateFontCatalogue({ type: "create", order, font: { fontId: `font-${randomUUID()}`, name, fileUrl: asset.secure_url, publicId: asset.public_id, originalFilename: file.name, order, isActive: true } });
    return json({ fonts: await getPersonalisationFonts(false) }, 201);
  } catch { return json({ message: "Unable to save font. Please retry." }, 503); }
}

export async function PATCH(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const raw = await request.text();
    if (raw.length > 1024) return json({ message: "Invalid font settings." }, 400);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ message: "Invalid font settings." }, 400); }
    if (!body || typeof body.id !== "string" || body.id.length > 100 || typeof body.isActive !== "boolean" || !Number.isSafeInteger(body.order) || body.order < 1 || body.order > 10000) return json({ message: "Check font visibility and display order." }, 400);
    await updateFontCatalogue({ type: "update", id: body.id, order: body.order, isActive: body.isActive });
    return json({ fonts: await getPersonalisationFonts(false) });
  } catch (error) { return json({ message: error.status ? error.message : "Unable to update font." }, error.status || 503); }
}

// Retain the production file and stable ID for orders that already reference it.
export async function DELETE(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const raw = await request.text();
    if (raw.length > 1024) return json({ message: "Invalid font." }, 400);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ message: "Invalid font." }, 400); }
    if (!body || typeof body.id !== "string" || body.id.length > 100) return json({ message: "Invalid font." }, 400);
    await updateFontCatalogue({ type: "delete", id: body.id });
    return json({ fonts: await getPersonalisationFonts(false) });
  } catch (error) { return json({ message: error.status ? error.message : "Unable to delete font. Please retry." }, error.status || 503); }
}
