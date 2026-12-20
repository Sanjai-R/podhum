#!/usr/bin/env node
/**
 * Renders the extension icon (a pause mark on a forest-green tile) to PNG at every size Chrome needs.
 * Dependency-free: rasterizes with 4x supersampling and writes PNG with node:zlib.
 * Usage: npm run icons
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const SIZES = [16, 32, 48, 128];
const OUT_DIR = new URL('../public/icons/', import.meta.url);
const SUPERSAMPLE = 4;

// Solid brand accent (--ff-accent-strong) and the Paper colour for the mark.
const TILE = [72, 119, 91];
const MARK = [243, 243, 237];

/**
 * Pause bars in the 24-unit grid of the in-app SVG (src/ui/Logo.tsx). Edges fall on whole pixels at
 * 16, 32 and 48 px (each bar is 2, 4 and 6 px wide), so the toolbar icon stays sharp.
 */
const BARS = [
  { x1: 7.5, x2: 10.5 },
  { x1: 13.5, x2: 16.5 },
].map(({ x1, x2 }) => ({ x1: x1 / 24, x2: x2 / 24, y1: 6.75 / 24, y2: 17.25 / 24 }));
const BAR_RADIUS = 1.5 / 24;

function inRoundedRect(x, y, { x1, x2, y1, y2 }, r) {
  if (x < x1 || x > x2 || y < y1 || y > y2) return false;
  const dx = Math.max(x1 + r - x, 0, x - (x2 - r));
  const dy = Math.max(y1 + r - y, 0, y - (y2 - r));
  return dx * dx + dy * dy <= r * r;
}

/** Coverage and colour of one sample point in unit space (0..1). */
function sample(x, y) {
  // Rounded-square tile, corner radius 29% (matches the in-app SVG: rx 7 of 24).
  const r = 0.29;
  const dx = Math.max(r - x, 0, x - (1 - r));
  const dy = Math.max(r - y, 0, y - (1 - r));
  if (dx * dx + dy * dy > r * r) return null;

  if (BARS.some((bar) => inRoundedRect(x, y, bar, BAR_RADIUS))) return MARK;

  return TILE;
}

function render(size) {
  const pixels = Buffer.alloc(size * size * 4);
  const n = SUPERSAMPLE;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let red = 0,
        green = 0,
        blue = 0,
        hits = 0;
      for (let sy = 0; sy < n; sy++) {
        for (let sx = 0; sx < n; sx++) {
          const color = sample((px + (sx + 0.5) / n) / size, (py + (sy + 0.5) / n) / size);
          if (!color) continue;
          red += color[0];
          green += color[1];
          blue += color[2];
          hits++;
        }
      }
      const offset = (py * size + px) * 4;
      if (hits > 0) {
        pixels[offset] = Math.round(red / hits);
        pixels[offset + 1] = Math.round(green / hits);
        pixels[offset + 2] = Math.round(blue / hits);
        pixels[offset + 3] = Math.round((hits / (n * n)) * 255);
      }
    }
  }
  return pixels;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // colour type: RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  writeFileSync(new URL(`icon-${size}.png`, OUT_DIR), encodePng(size, render(size)));
  console.log(`icons/icon-${size}.png`);
}
