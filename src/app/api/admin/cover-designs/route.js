import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { parseCoverDesignInput } from "@/lib/cover-design-input";
import connectDB from "@/lib/mongodb";
import CoverCollection from "@/models/CoverCollection";
import CoverDesign from "@/models/CoverDesign";
import { normaliseCoverOrder } from "@/config/cover-order";
import { saveCoverOrder } from "@/lib/cover-order";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const coverDesigns = normaliseCoverOrder(await CoverDesign.find().lean());
    return json({ coverDesigns });
  } catch {
    return json({ message: "Unable to load cover designs. Please retry." }, 503);
  }
}

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 24000) return json({ message: "Cover design details are too large." }, 413);
    let body;
    try { body = JSON.parse(await request.text()); } catch { return json({ message: "Invalid cover design details." }, 400); }
    const parsed = parseCoverDesignInput(body);
    if (parsed.error) return json({ message: parsed.error }, 400);
    if (parsed.data.collection && !await CoverCollection.exists({ _id: parsed.data.collection })) return json({ message: "Collection not found." }, 400);
    return json(await saveCoverOrder({ create: parsed.data, order: parsed.data.order }), 201);
  } catch (error) {
    if (error?.status) return json({ message: error.message }, error.status);
    if (error?.code === 11000) return json({ message: "That cover code is already in use." }, 409);
    if (error?.name === "ValidationError" || error?.name === "CastError") return json({ message: "Check the cover design details." }, 400);
    return json({ message: "Unable to save this cover design. Please retry." }, 503);
  }
}
