import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tag = Buffer.from(type, "ascii");
  const crcBuf = Buffer.concat([tag, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, tag, data, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function blendPixel(buf, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const srcA = Math.min(1, a);
  const dstA = buf[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * srcA + buf[idx] * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round(
    (g * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA,
  );
  buf[idx + 2] = Math.round(
    (b * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA,
  );
  buf[idx + 3] = Math.round(outA * 255);
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  const t =
    lenSq === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

function drawPolygonStroke(buf, size, poly, halfWidth, colorFn) {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let minDist = Infinity;
      for (let i = 0; i < poly.length; i++) {
        const [x1, y1] = poly[i];
        const [x2, y2] = poly[(i + 1) % poly.length];
        minDist = Math.min(minDist, distToSegment(x, y, x1, y1, x2, y2));
      }
      if (minDist <= halfWidth + 1) {
        const alpha = Math.max(0, Math.min(1, halfWidth + 0.5 - minDist));
        const [r, g, b, a = 1] = colorFn(x, y);
        blendPixel(buf, size, x, y, r, g, b, a * alpha);
      }
    }
  }
}

function drawSegment(buf, size, x1, y1, x2, y2, halfWidth, colorFn) {
  const minX = Math.max(0, Math.floor(Math.min(x1, x2) - halfWidth - 2));
  const maxX = Math.min(size - 1, Math.ceil(Math.max(x1, x2) + halfWidth + 2));
  const minY = Math.max(0, Math.floor(Math.min(y1, y2) - halfWidth - 2));
  const maxY = Math.min(size - 1, Math.ceil(Math.max(y1, y2) + halfWidth + 2));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d = distToSegment(x, y, x1, y1, x2, y2);
      if (d <= halfWidth + 1) {
        const alpha = Math.max(0, Math.min(1, halfWidth + 0.5 - d));
        const [r, g, b, a = 1] = colorFn(x, y);
        blendPixel(buf, size, x, y, r, g, b, a * alpha);
      }
    }
  }
}

function drawCircle(buf, size, cx, cy, radius, color) {
  const minX = Math.max(0, Math.floor(cx - radius - 2));
  const maxX = Math.min(size - 1, Math.ceil(cx + radius + 2));
  const minY = Math.max(0, Math.floor(cy - radius - 2));
  const maxY = Math.min(size - 1, Math.ceil(cy + radius + 2));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= radius + 1) {
        const alpha = Math.max(0, Math.min(1, radius + 0.5 - d));
        blendPixel(buf, size, x, y, color[0], color[1], color[2], alpha);
      }
    }
  }
}

