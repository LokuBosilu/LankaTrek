// Medium photos for the photo walk (900 px wide, cropped to 3:2). Run after scripts/assets.mjs.
import fs from 'node:fs'; import sharp from 'sharp';
const { named } = JSON.parse(fs.readFileSync(new URL('../shared/photos.json', import.meta.url))), dir = new URL('../public/img/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1'); const d = decodeURIComponent(dir);
fs.mkdirSync(d + 'm', { recursive: true }); await Promise.all(Object.values(named).map((n) => sharp(`${d}${n}.webp`).resize(900, 600, { fit: 'cover' }).webp({ quality: 78 }).toFile(`${d}m/${n}.webp`))); console.log('done');
