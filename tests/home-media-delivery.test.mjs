import test from "node:test";
import assert from "node:assert/strict";
import { editorialMedia, plannerImage, videoDelivery, videoPoster } from "../src/config/editorial-media.js";
import { cloudinaryImageDelivery } from "../src/lib/cloudinary-image.js";

test("homepage video delivery uses the pre-compressed R2 MP4", () => {
  const url = videoDelivery(editorialMedia.flatlay);

  assert.equal(
    url,
    "https://videos.maajid.dev/homepage-hero-flatlay-hd.mp4",
  );
});

test("video poster URLs use local optimized JPEG previews", () => {
  const url = videoPoster(editorialMedia.book);

  assert.equal(
    url,
    "/video-posters/gift-video-book.jpg",
  );
  assert.equal(/\.mp4(?:$|\?)/i.test(url), false);
});

test("editorial planner photos use a width-capped Cloudinary variant", () => {
  assert.equal(
    plannerImage(900),
    "https://res.cloudinary.com/drfbnlxpf/image/upload/c_crop,x_0,y_492,w_1179,h_1572/f_auto,q_auto,w_900,c_limit/v1793179580/IMG_5146_u0xzac.jpg",
  );
});

test("Cloudinary cover artwork uses responsive modern-format delivery", () => {
  const url = cloudinaryImageDelivery(
    "https://res.cloudinary.com/drfbnlxpf/image/upload/v1793185472/colourpress/images/cover-designs/2027-59a6107b28bca0833dd6f31a.png",
    1000,
  );

  assert.equal(
    url,
    "https://res.cloudinary.com/drfbnlxpf/image/upload/f_auto,q_auto,w_1000,c_limit/v1793185472/colourpress/images/cover-designs/2027-59a6107b28bca0833dd6f31a.png",
  );
});

test("Cloudinary image delivery leaves existing transforms and local assets alone", () => {
  const transformed = "https://res.cloudinary.com/drfbnlxpf/image/upload/f_auto,q_auto,w_400/v1/cover.png";
  const local = "/images/example.webp";

  assert.equal(cloudinaryImageDelivery(transformed, 1000), transformed);
  assert.equal(cloudinaryImageDelivery(local, 1000), local);
});

test("large Cloudinary image requests stay capped at a web-sized width", () => {
  const url = cloudinaryImageDelivery(
    "https://res.cloudinary.com/drfbnlxpf/image/upload/v1793185472/colourpress/images/cover-designs/2027-59a6107b28bca0833dd6f31a.png",
    3840,
  );

  assert.match(url, /w_1600,c_limit/);
});
