const MAX_DESIGN_BYTES = 10 * 1024 * 1024;
// Only an in-memory shortcut. Originals remain the saved production files.
const recentFiles = new Map();
export const customerDesignFile = (url) => recentFiles.get(url);
const designType = (file) => file.name.toLowerCase().endsWith(".pdf") && file.type === "application/pdf" ? "PDF" : file.name.toLowerCase().endsWith(".png") && file.type === "image/png" ? "PNG" : "";

export async function uploadCustomerDesign(file, productSlug) {
  if (!(file instanceof File) || !designType(file)) throw new Error("Choose a PDF or high-resolution PNG file.");
  if (!file.size || file.size > MAX_DESIGN_BYTES) throw new Error("The file must be smaller than 10 MB.");
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const valid = designType(file) === "PDF" ? [37, 80, 68, 70, 45].every((byte, index) => bytes[index] === byte) : [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
  if (!valid) throw new Error("This file does not appear to be a valid PDF or PNG.");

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
    throw new Error("The design could not be uploaded. Please try again.");
  }
  recentFiles.set(result.secure_url, file);
  if (recentFiles.size > 3) recentFiles.delete(recentFiles.keys().next().value);
  return { name: file.name, url: result.secure_url, publicId: result.public_id };
}
