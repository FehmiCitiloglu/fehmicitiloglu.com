import sharp from 'sharp';
import path from 'node:path';

const width = 1200;
const height = 630;

async function roundedIcon(filePath, size, radius) {
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`
  );
  return sharp(filePath)
    .resize(size, size, { fit: 'cover' })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

const bgSvg = Buffer.from(`
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="#F4F1EA"/>
  <!-- Architectural hairline grid -->
  <line x1="64" y1="56" x2="1136" y2="56" stroke="#D5CEC0" stroke-width="1"/>
  <line x1="64" y1="574" x2="1136" y2="574" stroke="#D5CEC0" stroke-width="1"/>
  <line x1="64" y1="56" x2="64" y2="574" stroke="#D5CEC0" stroke-width="1"/>
  <line x1="1136" y1="56" x2="1136" y2="574" stroke="#D5CEC0" stroke-width="1"/>
  <line x1="808" y1="56" x2="808" y2="574" stroke="#D5CEC0" stroke-width="1"/>
  <line x1="64" y1="138" x2="1136" y2="138" stroke="#D5CEC0" stroke-width="1"/>
  <line x1="64" y1="490" x2="808" y2="490" stroke="#D5CEC0" stroke-width="1"/>

  <!-- Top bar -->
  <rect x="92" y="80" width="38" height="38" rx="8" fill="#171614"/>
  <text x="111" y="106" text-anchor="middle" font-family="Georgia, serif" font-size="20" font-weight="700" fill="#F4F1EA">FÇ</text>
  <text x="148" y="105" font-family="Menlo, Monaco, monospace" font-size="16" letter-spacing="1.8" fill="#57534A">FEHMICITILOGLU.COM</text>
  <circle cx="842" cy="99" r="5" fill="#245944"/>
  <text x="858" y="105" font-family="Menlo, Monaco, monospace" font-size="14" letter-spacing="1.4" fill="#57534A">INDEX / CATALOG 2026</text>

  <!-- Main editorial title -->
  <text x="96" y="210" font-family="Menlo, Monaco, monospace" font-size="15" letter-spacing="2.2" fill="#C4491D">SOFTWARE ENGINEER &amp; PRODUCT BUILDER</text>
  <text x="94" y="294" font-family="Georgia, Times New Roman, serif" font-size="74" fill="#171614">Fehmi Çitiloğlu</text>
  <text x="96" y="356" font-family="Helvetica Neue, Arial, sans-serif" font-size="26" fill="#433F37">Offline-first mobile apps, tactile puzzle games,</text>
  <text x="96" y="394" font-family="Helvetica Neue, Arial, sans-serif" font-size="26" fill="#433F37">Rust utilities, and open-source developer tools.</text>

  <!-- Bottom channels bar -->
  <text x="96" y="538" font-family="Menlo, Monaco, monospace" font-size="15" fill="#171614">App Store  ·  Google Play  ·  GitHub  ·  LinkedIn  ·  Medium</text>

  <!-- Right column header -->
  <text x="842" y="182" font-family="Menlo, Monaco, monospace" font-size="13" letter-spacing="1.6" fill="#57534A">PUBLISHED APPS</text>
  <text x="842" y="538" font-family="Menlo, Monaco, monospace" font-size="13" fill="#57534A">iOS · Android · macOS · Web</text>
</svg>
`);

const icons = [
  { file: 'public/images/apps/tiny-planet-engineer.jpg', x: 842, y: 210 },
  { file: 'public/images/apps/tomevo.png', x: 976, y: 210 },
  { file: 'public/images/apps/ripple-grove.png', x: 842, y: 344 },
  { file: 'public/images/apps/daily-alarm.png', x: 976, y: 344 },
];

const overlays = await Promise.all(
  icons.map(async ({ file, x, y }) => ({
    input: await roundedIcon(path.resolve(file), 116, 24),
    left: x,
    top: y,
  }))
);

await sharp(bgSvg)
  .composite(overlays)
  .png({ compressionLevel: 9 })
  .toFile('public/og-image.png');

console.log('Generated public/og-image.png (1200x630)');
