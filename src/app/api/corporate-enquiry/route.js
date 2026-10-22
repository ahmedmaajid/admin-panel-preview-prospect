import { quote } from "@/data/corporate";
import { boundedText, limitCheckout, requestNetwork, requireBrowserOrigin } from "@/lib/checkout-security";
import { CheckoutError } from "@/lib/payment-core";

export async function POST(request) {
  try {
    requireBrowserOrigin(request);
    await limitCheckout(`corporate-enquiry:${requestNetwork(request)}`, 5, 3600);
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new CheckoutError("Invalid request.", 415);
    let data;
    try { data = JSON.parse(await boundedText(request, 8192)); } catch (error) {
      if (error instanceof CheckoutError) throw error;
      throw new CheckoutError("Invalid request.");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new CheckoutError("Invalid request.");
    const fields = { name: 120, company: 120, contact: 160, quantity: 20, date: 10, message: 2000 };
    const clean = {};
    for (const [key, max] of Object.entries(fields)) {
      const value = data[key] ?? "";
      if (typeof value !== "string" || value.length > max) throw new CheckoutError("Please check your enquiry details and try again.");
      clean[key] = value.trim();
    }
    if (!clean.name || !clean.contact) throw new CheckoutError("Please add your name and a phone number or email.");
    if (!Array.isArray(data.products) || data.products.length > quote.products.length || data.products.some((p) => typeof p !== "string" || !quote.products.includes(p))) throw new CheckoutError("Please check the selected products.");
    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || !process.env.ORDER_NOTIFICATION_EMAIL) throw new CheckoutError("Enquiries are temporarily unavailable. Please contact us on WhatsApp.", 503);
    const lines = ["New corporate enquiry", "", `Name: ${clean.name}`, `Company: ${clean.company || "Not provided"}`, `Contact: ${clean.contact}`, `Products: ${data.products.join(", ") || "Not specified"}`, `Quantity: ${clean.quantity || "Not specified"}`, `Needed by: ${clean.date || "Not specified"}`, "", "Message:", clean.message || "Not provided"];
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [process.env.ORDER_NOTIFICATION_EMAIL], subject: "New corporate enquiry", text: lines.join("\n") }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Email provider rejected enquiry");
    return Response.json({ ok: true });
  } catch (error) {
    if (!(error instanceof CheckoutError)) console.error("corporate.enquiry.failed", { name: error.name });
    return Response.json({ message: error instanceof CheckoutError ? error.message : "We could not send your enquiry. Please try again or contact us on WhatsApp." }, { status: error instanceof CheckoutError ? error.status : 503 });
  }
}
