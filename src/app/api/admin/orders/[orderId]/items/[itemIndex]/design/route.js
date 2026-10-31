import { requireActiveAdmin } from "@/lib/admin-request";
import { createCustomerDesignDownload } from "@/lib/cloudinary-upload";
import Order from "@/models/Order";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const error = (message, status) => Response.json({ message }, { status, headers });

export async function GET(request, { params }) {
  let stage = "authentication";
  try {
    if (!await requireActiveAdmin(request)) return error("Please sign in again.", 401);
    const { orderId, itemIndex } = await params;
    if (!/^[a-z0-9-]{1,64}$/i.test(orderId) || !/^\d{1,2}$/.test(itemIndex)) return error("Invalid order item.", 400);
    const index = Number(itemIndex);
    if (index > 49) return error("Invalid order item.", 400);
    stage = "order lookup";
    const order = await Order.findOne({ orderId }).select("items.ownDesignUrl items.designFileName").lean();
    const item = order?.items?.[index];
    if (!item?.ownDesignUrl) return error("This order item has no uploaded design.", 404);
    stage = "download signing";
    const downloadUrl = createCustomerDesignDownload(item.ownDesignUrl);
    if (!downloadUrl) return error("The stored design could not be located. Please contact support.", 503);

    stage = "Cloudinary download";
    const upstream = await fetch(downloadUrl, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000) });
    if (!upstream.ok || !upstream.body) return error("The design is temporarily unavailable. Please try again.", 502);
    const isPng = item.ownDesignUrl.toLowerCase().endsWith(".png");
    const originalName = item.designFileName || `customer-design.${isPng ? "png" : "pdf"}`;
    const filename = originalName.replace(/[^a-z0-9._ -]/gi, "_").slice(0, 120);
    return new Response(upstream.body, {
      headers: { ...headers, "Content-Type": isPng ? "image/png" : "application/pdf", "Content-Disposition": `inline; filename="${filename}"` },
    });
  } catch (cause) {
    // Never log the signed URL or credentials contained in an upstream request.
    console.error(`Order design delivery failed during ${stage}: ${cause?.name || typeof cause} (${cause?.cause?.code || cause?.code || "unknown"})`);
    return error("Could not open the design. Please try again.", 503);
  }
}
