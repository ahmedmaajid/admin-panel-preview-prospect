import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseAddOnInput } from "@/lib/addon-input";
import connectDB from "@/lib/mongodb";
import AddOn from "@/models/AddOn";
import Product from "@/models/Product";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const validId = (id) => /^[a-f0-9]{24}$/i.test(id);

export async function PATCH(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid add-on." }, 400);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 16000) return json({ message: "Add-on details are too large." }, 413);
    let body;
    try { body = JSON.parse(await request.text()); } catch { return json({ message: "Invalid add-on details." }, 400); }
    const parsed = parseAddOnInput(body);
    if (parsed.error) return json({ message: parsed.error }, 400);
    const update = { $set: parsed.data, $unset: { maxPrice: "", confirmOnWhatsApp: "" } };
    const addOn = await AddOn.findByIdAndUpdate(id, update, { new: true, runValidators: true }).lean();
    if (!addOn) return json({ message: "Add-on not found." }, 404);
    return json({ addOn });
  } catch (error) {
    if (error.code === 11000) return json({ message: "That add-on slug is already in use." }, 409);
    if (error.name === "ValidationError" || error.name === "CastError") return json({ message: "Check the add-on details." }, 400);
    return json({ message: "Unable to update this add-on. Please retry." }, 503);
  }
}

export async function DELETE(request, context) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const { id } = await context.params;
    if (!validId(id)) return json({ message: "Invalid add-on." }, 400);
    if (await Product.exists({ addOns: id })) return json({ message: "This add-on is still used by a product. Set it to inactive instead of deleting it." }, 409);
    const addOn = await AddOn.findByIdAndDelete(id);
    if (!addOn) return json({ message: "Add-on not found." }, 404);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch {
    return json({ message: "Unable to remove this add-on. Please retry." }, 503);
  }
}
