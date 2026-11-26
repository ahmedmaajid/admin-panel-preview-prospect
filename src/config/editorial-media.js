const videoRoot = "https://res.cloudinary.com/drfbnlxpf/video/upload/";

// Client-supplied originals, served through compressed delivery copies.
export const editorialMedia = {
  flatlay: `${videoRoot}v1793179628/IMG_5142_t38cpl.mov`,
  collection: `${videoRoot}v1793179637/IMG_5141_hkochf.mov`,
  book: `${videoRoot}v1793179619/IMG_5143_pgo959.mov`,
  // Keep only the photograph; exclude screenshot bars and the phone indicator.
  planner: "https://res.cloudinary.com/drfbnlxpf/image/upload/c_crop,x_0,y_492,w_1179,h_1572/f_auto,q_auto/v1793179580/IMG_5146_u0xzac.jpg",
};

export const plannerImage = (width = 900) => {
  const safeWidth = Math.min(1600, Math.max(1, Math.round(Number(width) || 900)));
  return editorialMedia.planner.replace(
    "/f_auto,q_auto/",
    `/f_auto,q_auto,w_${safeWidth},c_limit/`,
  );
};

export const videoPoster = (url, width = 1200) => url
  .replace("/video/upload/", `/video/upload/so_0,f_auto,q_auto,w_${width},c_limit/`)
  .replace(/\.(mov|mp4)$/i, ".jpg");

export const videoDelivery = (url, width = 900, quality = "auto") => url
  .replace("/video/upload/", `/video/upload/f_mp4,vc_h264,q_${quality},w_${width},c_limit/`)
  .replace(/\.(mov|mp4)$/i, ".mp4");
