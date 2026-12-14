// Спирали блога → растровые маски WebP (только альфа, цвет даёт CSS --ink). Размеры R; браузер берёт нужный (scripts/blog-ill.ts).
// WebP, не AVIF: на этих линиях WebP-альфа легче AVIF при том же виде; alphaQuality 40 — ниже линии мылятся (замер 14.12.2026).
// Запуск: node scripts/blog-raster.mjs [ключ…] — без ключей все public/blog/*.svg, у которых ещё нет растра; с ключами — пересоздать.
import sharp from 'sharp';
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Размеры = пиксели макета на ретине (1:1 — без размытия тонких линий): узкая карточка 297×2, широкая 447×2, обложка поста 606×2, «Раз вы уже здесь» 212×2.
export const R = [424, 594, 894, 1212];
const DIR = 'public/blog';
export async function raster(k) {
  mkdirSync(`${DIR}/r`, { recursive: true });
  const svg = readFileSync(`${DIR}/${k}.svg`);
  for (const w of R) {
    const a = await sharp(svg, { density: (72 * w) / 2000 }).resize(w, w).ensureAlpha().extractChannel(3).raw().toBuffer();
    const px = Buffer.alloc(w * w * 4);
    for (let i = 0; i < a.length; i++) px[i * 4 + 3] = Math.round(255 * (a[i] / 255) ** 1.5); // ^1.5 — плотность линий как у SVG в браузере
    await sharp(px, { raw: { width: w, height: w, channels: 4 } }).webp({ quality: 50, alphaQuality: 40, effort: 6 }).toFile(`${DIR}/r/${k}-${w}.webp`);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const keys = args.length ? args : readdirSync(DIR).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).filter((k) => !existsSync(`${DIR}/r/${k}-${R.at(-1)}.webp`));
  for (const k of keys) { await raster(k); console.log(k); }
}
