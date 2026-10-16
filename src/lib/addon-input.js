const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const imageFolder = "/colourpress/images/addons/";

function wholeNumber(value, label, { required = false, max = 10000000 } = {}) {
  if (value === "" || value === null || value === undefined) return required ? { error: `Enter a ${label}.` } : { value: undefined };
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0 || number > max) return { error: `${label} must be a whole number in rupees.` };
  return { value: number };
}

export function parseAddOnInput(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Invalid add-on details." };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";
  const price = wholeNumber(body.price, "Price", { required: true });
  const order = wholeNumber(body.order, "Display order", { required: true, max: 2147483647 });

  if (price.error) return price;
  if (order.error) return order;
  if (!name || name.length > 80) return { error: "Enter an add-on name of 80 characters or fewer." };
  if (!slug || slug.length > 80 || !slugPattern.test(slug)) return { error: "Use a valid lowercase add-on slug." };
  if (description.length > 300) return { error: "Keep the description within 300 characters." };
  if (typeof body.showAtCheckout !== "boolean" || typeof body.isActive !== "boolean") return { error: "Choose valid add-on settings." };
  if (image) {
    try {
      const url = new URL(image);
      if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com" || !url.pathname.includes(imageFolder)) throw new Error();
    } catch {
      return { error: "Choose a valid uploaded add-on image." };
    }
  }

  return {
    data: {
      name,
      slug,
      price: price.value,
      image,
      description,
      showAtCheckout: body.showAtCheckout,
      isActive: body.isActive,
      order: order.value,
    },
  };
}
