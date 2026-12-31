import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');

// CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size; // 0..1
      const v = (y + 0.5) / size; // 0..1
      const dx = u - 0.5;
      const dy = v - 0.5;

      // Deep dark navy gradient background
      let r = 10 + (1 - v) * 14 + u * 8;
      let g = 12 + (1 - v) * 14 + (1 - u) * 6;
      let b = 22 + (1 - v) * 24;

      // Soft magenta/violet radial aura
      const distAura = Math.hypot(dx, dy + 0.03);
      if (distAura < 0.45) {
        const glow = Math.pow(1 - distAura / 0.45, 2) * 0.42;
        r += 255 * glow;
        g += 46 * glow;
        b += 110 * glow;
      }

      // Stylized flame / heart badge silhouette using smooth signed distance
      // Outer flame teardrop + subtle inner spark
      const fx = dx;
      const fy = dy - 0.05;
      const taper = 1 + Math.max(0, -fy * 2.1);
      const flameDist = Math.hypot(fx * 1.18 * taper, fy * 1.05);
      // Add top flame flick curve
      const topFlick = Math.hypot((fx - 0.04) * 1.9, (fy + 0.22) * 1.25);
      const outerShape = Math.min(flameDist, topFlick * 1.06);

      if (outerShape < 0.27) {
        const aa = Math.min(1, (0.27 - outerShape) * size * 0.25);
        // Vibrant rose -> magenta -> amber gradient
        const t = Math.min(1, Math.max(0, (v - 0.18) / 0.65));
        const fr = 255;
        const fg = 46 + t * 145;
        const fb = 99 + (1 - t) * 85 - t * 65;
        r = r * (1 - aa) + fr * aa;
        g = g * (1 - aa) + fg * aa;
        b = b * (1 - aa) + fb * aa;
      }

      // Inner crisp bright core
      const innerDist = Math.hypot(fx * 1.45, (fy - 0.06) * 1.35);
      if (innerDist < 0.145) {
        const aa = Math.min(1, (0.145 - innerDist) * size * 0.25) * 0.92;
        r = r * (1 - aa) + 255 * aa;
        g = g * (1 - aa) + 245 * aa;
        b = b * (1 - aa) + 248 * aa;
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.min(255, Math.max(0, Math.round(r)));
      rgba[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      rgba[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      rgba[idx + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

await fs.mkdir(PUBLIC_DIR, { recursive: true });
await fs.writeFile(path.join(PUBLIC_DIR, 'icon-192.png'), renderIcon(192));
await fs.writeFile(path.join(PUBLIC_DIR, 'icon-512.png'), renderIcon(512));
await fs.writeFile(path.join(PUBLIC_DIR, 'apple-touch-icon.png'), renderIcon(180));
console.log('Generated icon-192.png, icon-512.png, apple-touch-icon.png in public/');
