// Draws the real skyline of the Knuckles Range for the footer, as three layers of ridges seen from the south.
// Run it again if knuckles.bin changes: node scripts/skyline.mjs
import fs from 'node:fs'; import { gunzipSync } from 'node:zlib';
const { w, h, step, lat0, lat1, km } = JSON.parse(fs.readFileSync('shared/terrain.json')).knuckles, raw = gunzipSync(fs.readFileSync('public/data/knuckles.bin')), n = w * h, H = new Float32Array(n);
for (let y = 0; y < h; y++) { let p = 0; for (let x = 0; x < w; x++) { const i = y * w + x; p += ((raw[i] | (raw[n + i] << 8)) << 16) >> 16; H[i] = p * step; } }
const W = 1600, T = 230, UP = 1.75, px = (m) => ((m / 1000) * W * UP) / km; // heights are drawn 1.75 times taller than life
/** The highest ground between two latitudes, seen from the south. `down` lowers a nearer layer, as when you look from higher up. */
const ridge = (south, north, down) => { const a = Math.round(((lat1 - north) / (lat1 - lat0)) * (h - 1)), b = Math.round(((lat1 - south) / (lat1 - lat0)) * (h - 1)), out = []; for (let x = 0; x < w; x += 4) { let m = 0; for (let y = a; y <= b; y++) m = Math.max(m, H[y * w + x]); out.push([(x / (w - 4)) * W, T - px(m) + down]); } return out; };
const path = (p) => `M0 ${T}` + p.map(([x, y]) => `L${Math.round(x)} ${y.toFixed(1)}`).join('') + `V${T}Z`;
const far = ridge(7.44, 7.6, 0), mid = ridge(7.38, 7.44, 26), near = ridge(7.32, 7.36, 62); const seat = near.filter(([x]) => x > W * 0.52 && x < W * 0.55).reduce((a, b) => (b[1] < a[1] ? b : a));
fs.writeFileSync('src/ui/skyline.json', JSON.stringify({ w: W, h: T, far: path(far), mid: path(mid), near: path(near), hiker: [+(seat[0] / W * 100).toFixed(2), +(seat[1] / T * 100).toFixed(2)] })); for (const [k, p] of Object.entries({ far, mid, near })) console.log(k, Math.min(...p.map((q) => q[1])).toFixed(0), Math.max(...p.map((q) => q[1])).toFixed(0)); console.log('hiker', seat, (fs.statSync('src/ui/skyline.json').size / 1024).toFixed(1), 'KB');
