import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import CacheInvalidation from "@/models/CacheInvalidation";
import { retryCatalogueCache } from "@/lib/catalogue-cache";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  if (!isSameOrigin(request) || !await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
  try {
    const body = await request.json().catch(() => ({}));
    await connectDB();
    const now = new Date();
    const requestedEventId = typeof body.eventId === "string" && body.eventId ? body.eventId : null;
    const eligibility = requestedEventId
      ? { eventId: requestedEventId }
      : { nextAttemptAt: { $lte: now } };
    const record = await CacheInvalidation.findOneAndUpdate(
      { ...eligibility, status: { $in: ["pending", "failed"] }, $or: [{ leaseUntil: null }, { leaseUntil: { $lte: now } }] },
      { $set: { status: "processing", leaseUntil: new Date(Date.now() + 30_000) } },
      { sort: { nextAttemptAt: 1, createdAt: 1 }, returnDocument: "after" },
    ).lean();
    if (!record) return json({ status: "empty", message: "There are no pending cache refreshes." });
    return json(await retryCatalogueCache(record));
  } catch (error) {
    console.error("catalogue.cache_invalidation_retry_endpoint_failed", { error: String(error?.message || error) });
    return json({ message: "Unable to retry cache refresh. Please try again." }, 503);
  }
}
