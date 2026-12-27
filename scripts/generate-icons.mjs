// Generates VYORA app icons and iOS splash screens as PNGs with no dependencies.
// Usage: npm run icons
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = join(root, 'public');

// ---------- PNG encoding ----------
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}
function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    Buffer.from(rgba.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- small math helpers ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
function hex(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const t = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}
function roundRectDist(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

const BG_TOP = hex('#1A1526');
const BG_BOTTOM = hex('#0B0912');
const MARK_TOP = hex('#A58BEE');
const MARK_BOTTOM = hex('#EDE8FA');
const GLOW = hex('#8065C9');

// Draws the mark (a balanced V) and background into an RGBA buffer.
// opts: { size, markScale (fraction of width), rounded (bool), glow (0..1) }
function render({ width, height = width, markScale = 0.46, rounded = true, glow = 1 }) {
  const out = new Uint8ClampedArray(width * height * 4);
  const cx = width / 2;
  const cy = height / 2;
  const radius = rounded ? width * 0.225 : 0;
  const halfW = width / 2;
  const halfH = height / 2;

  const s = (markScale * width) / 2; // half-size of mark box
  const half = Math.max(2, width * 0.041); // stroke half-width
  const ax = cx - s * 0.62;
  const ay = cy - s * 0.72;
  const bx = cx;
  const by = cy + s * 0.78;
  const dx = cx + s * 0.62;
  const dy = cy - s * 0.72;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const px = x + 0.5;
      const py = y + 0.5;

      // background
      const bgAlpha = rounded
        ? clamp(0.5 - roundRectDist(px, py, cx, cy, halfW, halfH, radius))
        : 1;
      if (bgAlpha <= 0) continue;

      const t = py / height;
      let r = mix(BG_TOP[0], BG_BOTTOM[0], t);
      let g = mix(BG_TOP[1], BG_BOTTOM[1], t);
      let b = mix(BG_TOP[2], BG_BOTTOM[2], t);

      // soft purple glow behind the mark
      const gd = Math.hypot(px - cx, py - (cy + s * 0.2)) / (width * 0.62);
      const ga = smooth(1, 0, gd) * 0.55 * glow;
      r = mix(r, GLOW[0], ga);
      g = mix(g, GLOW[1], ga);
      b = mix(b, GLOW[2], ga);

      // mark
      const d = Math.min(segDist(px, py, ax, ay, bx, by), segDist(px, py, dx, dy, bx, by));
      const core = clamp(0.5 + half - d);
      const halo = smooth(half + width * 0.16, half, d) * 0.5 * glow;
      const mt = clamp((py - (cy - s)) / (s * 2));
      const mr = mix(MARK_TOP[0], MARK_BOTTOM[0], mt);
      const mg = mix(MARK_TOP[1], MARK_BOTTOM[1], mt);
      const mb = mix(MARK_TOP[2], MARK_BOTTOM[2], mt);

      r = mix(r, GLOW[0], halo);
      g = mix(g, GLOW[1], halo);
      b = mix(b, GLOW[2], halo);
      r = mix(r, mr, core);
      g = mix(g, mg, core);
      b = mix(b, mb, core);

      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = bgAlpha * 255;
    }
  }
  return out;
}

function save(rel, width, height, opts) {
  const path = join(publicDir, rel);
  mkdirSync(dirname(path), { recursive: true });
  const rgba = render({ width, height, ...opts });
  writeFileSync(path, encodePNG(width, height, rgba));
  console.log(`  ${rel}  ${width}x${height}`);
}

console.log('Generating VYORA icons…');
save('icons/icon-192.png', 192, 192);
save('icons/icon-512.png', 512, 512);
save('icons/icon-maskable-512.png', 512, 512, { markScale: 0.36, rounded: false });
save('apple-touch-icon.png', 180, 180, { rounded: false });
save('favicon-32.png', 32, 32, { markScale: 0.5 });

const splash = [
  ['splash/splash-1170x2532.png', 1170, 2532],
  ['splash/splash-1284x2778.png', 1284, 2778],
  ['splash/splash-1290x2796.png', 1290, 2796],
];
for (const [rel, w, h] of splash) {
  save(rel, w, h, { rounded: false, markScale: 0.24, glow: 0.8 });
}
console.log('Done.');
