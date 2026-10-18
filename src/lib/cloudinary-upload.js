import { createHash } from "crypto";

function cloudinaryConfig() {
  try {
    const configuredValue = process.env.CLOUDINARY_URI?.trim() || "";
    const uri = new URL(configuredValue.startsWith("CLOUDINARY_URL=") ? configuredValue.slice("CLOUDINARY_URL=".length) : configuredValue);
    if (uri.protocol !== "cloudinary:" || !uri.hostname || !uri.username || !uri.password) return null;
    return { cloudName: uri.hostname, apiKey: decodeURIComponent(uri.username), apiSecret: decodeURIComponent(uri.password) };
  } catch {
    return null;
  }
}

export function createSignedImageUpload(folder) {
  return createSignedUpload(folder, "jpg,jpeg,png,webp");
}

export function createSignedUpload(folder, allowedFormats) {
  const configured = cloudinaryConfig();
  if (!configured) return null;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHash("sha1").update(`allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}${configured.apiSecret}`).digest("hex");
  return { url: `https://api.cloudinary.com/v1_1/${encodeURIComponent(configured.cloudName)}/image/upload`, apiKey: configured.apiKey, timestamp, folder, allowedFormats, signature };
}
