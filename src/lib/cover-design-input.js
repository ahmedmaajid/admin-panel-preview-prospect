import { isTriumphCardDesign } from "./triumph-card.js";

const codePattern = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
const hexPattern = /^#[0-9a-f]{6}$/i;

function cloudinaryAsset(value, folders, label, required = false) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return required ? { error: `${label} is required.` } : { value: { url: "", publicId: "" } };
  }
  const url = typeof value.url === "string" ? value.url.trim() : "";
  const publicId = typeof value.publicId === "string" ? value.publicId.trim() : "";
  if (!url && !publicId && !required) return { value: { url: "", publicId: "" } };
  try {
    const parsed = new URL(url);
    const allowedFolders = Array.isArray(folders) ? folders : [folders];
    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com" || !allowedFolders.some((folder) => publicId.startsWith(`${folder}/`))) throw new Error();
  } catch {
    return { error: `Choose a valid uploaded ${label.toLowerCase()}.` };
  }
  return { value: { url, publicId } };
}

export function parseCentreLetterPreview(value) {
  return cloudinaryAsset(value, "colourpress/images/cover-designs", "Blank centre-letter cover");
}

export function parseCoverDesignInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Invalid cover design details." };
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const collection = body.collection || null;
  if (collection !== null && (typeof collection !== "string" || !/^[a-f0-9]{24}$/i.test(collection))) return { error: "Choose a valid collection." };
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const priceAdd = Number(body.priceAdd);
  const order = Number(body.order);
  const image = cloudinaryAsset(body.image, ["colourpress/images/cover-designs", "colourpress/files/cover-designs"], "Cover preview", true);
  const sourceFile = cloudinaryAsset(body.sourceFile, "colourpress/files/cover-designs", "Print PDF");
  const centreLetterPreview = parseCentreLetterPreview(body.centreLetterPreview);

  if (!name || name.length > 100) return { error: "Enter a cover name of 100 characters or fewer." };
  if (code && (code.length > 30 || !codePattern.test(code))) return { error: "Use uppercase letters, numbers and hyphens for the cover code." };
  if (description.length > 300) return { error: "Keep the description within 300 characters." };
  if (!Number.isSafeInteger(priceAdd) || priceAdd < 0 || priceAdd > 10000000) return { error: "Additional price must be a whole number of zero or more." };
  if (!Number.isSafeInteger(order) || order < 0 || order > 2147483647) return { error: "Display order must be a whole number of zero or more." };
  if (image.error) return image;
  if (sourceFile.error) return sourceFile;
  if (centreLetterPreview.error) return centreLetterPreview;
  if (typeof body.centreLetterEnabled !== "boolean") return { error: "Choose whether this cover uses a centre letter." };
  if (body.centreLetterEnabled && !centreLetterPreview.value.url && !isTriumphCardDesign({ name, code })) return { error: "Upload blank cover artwork before enabling the centre letter." };
  if (typeof body.isActive !== "boolean" || typeof body.allowsColour !== "boolean") return { error: "Choose valid cover settings." };
  const colours = Array.isArray(body.colours) ? body.colours : [];
  if (colours.length > 20) return { error: "Add no more than 20 cover colours." };
  const cleanedColours = [];
  for (const colour of colours) {
    const colourName = typeof colour?.name === "string" ? colour.name.trim() : "";
    const hex = typeof colour?.hex === "string" ? colour.hex.trim().toLowerCase() : "";
    if (!colourName || colourName.length > 50 || !hexPattern.test(hex)) return { error: "Each cover colour needs a name and a six-digit hex value." };
    cleanedColours.push({ name: colourName, hex });
  }

  return { data: {
    name, collection, ...(code ? { code } : {}), description,
    image: image.value,
    sourceFile: { ...sourceFile.value, format: sourceFile.value.url ? "pdf" : "" },
    centreLetterEnabled: body.centreLetterEnabled,
    centreLetterPreview: centreLetterPreview.value,
    thumbnail: image.value.url,
    priceAdd, order,
    allowsColour: body.allowsColour,
    colours: body.allowsColour ? cleanedColours : [],
    isActive: body.isActive,
  } };
}
