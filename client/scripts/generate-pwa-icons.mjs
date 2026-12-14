import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.resolve(__dirname, '../public/icons');

// Minimal CRC32 table for valid PNG chunks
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

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgbaPixels) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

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
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter none
    rgbaPixels.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function isInsideRoundedRect(x, y, rx, ry, rw, rh, radius) {
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return false;
  const cx = Math.min(Math.max(x, rx + radius), rx + rw - radius);
  const cy = Math.min(Math.max(y, ry + radius), ry + rh - radius);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function renderTuneFlowIcon(size, maskable = false) {
  const buf = Buffer.alloc(size * size * 4);
  const pad = maskable ? 0 : Math.round(size * 0.055);
  const radius = maskable ? 0 : Math.round(size * 0.22);

  // Equalizer bars normalized to [0..1]
  const bars = [
    { x: 0.27, w: 0.07, h: 0.18 },
    { x: 0.38, w: 0.07, h: 0.38 },
    { x: 0.49, w: 0.07, h: 0.52 },
    { x: 0.60, w: 0.07, h: 0.32 },
    { x: 0.71, w: 0.07, h: 0.15 },
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const t = (x + y) / (2 * size);

      // Gradient from #7c3aed (124, 58, 237) -> #22c55e (34, 197, 94)
      let r = Math.round(124 + (34 - 124) * t);
      let g = Math.round(58 + (197 - 58) * t);
      let b = Math.round(237 + (94 - 237) * t);

      if (!maskable && !isInsideRoundedRect(x, y, pad, pad, size - pad * 2, size - pad * 2, radius)) {
        r = 11;
        g = 11;
        b = 15;
      } else {
        const nx = x / size;
        const ny = y / size;
        for (const bar of bars) {
          const top = 0.5 - bar.h / 2;
          const bottom = 0.5 + bar.h / 2;
          if (nx >= bar.x && nx <= bar.x + bar.w && ny >= top && ny <= bottom) {
            r = 255;
            g = 255;
            b = 255;
            break;
          }
        }
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(iconsDir, { recursive: true });

const targets = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-maskable-512.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, maskable: true },
];

for (const { file, size, maskable } of targets) {
  const outPath = path.join(iconsDir, file);
  fs.writeFileSync(outPath, renderTuneFlowIcon(size, maskable));
  console.log(`[TuneFlow PWA] Generated ${file} (${size}x${size})`);
}
