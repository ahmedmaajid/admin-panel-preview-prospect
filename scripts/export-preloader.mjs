import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import sharp from "sharp";

const root = process.cwd();
const source = fs.readFileSync(path.join(root, "src/components/home/Preloader.js"), "utf8");
const paths = [...source.matchAll(/\{\s*delay:\s*"([^"]+)",\s*duration:\s*"([^"]+)",[^]*?d:\s*"([^"]+)"/g)].map((match) => ({
  delay: Number.parseFloat(match[1]),
  duration: Number.parseFloat(match[2]),
  d: match[3],
}));
if (!paths.length) throw new Error("No preloader strokes found.");

const outputDir = path.join(root, "public/downloads");
fs.mkdirSync(outputDir, { recursive: true });
const width = 1200;
const height = Math.round(width * 782 / 5135);
const viewBox = "66 -722 5135 782";
const strokeWidth = 46;
const totalMs = 4200;
const frameMs = 80;

const svgFor = (time) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}"><rect width="100%" height="100%" fill="transparent"/><g fill="none" stroke="#222" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths.map(({ delay, duration, d }) => {
  const progress = Math.max(0, Math.min(1, (time - delay * 1000) / (duration * 1000)));
  return `<path d="${d}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="${1 - progress}" opacity="${progress ? 1 : 0}"/>`;
}).join("")}</g></svg>`;

const pngFrames = [];
for (let time = 0; time <= totalMs; time += frameMs) {
  pngFrames.push(await sharp(Buffer.from(svgFor(time))).png().toBuffer());
}

const chunk = (type, data) => {
  const typeBuffer = Buffer.from(type);
  const body = Buffer.concat([typeBuffer, data]);
  const crc = zlib.crc32 ? zlib.crc32(body) : crc32(body);
  const result = Buffer.alloc(12 + data.length);
  result.writeUInt32BE(data.length, 0);
  body.copy(result, 4);
  result.writeUInt32BE(crc >>> 0, data.length + 8);
  return result;
};
const readChunks = (png) => {
  const chunks = [];
  let offset = 8;
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString("ascii", offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length);
    chunks.push({ type, data });
    offset += 12 + length;
  }
  return chunks;
};
const firstChunks = readChunks(pngFrames[0]);
const ihdr = firstChunks.find((item) => item.type === "IHDR").data;
const idatData = (png) => Buffer.concat(readChunks(png).filter((item) => item.type === "IDAT").map((item) => item.data));
const sequence = (value) => { const b = Buffer.alloc(4); b.writeUInt32BE(value); return b; };
const frameControl = (seq, delayNum, delayDen = 1000) => Buffer.concat([sequence(seq), sequence(width), sequence(height), sequence(0), sequence(0), (() => { const b = Buffer.alloc(2); b.writeUInt16BE(delayNum); return b; })(), (() => { const b = Buffer.alloc(2); b.writeUInt16BE(delayDen); return b; })(), Buffer.from([0, 0])]);
const apng = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("acTL", Buffer.concat([sequence(pngFrames.length), sequence(0)]))];
let seq = 0;
for (let i = 0; i < pngFrames.length; i += 1) {
  apng.push(chunk("fcTL", frameControl(seq++, frameMs)));
  const data = idatData(pngFrames[i]);
  if (i === 0) apng.push(chunk("IDAT", data));
  else apng.push(chunk("fdAT", Buffer.concat([sequence(seq++), data])));
}
apng.push(chunk("IEND", Buffer.alloc(0)));
fs.writeFileSync(path.join(outputDir, "colour-press-preloader.apng"), Buffer.concat(apng));
fs.writeFileSync(path.join(outputDir, "colour-press-preloader.png"), pngFrames.at(-1));

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) { crc ^= byte; for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); }
  return (crc ^ 0xffffffff) >>> 0;
}
