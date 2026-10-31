import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const output = new URL("../public/images/inner-pages/", import.meta.url);
await mkdir(output, { recursive: true });

const page = (x, kind) => {
  const y = 34, w = 210, h = 352;
  const lines = kind === "ruled"
    ? Array.from({ length: 17 }, (_, i) => `<line x1="${x + 24}" y1="${y + 49 + i * 16}" x2="${x + w - 24}" y2="${y + 49 + i * 16}" stroke="#b2b1aa" stroke-width="1"/>`).join("")
    : kind === "dotted"
      ? Array.from({ length: 18 }, (_, row) => Array.from({ length: 11 }, (_, col) => `<circle cx="${x + 28 + col * 15.4}" cy="${y + 49 + row * 16}" r="1.2" fill="#999d99"/>`).join("")).join("")
      : "";
  return `<rect x="${x + 4}" y="${y + 7}" width="${w}" height="${h}" rx="2" fill="#d5d0c6" opacity=".42"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#fffefb" stroke="#d9d6ce" stroke-width="1.5"/>${lines}`;
};

for (const kind of ["ruled", "dotted", "blank", "mixed"]) {
  const pages = kind === "mixed" ? page(90, "ruled") + page(340, "dotted") : page(215, kind);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="#f3f1ec"/>${pages}</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(fileURLToPath(new URL(`${kind}.png`, output)));
}
