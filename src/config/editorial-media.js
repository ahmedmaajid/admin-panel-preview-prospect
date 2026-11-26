const r2VideoRoot = "https://videos.maajid.dev/";

// These files were pre-compressed to 720px H.264 MP4s and uploaded to R2.
export const editorialMedia = {
  flatlay: `${r2VideoRoot}homepage-hero-flatlay-hd.mp4`,
  collection: `${r2VideoRoot}our-paper-collection.mp4`,
  book: `${r2VideoRoot}gift-video-book.mp4`,
  // Keep only the photograph; exclude screenshot bars and the phone indicator.
  planner: "https://res.cloudinary.com/drfbnlxpf/image/upload/c_crop,x_0,y_492,w_1179,h_1572/f_auto,q_auto/v1793179580/IMG_5146_u0xzac.jpg",
};

export const storyMedia = {
  notebooks: `${r2VideoRoot}story-notebooks.mp4`,
  founder: `${r2VideoRoot}story-founder.mp4`,
};

const posterByVideo = {
  [editorialMedia.flatlay]: "/video-posters/homepage-hero-flatlay.jpg",
  [editorialMedia.collection]: "/video-posters/our-paper-collection.jpg",
  [editorialMedia.book]: "/video-posters/gift-video-book.jpg",
  [storyMedia.notebooks]: "/video-posters/story-notebooks.jpg",
  [storyMedia.founder]: "/video-posters/story-founder.jpg",
};

export const plannerImage = (width = 900) => {
  const safeWidth = Math.min(1600, Math.max(1, Math.round(Number(width) || 900)));
  return editorialMedia.planner.replace(
    "/f_auto,q_auto/",
    `/f_auto,q_auto,w_${safeWidth},c_limit/`,
  );
};

export const videoPoster = (url) => posterByVideo[url] ?? "";

// R2 serves the pre-compressed MP4 as uploaded; it does not transform media in the URL.
export const videoDelivery = (url) => url;