function renderCrest(size) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = size / 40;
  const pt = (x, y) => [x * scale, y * scale];

  // Rounded dark tactical plate behind the shield
  const radius = 8 * scale;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = Math.max(
        0,
        Math.abs(x + 0.5 - size / 2) - (size / 2 - radius - scale),
      );
      const dy = Math.max(
        0,
        Math.abs(y + 0.5 - size / 2) - (size / 2 - radius - scale),
      );
      const d = Math.hypot(dx, dy) - radius;
      if (d <= 1) {
        const alpha = Math.max(0, Math.min(1, 0.5 - d));
        blendPixel(buf, size, x, y, 16, 24, 21, alpha);
      }
    }
  }

  const outerShield = [
    pt(20, 2.5),
    pt(35.5, 9.2),
    pt(35.5, 24),
    pt(20, 37.5),
    pt(4.5, 24),
    pt(4.5, 9.2),
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (pointInPoly(x + 0.5, y + 0.5, outerShield)) {
        const t = Math.max(0, Math.min(1, (y / size - 0.06) / 0.88));
        const r = Math.round(44 * (1 - t) + 19 * t);
        const g = Math.round(58 * (1 - t) + 26 * t);
        const b = Math.round(43 * (1 - t) + 19 * t);
        blendPixel(buf, size, x, y, r, g, b, 1);
      }
    }
  }

  drawPolygonStroke(buf, size, outerShield, 0.85 * scale, () => [
    117, 143, 104, 1,
  ]);

  const innerShield = [
    pt(20, 5.2),
    pt(33, 11),
    pt(33, 23),
    pt(20, 34.5),
    pt(7, 23),
    pt(7, 11),
  ];
  drawPolygonStroke(buf, size, innerShield, 0.45 * scale, () => [
    185, 211, 139, 0.25,
  ]);

  // Left and right tactical branches
  drawSegment(
    buf,
    size,
    12 * scale,
    27 * scale,
    12 * scale,
    18.5 * scale,
    1.2 * scale,
    () => [217, 229, 204, 1],
  );
  drawSegment(
    buf,
    size,
    12 * scale,
    18.5 * scale,
    20 * scale,
    12.5 * scale,
    1.2 * scale,
    () => [217, 229, 204, 1],
  );
  drawSegment(
    buf,
    size,
    28 * scale,
    27 * scale,
    28 * scale,
    18.5 * scale,
    1.2 * scale,
    () => [143, 176, 122, 1],
  );
  drawSegment(
    buf,
    size,
    28 * scale,
    18.5 * scale,
    20 * scale,
    12.5 * scale,
    1.2 * scale,
    () => [143, 176, 122, 1],
  );

  // Center spearhead
  const spearColor = (x, y) => {
    const t = Math.max(0, Math.min(1, (x + y) / (2 * size)));
    return [
      Math.round(182 * (1 - t) + 105 * t),
      Math.round(255 * (1 - t) + 217 * t),
      Math.round(110 * (1 - t) + 58 * t),
      1,
    ];
  };
  drawSegment(
    buf,
    size,
    20 * scale,
    29 * scale,
    20 * scale,
    10.5 * scale,
    1.35 * scale,
    spearColor,
  );
  drawSegment(
    buf,
    size,
    14.5 * scale,
    16 * scale,
    20 * scale,
    9.5 * scale,
    1.35 * scale,
    spearColor,
  );
  drawSegment(
    buf,
    size,
    20 * scale,
    9.5 * scale,
    25.5 * scale,
    16 * scale,
    1.35 * scale,
    spearColor,
  );

  drawCircle(buf, size, 12 * scale, 27.2 * scale, 2.0 * scale, [232, 198, 106]);
  drawCircle(buf, size, 28 * scale, 27.2 * scale, 2.0 * scale, [143, 176, 122]);

  return buf;
}

function downsample(src, srcSize, dstSize) {
  const factor = srcSize / dstSize;
  const out = Buffer.alloc(dstSize * dstSize * 4);
  for (let y = 0; y < dstSize; y++) {
    for (let x = 0; x < dstSize; x++) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0,
        count = 0;
      const y0 = Math.floor(y * factor);
      const y1 = Math.ceil((y + 1) * factor);
      const x0 = Math.floor(x * factor);
      const x1 = Math.ceil((x + 1) * factor);
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const idx = (sy * srcSize + sx) * 4;
          const alpha = src[idx + 3];
          r += src[idx] * alpha;
          g += src[idx + 1] * alpha;
          b += src[idx + 2] * alpha;
          a += alpha;
          count++;
        }
      }
      const dstIdx = (y * dstSize + x) * 4;
      const avgA = a / count;
      if (avgA > 0) {
        out[dstIdx] = Math.round(r / a);
        out[dstIdx + 1] = Math.round(g / a);
        out[dstIdx + 2] = Math.round(b / a);
        out[dstIdx + 3] = Math.round(avgA);
      }
    }
  }
  return out;
}

function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + 16 * entries.length;
  for (let i = 0; i < entries.length; i++) {
    const { size, png } = entries[i];
    const base = i * 16;
    dir[base] = size >= 256 ? 0 : size;
    dir[base + 1] = size >= 256 ? 0 : size;
    dir[base + 2] = 0;
    dir[base + 3] = 0;
    dir.writeUInt16LE(1, base + 4);
    dir.writeUInt16LE(32, base + 6);
    dir.writeUInt32LE(png.length, base + 8);
    dir.writeUInt32LE(offset, base + 12);
    offset += png.length;
  }
  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

const desktopRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const buildDir = resolve(desktopRoot, "build");
mkdirSync(buildDir, { recursive: true });

const master = renderCrest(512);
const sizes = [16, 32, 48, 256];
const pngEntries = sizes.map((size) => ({
  size,
  png: encodePng(size, size, downsample(master, 512, size)),
}));

writeFileSync(
  resolve(buildDir, "icon.png"),
  pngEntries[pngEntries.length - 1].png,
);
writeFileSync(resolve(buildDir, "icon.ico"), buildIco(pngEntries));
console.log("Generated Conquista desktop icon.png and icon.ico.");
