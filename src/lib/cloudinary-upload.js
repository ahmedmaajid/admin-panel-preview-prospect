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

export async function customerDesignExists(assetUrl) {
  const configured = cloudinaryConfig();
  if (!configured) throw new Error("Cloudinary not configured");
  const asset = new URL(assetUrl);
  const prefix = `/${configured.cloudName}/raw/upload/`;
  if (asset.host !== "res.cloudinary.com" || !asset.pathname.startsWith(prefix)) return false;
  const publicId = decodeURIComponent(asset.pathname.slice(prefix.length).replace(/^v\d+\//, ""));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(configured.cloudName)}/resources/raw/upload/${encodeURIComponent(publicId)}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${configured.apiKey}:${configured.apiSecret}`).toString("base64")}` },
    cache: "no-store", signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404) return false;
  if (!response.ok) throw new Error("Upload verification unavailable");
  const data = await response.json();
  return data.public_id === publicId && data.resource_type === "raw" && data.bytes > 0 && data.bytes <= 10 * 1024 * 1024;
}

export function createSignedUpload(folder, allowedFormats, resourceType = "image") {
  if (!["image", "raw"].includes(resourceType)) return null;
  const configured = cloudinaryConfig();
  if (!configured) return null;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHash("sha1").update(`allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}${configured.apiSecret}`).digest("hex");
  return { url: `https://api.cloudinary.com/v1_1/${encodeURIComponent(configured.cloudName)}/${resourceType}/upload`, apiKey: configured.apiKey, timestamp, folder, allowedFormats, signature };
}

// Retrieve a customer PDF through Cloudinary's authenticated download API.
// The public CDN may deny PDF delivery even when the upload succeeded.
export function createCustomerDesignDownload(assetUrl) {
  const configured = cloudinaryConfig();
  if (!configured) return null;
  try {
    const asset = new URL(assetUrl);
    if (asset.protocol !== "https:" || asset.host !== "res.cloudinary.com") return null;
    const prefix = `/${configured.cloudName}/raw/upload/`;
    if (!asset.pathname.startsWith(prefix)) return null;
    const publicId = decodeURIComponent(asset.pathname.slice(prefix.length).replace(/^v\d+\//, ""));
    if (!/^colourpress\/files\/customer-designs\/[a-z0-9]+(?:-[a-z0-9]+)*\/(?:[a-f0-9]{64}\/)?[^/]+\.(pdf|png)$/i.test(publicId)) return null;

    const timestamp = Math.floor(Date.now() / 1000);
    const parameters = { attachment: "false", expires_at: String(timestamp + 120), public_id: publicId, timestamp: String(timestamp), type: "upload" };
    const toSign = Object.keys(parameters).sort().map((key) => `${key}=${parameters[key]}`).join("&");
    const signature = createHash("sha1").update(toSign + configured.apiSecret).digest("hex");
    const query = new URLSearchParams({ ...parameters, api_key: configured.apiKey, signature });
    return `https://api.cloudinary.com/v1_1/${encodeURIComponent(configured.cloudName)}/raw/download?${query}`;
  } catch { return null; }
}
