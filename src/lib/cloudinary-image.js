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

function isTransformationSegment(segment) {
  return /(?:^|,)(?:a|b|c|dpr|e|f|fl|g|h|if|l|o|q|r|t|u|w|x|y|z)_[^,/]+/.test(segment);
}

export function cloudinaryImageDelivery(src, width = 1200, options = {}) {
  if (!isCloudinaryImage(src)) return src;

  const url = new URL(src);
  const uploadPath = "/image/upload/";
  const uploadIndex = url.pathname.indexOf(uploadPath);
  const afterUpload = url.pathname.slice(uploadIndex + uploadPath.length).split("/");
  const safeWidth = Math.min(1600, Math.max(1, Math.round(Number(width) || 1200)));
  const safeHeight = options.height == null
    ? null
    : Math.min(1600, Math.max(1, Math.round(Number(options.height) || safeWidth)));
  const crop = options.crop === "fill" && safeHeight ? "fill" : "limit";
  const transforms = afterUpload.filter(isTransformationSegment);
  const lastDimension = (pattern) => transforms
    .flatMap((segment) => [...segment.matchAll(pattern)])
    .at(-1)?.[1];
  const existingWidth = Number(lastDimension(/(?:^|,)w_(\d+)(?:,|$)/g)) || 0;
  const existingHeight = Number(lastDimension(/(?:^|,)h_(\d+)(?:,|$)/g)) || 0;
  const existingFill = transforms.some((segment) => /(?:^|,)c_fill(?:,|$)/.test(segment));
  if (existingWidth > 0 && existingWidth <= safeWidth && (crop !== "fill" || (existingFill && existingHeight > 0 && existingHeight <= safeHeight))) return src;

  // Keep any existing crop, page, or format operations, then cap the final
  // delivery size. Inserting before the version/public ID also works for
  // Cloudinary URLs that already contain one or more transformation segments.
  let insertionIndex = afterUpload.findIndex((segment) => /^v\d+$/.test(segment));
  if (insertionIndex < 0) {
    insertionIndex = 0;
    while (insertionIndex < afterUpload.length && isTransformationSegment(afterUpload[insertionIndex])) insertionIndex += 1;
  }
  const dimensions = crop === "fill"
    ? `c_fill,w_${safeWidth},h_${safeHeight}`
    : `w_${safeWidth},c_limit`;
  afterUpload.splice(insertionIndex, 0, `f_auto,q_auto,${dimensions}`);
  url.pathname = `${url.pathname.slice(0, uploadIndex)}${uploadPath}${afterUpload.join("/")}`;
  return url.toString();
}

export function cloudinaryImageLoader({ src, width }) {
  return cloudinaryImageDelivery(src, width);
}
