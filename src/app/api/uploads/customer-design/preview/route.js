import { requireBrowserOrigin, requireOwner, readCheckoutJson, limitCheckout } from "@/lib/checkout-security";
import { createCustomerDesignDownload } from "@/lib/cloudinary-upload";

export async function POST(request) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  try {
    requireBrowserOrigin(request);
    const owner = requireOwner(request);
    const { url } = await readCheckoutJson(request);
    const download = createCustomerDesignDownload(url);
    // Never allow one shopper to read another shopper's original artwork.
    const path = download && decodeURIComponent(new URL(url).pathname);
    if (!path || !new RegExp(`/customer-designs/[a-z0-9-]+/${owner}/[^/]+\\.(pdf|png)$`, "i").test(path)) {
      return Response.json({ message: "Design not found." }, { status: 404, headers });
    }
    await limitCheckout(`design-preview:${owner}`, 60, 3600);
    const response = await fetch(download, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("Download unavailable");
    // Stream with a hard limit instead of trusting the upstream Content-Length.
    const reader = response.body.getReader();
    let size = 0;
    const stream = new ReadableStream({
      async pull(controller) {
        try {
          const { done, value } = await reader.read();
          if (done) { reader.releaseLock(); controller.close(); return; }
          size += value.byteLength;
          if (size > 10 * 1024 * 1024) { await reader.cancel(); reader.releaseLock(); controller.error(new Error("Preview too large")); return; }
          controller.enqueue(value);
        } catch (error) { controller.error(error); }
      },
      async cancel() { await reader.cancel(); reader.releaseLock(); },
    });
    return new Response(stream, { headers: { ...headers, "Content-Type": /\.pdf$/i.test(path) ? "application/pdf" : "image/png" } });
  } catch (error) {
    return Response.json({ message: "Cover preview is temporarily unavailable." }, { status: error.status || 503, headers });
  }
}
