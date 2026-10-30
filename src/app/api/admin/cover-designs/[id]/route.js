import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import CoverDesign from "@/models/CoverDesign";
import Product from "@/models/Product";
import CoverCollection from "@/models/CoverCollection";
import { saveCoverOrder } from "@/lib/cover-order";
import { parseCentreLetterPreview } from "@/lib/cover-design-input";
import { isTriumphCardDesign } from "@/lib/triumph-card";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validId = (id) => /^[a-f0-9]{24}$/i.test(id);

export async function PATCH(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid cover." }, 400);
    const raw = await request.text();
    if (raw.length > 1000) return json({ message: "Details too large." }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ message: "Invalid cover details." }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ message: "Invalid cover details." }, 400);
    if (Object.hasOwn(body, "name") || Object.hasOwn(body, "description") || Object.hasOwn(body, "centreLetterEnabled") || Object.hasOwn(body, "centreLetterPreview")) {
      const changes = {};
      if (Object.hasOwn(body, "name")) {
        if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100) return json({ message: "Enter a cover name up to 100 characters." }, 400);
        changes.name = body.name.trim();
      }
      if (Object.hasOwn(body, "description")) {
        if (typeof body.description !== "string" || body.description.trim().length > 300) return json({ message: "Keep the description within 300 characters." }, 400);
        changes.description = body.description.trim();
      }
      if (Object.hasOwn(body, "centreLetterEnabled")) {
        if (typeof body.centreLetterEnabled !== "boolean") return json({ message: "Choose a valid centre-letter setting." }, 400);
        changes.centreLetterEnabled = body.centreLetterEnabled;
      }
      if (Object.hasOwn(body, "centreLetterPreview")) {
        const parsed = parseCentreLetterPreview(body.centreLetterPreview);
        if (parsed.error) return json({ message: parsed.error }, 400);
        changes.centreLetterPreview = parsed.value;
      }
      if (changes.centreLetterEnabled === true) {
        const current = await CoverDesign.findById(id).select("name code centreLetterPreview").lean();
        if (!current) return json({ message: "Cover not found." }, 404);
        if (!changes.centreLetterPreview?.url && !current.centreLetterPreview?.url && !isTriumphCardDesign({ ...current, ...changes })) return json({ message: "Upload blank cover artwork before enabling the centre letter." }, 400);
      }
      const coverDesign = await CoverDesign.findByIdAndUpdate(id, changes, { new: true, runValidators: true }).lean();
      return coverDesign ? json({ coverDesign }) : json({ message: "Cover not found." }, 404);
    }
    if (Object.hasOwn(body, "order")) {
      if (!Number.isSafeInteger(body.order) || body.order < 1) return json({ message: "Choose an available display position." }, 400);
      try { return json(await saveCoverOrder({ id, order: body.order })); }
      catch (error) { if (error.status) return json({ message: error.message }, error.status); throw error; }
    }
    if (!Object.hasOwn(body, "collection")) return json({ message: "Choose a collection or display position." }, 400);
    const collection = body.collection || null;
    if (collection && (typeof collection !== "string" || !validId(collection) || !await CoverCollection.exists({ _id: collection }))) return json({ message: "Choose a valid collection." }, 400);
    const coverDesign = await CoverDesign.findByIdAndUpdate(id, { collection }, { new: true, runValidators: true }).lean();
    if (!coverDesign) return json({ message: "Cover not found." }, 404);
    return json({ coverDesign });
  } catch { return json({ message: "Unable to update cover." }, 503); }
}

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
