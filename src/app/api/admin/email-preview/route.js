import { requireActiveAdmin } from "@/lib/admin-request";
import connectDB from "@/lib/mongodb";
import CoverDesign from "@/models/CoverDesign";
import { orderEmail } from "@/lib/email/templates";
import { previewOrder } from "@/lib/email/preview-order";

export async function GET(request) {
  if (!await requireActiveAdmin(request)) return Response.json({ message: "Please sign in to preview emails." }, { status: 401 });
  const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };
  try {
    const kind = new URL(request.url).searchParams.get("kind") || "placed";
    if (!["placed", "paid", "processing", "shipped", "delivered", "cancelled", "admin_placed", "admin_paid", "admin_review"].includes(kind)) return Response.json({ message: "Unknown email preview." }, { status: 400, headers });
    let covers = [];
    try {
      await connectDB();
      covers = await CoverDesign.find({ isActive: true }).sort({ order: 1, name: 1 }).limit(2).select("name image mockup").lean();
    } catch { /* Public sample artwork keeps the preview available offline. */ }
    const order = previewOrder(covers);
    if (kind === "paid" || kind === "admin_paid") order.paymentStatus = "paid";
    const local = process.env.NODE_ENV === "development" && ["localhost", "127.0.0.1"].includes(new URL(request.url).hostname);
    const email = await orderEmail(order, { kind, reason: kind === "cancelled" ? "Cancelled at your request. Please contact our team about payment arrangements." : "" }, local ? { assetsBase: new URL(request.url).origin } : {});
    return new Response(email.html, { headers: { ...headers, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; img-src 'self' https:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'" } });
  } catch {
    return Response.json({ message: "The email preview is unavailable. Please try again." }, { status: 503, headers });
  }
}
