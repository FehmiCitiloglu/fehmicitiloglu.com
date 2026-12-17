import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC_DIR = path.resolve('public');
const SVG_PATH = path.join(PUBLIC_DIR, 'favicon.svg');
const SOLID_BG = '#171614';

// PNG-encoded ICO frames (universally supported by modern browsers, OSes, and Googlebot).
function buildIco(frames) {
  const count = frames.length;
  const headerSize = 6;
  const entrySize = 16;
  const header = Buffer.alloc(headerSize + count * entrySize);

  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: 1 = ICO
  header.writeUInt16LE(count, 4);

  let offset = header.length;
  frames.forEach(({ size, buffer }, index) => {
    const pos = headerSize + index * entrySize;
    header.writeUInt8(size === 256 ? 0 : size, pos); // Width (0 means 256)
    header.writeUInt8(size === 256 ? 0 : size, pos + 1); // Height
    header.writeUInt8(0, pos + 2); // Color palette
    header.writeUInt8(0, pos + 3); // Reserved
    header.writeUInt16LE(1, pos + 4); // Color planes
    header.writeUInt16LE(32, pos + 6); // Bits per pixel
    header.writeUInt32LE(buffer.length, pos + 8); // Image size
    header.writeUInt32LE(offset, pos + 12); // Image offset
    offset += buffer.length;
  });

  return Buffer.concat([header, ...frames.map((frame) => frame.buffer)]);
}

async function renderPng(svgBuffer, size, { flatten = false } = {}) {
  let pipeline = sharp(svgBuffer, { density: 512 }).resize(size, size, {
    fit: 'contain',
    background: { r: 23, g: 22, b: 20, alpha: 0 },
  });

  if (flatten) {
    pipeline = pipeline.flatten({ background: SOLID_BG });
  }

  return pipeline.png({ compressionLevel: 9 }).toBuffer();
}

const svgBuffer = await fs.readFile(SVG_PATH);

// Full-bleed solid-background PNGs so iOS squircles and Google's circular search badge
// never expose jagged transparent corner slivers.
const pngOutputs = [
  { file: 'favicon-48x48.png', size: 48, flatten: true },
  { file: 'favicon-96x96.png', size: 96, flatten: true },
  { file: 'favicon-144x144.png', size: 144, flatten: true },
  { file: 'apple-touch-icon.png', size: 180, flatten: true },
  { file: 'icon-192x192.png', size: 192, flatten: true },
  { file: 'icon-512x512.png', size: 512, flatten: true },
];

for (const { file, size, flatten } of pngOutputs) {
  const buf = await renderPng(svgBuffer, size, { flatten });
  await fs.writeFile(path.join(PUBLIC_DIR, file), buf);
  console.log(`Generated public/${file} (${size}x${size})`);
}

// Keep subtle rounded corners in favicon.ico for browser tabs/bookmarks.
const icoSizes = [16, 32, 48];
const icoFrames = await Promise.all(
  icoSizes.map(async (size) => ({
    size,
    buffer: await renderPng(svgBuffer, size, { flatten: false }),
  }))
);

await fs.writeFile(path.join(PUBLIC_DIR, 'favicon.ico'), buildIco(icoFrames));
console.log(`Generated public/favicon.ico (${icoSizes.join(', ')})`);
