// Height + land cover + sky visibility -> small gzipped grids for the browser.
import fs from 'node:fs';import { gzipSync } from 'node:zlib';
const load = (n) => ({ m: JSON.parse(fs.readFileSync(`research/dem/${n}.json`)), a: new Float32Array(fs.readFileSync(`research/dem/${n}.f32`).buffer.slice(0)), c: new Uint8Array(fs.readFileSync(`research/dem/${n}.cover`)) });
const build = (name, W, H, sigma, step, floor) => {
  const { m, c } = load(name); const buf = fs.readFileSync(`research/dem/${name}.f32`); const src = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  // knock out single-cell spikes and pits in the source
  const a = new Float32Array(src); const w = m.w, h = m.h;
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const v = []; for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) v.push(src[(y + j) * w + x + i]); v.sort((p, q) => p - q); const med = v[12]; if (Math.abs(src[y * w + x] - med) > 45) a[y * w + x] = med; }
  // gaussian resample
  const o = new Float32Array(W * H); const sx = w / W, sy = h / H, R = Math.ceil(sigma * sx * 2.5);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cx = (x + .5) * sx - .5, cy = (y + .5) * sy - .5; let s = 0, t = 0; for (let j = Math.floor(cy) - R; j <= cy + R + 1; j++) for (let i = Math.floor(cx) - R; i <= cx + R + 1; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const d = ((i - cx) ** 2 + (j - cy) ** 2) / (sigma * sx) ** 2; const g = Math.exp(-d / 2); s += g * Math.max(floor, a[j * w + i]); t += g; } o[y * W + x] = s / t; }
  const cell = m.widthKm * 1000 / W; const ao = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let vis = 0; for (let k = 0; k < 10; k++) { const th = k / 10 * Math.PI * 2, dx = Math.cos(th), dy = Math.sin(th); let mx = 0; for (let r = 1.5; r < 46; r *= 1.45) { const i = Math.round(x + dx * r), j = Math.round(y + dy * r); if (i < 0 || j < 0 || i >= W || j >= H) break; mx = Math.max(mx, (o[j * W + i] - o[y * W + x]) / (r * cell)); } vis += 1 - Math.sin(Math.atan(mx)); } ao[y * W + x] = Math.round(vis / 10 * 255) >> 2 << 2; }
  // heights as horizontal deltas so gzip can squeeze them
  const d = new Int16Array(W * H); let mn = 1e9, mx = -1e9; for (let y = 0; y < H; y++) { let p = 0; for (let x = 0; x < W; x++) { const q = Math.round(o[y * W + x] / step); d[y * W + x] = q - p; p = q; mn = Math.min(mn, q * step); mx = Math.max(mx, q * step); } }
  const lo = Buffer.alloc(W * H), hi = Buffer.alloc(W * H); d.forEach((v, i) => { lo[i] = v & 255; hi[i] = (v >> 8) & 255; });
  const gz = gzipSync(Buffer.concat([lo, hi, Buffer.from(c), Buffer.from(ao)]), { level: 9 }); fs.writeFileSync(`public/data/${name}.bin`, gz);
  console.log(name, W, H, 'min', mn, 'max', mx, (gz.length / 1024).toFixed(0) + ' KB');
  return { w: W, h: H, step, lon0: m.lon0, lat0: m.lat0, lon1: m.lon1, lat1: m.lat1, km: m.widthKm, kmH: m.heightKm };
};
const which = process.argv[2]; const file = 'shared/terrain.json'; const t = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
if (which !== 'island') t.knuckles = build('knuckles', 768, 904, .95, .5, -100);
if (which !== 'knuckles') t.island = build('island', 480, 754, .6, 2, -120);
fs.writeFileSync(file, JSON.stringify(t));
