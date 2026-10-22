const MAX_PDF_BYTES = 10 * 1024 * 1024;

export async function uploadCustomerDesign(file, productSlug) {
  if (!(file instanceof File) || file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Choose a PDF file.");
  }
  if (!file.size || file.size > MAX_PDF_BYTES) throw new Error("The PDF must be smaller than 10 MB.");

  const session = await fetch("/api/checkout/session", { method: "POST" });
  if (!session.ok) throw new Error("Uploads are temporarily unavailable. Please try again shortly.");
  const signedResponse = await fetch("/api/uploads/customer-design", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slug: productSlug, fileName: file.name, size: file.size }),
  });
  const signedData = await signedResponse.json().catch(() => null);
  if (!signedResponse.ok || !signedData?.upload) throw new Error(signedData?.message || "Could not prepare your upload.");

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signedData.upload.apiKey);
  form.append("timestamp", signedData.upload.timestamp);
  form.append("folder", signedData.upload.folder);
  form.append("allowed_formats", signedData.upload.allowedFormats);
  form.append("signature", signedData.upload.signature);

  const response = await fetch(signedData.upload.url, { method: "POST", body: form });
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.secure_url !== "string" || typeof result?.public_id !== "string") {
    throw new Error("The PDF could not be uploaded. Please try again.");
  }
  return { name: file.name, url: result.secure_url, publicId: result.public_id };
}
