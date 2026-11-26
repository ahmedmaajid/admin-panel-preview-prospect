import test from "node:test";
import assert from "node:assert/strict";
import { editorialMedia, plannerImage, videoDelivery, videoPoster } from "../src/config/editorial-media.js";
import { cloudinaryImageDelivery } from "../src/lib/cloudinary-image.js";

test("homepage videos use bounded eco-quality MP4 variants", () => {
  const url = videoDelivery(editorialMedia.flatlay, 720, "auto:eco");

  assert.equal(
    url,
    "https://res.cloudinary.com/drfbnlxpf/video/upload/f_mp4,vc_h264,q_auto:eco,w_720,c_limit/v1793179628/IMG_5142_t38cpl.mp4",
  );
});

test("video poster URLs request optimized JPEG previews without video delivery", () => {
  const url = videoPoster(editorialMedia.book, 720);

  assert.equal(
    url,
    "https://res.cloudinary.com/drfbnlxpf/video/upload/so_0,f_auto,q_auto,w_720,c_limit/v1793179619/IMG_5143_pgo959.jpg",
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
