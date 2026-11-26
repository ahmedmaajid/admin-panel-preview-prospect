const CLOUDINARY_IMAGE_HOST = "res.cloudinary.com";

export function isCloudinaryImage(src) {
  if (typeof src !== "string") return false;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && url.hostname === CLOUDINARY_IMAGE_HOST && url.pathname.includes("/image/upload/");
  } catch {
    return false;
  }
}

export function cloudinaryImageDelivery(src, width = 1200) {
  if (!isCloudinaryImage(src)) return src;

  const url = new URL(src);
  const uploadPath = "/image/upload/";
  const uploadIndex = url.pathname.indexOf(uploadPath);
  const afterUpload = url.pathname.slice(uploadIndex + uploadPath.length);
  const firstSegment = afterUpload.split("/")[0];
  if (/(?:^|,)(?:a|b|c|dpr|e|f|g|h|if|l|o|q|r|t|u|w|x|y|z)_[^,]+/.test(firstSegment)) return src;

  const safeWidth = Math.min(1600, Math.max(1, Math.round(Number(width) || 1200)));
  url.pathname = `${url.pathname.slice(0, uploadIndex)}${uploadPath}f_auto,q_auto,w_${safeWidth},c_limit/${afterUpload}`;
  return url.toString();
}

export function cloudinaryImageLoader({ src, width }) {
  return cloudinaryImageDelivery(src, width);
}
