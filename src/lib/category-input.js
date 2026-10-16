const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const categoryImageFolder = "colourpress/images/categories/";

export function parseCategoryInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Invalid category details." };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const image = body.image && typeof body.image === "object" && !Array.isArray(body.image) ? body.image : {};
  const imageUrl = typeof image.url === "string" ? image.url.trim() : "";
  const imagePublicId = typeof image.publicId === "string" ? image.publicId.trim() : "";

  if (!name || name.length > 120) return { error: "Enter a category name of 120 characters or fewer." };
  if (!slug || slug.length > 140 || !slugPattern.test(slug)) return { error: "Use a valid lowercase category slug." };
  if (description.length > 2000) return { error: "Keep the description within 2000 characters." };
  if (!Number.isSafeInteger(body.order) || body.order < 0 || body.order > 2147483647) return { error: "Display order must be a whole number of zero or more." };
  if (typeof body.isFeatured !== "boolean" || typeof body.isActive !== "boolean") return { error: "Choose valid category visibility settings." };
  if (imageUrl || imagePublicId) {
    try {
      const url = new URL(imageUrl);
      if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com" || !imagePublicId.startsWith(categoryImageFolder) || imagePublicId.length > 255) throw new Error();
    } catch {
      return { error: "Choose a valid uploaded category image." };
    }
  }

  return { data: { name, slug, description, image: { url: imageUrl, publicId: imagePublicId }, order: body.order, isFeatured: body.isFeatured, isActive: body.isActive } };
}
