import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import CoverCollection from "@/models/CoverCollection";
import CoverDesign from "@/models/CoverDesign";

const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
async function handle(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  try {
    await connectDB();
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);
    if (request.method !== "GET") {
      const raw = await request.text();
      if (raw.length > 2000) return json({ message: "Collection details too large." }, 413);
      let body;
      try { body = JSON.parse(raw); } catch { return json({ message: "Invalid collection details." }, 400); }
      if (request.method !== "POST" && !/^[a-f0-9]{24}$/i.test(body.id || "")) return json({ message: "Invalid collection." }, 400);
      if (request.method === "DELETE") {
        // Keep assigned collections intact; move their covers before removing them.
        if (await CoverDesign.exists({ collection: body.id })) return json({ message: "Move this collection’s covers to another collection or No collection first." }, 409);
        if (!await CoverCollection.findByIdAndDelete(body.id)) return json({ message: "Collection not found." }, 404);
      } else {
        const name = typeof body.name === "string" ? body.name.trim().normalize("NFC") : "";
        if (!name || name.length > 100) return json({ message: "Enter a collection name within 100 characters." }, 400);
        const data = { name, key: name.toLowerCase() };
        if (request.method === "POST") await CoverCollection.create(data);
        else if (!await CoverCollection.findByIdAndUpdate(body.id, data, { runValidators: true })) return json({ message: "Collection not found." }, 404);
      }
    }
    return json({ collections: await CoverCollection.find().sort({ name: 1 }).lean() });
  } catch (error) {
    if (error?.code === 11000) return json({ message: "That collection already exists." }, 409);
    return json({ message: "Unable to save collections. Please retry." }, 503);
  }
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
