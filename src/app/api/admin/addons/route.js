import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseAddOnInput } from "@/lib/addon-input";
import connectDB from "@/lib/mongodb";
import AddOn from "@/models/AddOn";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const addOns = await AddOn.find().sort({ order: 1, name: 1 }).lean();
    return json({ addOns });
  } catch {
    return json({ message: "Unable to load add-ons. Please retry." }, 503);
  }
}

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 16000) return json({ message: "Add-on details are too large." }, 413);
    let body;
    try { body = JSON.parse(await request.text()); } catch { return json({ message: "Invalid add-on details." }, 400); }
    const parsed = parseAddOnInput(body);
    if (parsed.error) return json({ message: parsed.error }, 400);
    const addOn = await AddOn.create(parsed.data);
    return json({ addOn: addOn.toObject() }, 201);
  } catch (error) {
    if (error.code === 11000) return json({ message: "That add-on slug is already in use." }, 409);
    if (error.name === "ValidationError" || error.name === "CastError") return json({ message: "Check the add-on details." }, 400);
    return json({ message: "Unable to save this add-on. Please retry." }, 503);
  }
}
