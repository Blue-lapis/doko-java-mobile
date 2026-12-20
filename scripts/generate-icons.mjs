// アイコンPNGを public/favicon.svg から生成する補助スクリプト
// 使い方: `npm i --no-save sharp && node scripts/generate-icons.mjs`（生成済みPNGはコミット済み）
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url));
const targets = [
  ['pwa-192x192.png', 192],
  ['pwa-512x512.png', 512],
  ['apple-touch-icon.png', 180],
];
for (const [name, size] of targets) {
  // iOS は透過部分を黒で塗るため、背景色で全面を塗った正方形にする
  await sharp(svg, { density: 384 })
    .resize(size, size)
    .flatten({ background: '#0f766e' })
    .png()
    .toFile(new URL(`../public/${name}`, import.meta.url).pathname);
  console.log('generated', name);
}
