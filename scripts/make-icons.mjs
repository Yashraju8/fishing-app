// Generates the app icons: a simple fish on the app's dark teal.
import sharp from 'sharp';

const svg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#0b2530"/>
  <path d="M18 50 C30 30, 60 28, 74 50 C60 72, 30 70, 18 50 Z" fill="#7fd1e8"/>
  <path d="M72 50 L88 36 L88 64 Z" fill="#7fd1e8"/>
  <circle cx="34" cy="46" r="3.5" fill="#0b2530"/>
</svg>`;

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  await sharp(Buffer.from(svg(size))).png().toFile(`public/icons/${name}`);
}
console.log('icons written');
