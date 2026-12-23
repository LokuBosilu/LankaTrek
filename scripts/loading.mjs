// Makes the two small files the loading screen needs from the big height map:
//   public/data/map.bin       a small copy of the mountains, for the 3D map
//   src/loading/contours.svg  contour lines, put straight into the page so there is something to see at once
// Run it again if knuckles.bin changes: node scripts/loading.mjs
import fs from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib';
const info = JSON.parse(fs.readFileSync('shared/terrain.json')).knuckles, { w, h, step } = info, raw = gunzipSync(fs.readFileSync('public/data/knuckles.bin')), n = w * h, H = new Float32Array(n);
for (let y = 0; y < h; y++) { let p = 0; for (let x = 0; x < w; x++) { const i = y * w + x; p += ((raw[i] | (raw[n + i] << 8)) << 16) >> 16; H[i] = p * step; } }
/** The mountains again on a smaller grid, softened so the lines run smoothly. */
const small = (W, D, soft) => { const o = new Float32Array(W * D), k = w / W, R = Math.ceil(k * soft * 2.2); for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const cx = (x + 0.5) * k - 0.5, cy = ((y + 0.5) * h) / D - 0.5; let s = 0, t = 0; for (let j = Math.floor(cy) - R; j <= cy + R + 1; j++) for (let i = Math.floor(cx) - R; i <= cx + R + 1; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const g = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (2 * (soft * k) ** 2)); s += g * H[j * w + i]; t += g; } o[y * W + x] = s / t; } return o; };

const W = 224, D = 264, S = 2, a = small(W, D, 0.6), lo = Buffer.alloc(W * D), hi = Buffer.alloc(W * D);
for (let y = 0; y < D; y++) { let p = 0; for (let x = 0; x < W; x++) { const i = y * W + x, q = Math.round(a[i] / S), d = q - p; p = q; lo[i] = d & 255; hi[i] = (d >> 8) & 255; } }
const gz = gzipSync(Buffer.concat([lo, hi]), { level: 9 }); fs.writeFileSync('public/data/map.bin', gz);
const all = JSON.parse(fs.readFileSync('shared/terrain.json')); all.map = { ...info, w: W, h: D, step: S }; fs.writeFileSync('shared/terrain.json', JSON.stringify(all));

// contour lines: walk the edges of every grid square the height crosses, then join the pieces
const A = 176, B = Math.round((176 * h) / w), g = small(A, B, 0.85), VW = 1000, VH = Math.round((1000 * info.kmH) / info.km), px = (x) => ((x + 0.5) / A) * VW, py = (y) => ((y + 0.5) / B) * VH;
const lines = (level) => {
  const next = new Map(), at = (x, y) => g[y * A + x] - level, put = (a, b) => { (next.get(a) ?? next.set(a, []).get(a)).push(b); (next.get(b) ?? next.set(b, []).get(b)).push(a); }, spot = (k) => { const [d, x, y] = k.split(',').map(Number), p = at(x, y), q = d ? at(x, y + 1) : at(x + 1, y), t = p / (p - q); return d ? [px(x), py(y + t)] : [px(x + t), py(y)]; };
  for (let y = 0; y < B - 1; y++) for (let x = 0; x < A - 1; x++) { const c = [at(x, y) > 0, at(x + 1, y) > 0, at(x + 1, y + 1) > 0, at(x, y + 1) > 0], e = []; if (c[0] !== c[1]) e.push(`0,${x},${y}`); if (c[1] !== c[2]) e.push(`1,${x + 1},${y}`); if (c[3] !== c[2]) e.push(`0,${x},${y + 1}`); if (c[0] !== c[3]) e.push(`1,${x},${y}`); for (let i = 0; i + 1 < e.length; i += 2) put(e[i], e[i + 1]); }
  const out = [], used = new Set(), walk = (s) => { const l = [s]; used.add(s); for (let k = s; ;) { const m = next.get(k)?.find((v) => !used.has(v)); if (!m) { if (l.length > 2 && next.get(k)?.includes(s)) l.push(s); break; } used.add(m); l.push(m); k = m; } return l.map(spot); };
  for (const [k, v] of next) if (v.length === 1 && !used.has(k)) out.push(walk(k)); for (const k of next.keys()) if (!used.has(k)) out.push(walk(k)); return out;
};
const thin = (p, e) => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, at = 0; for (let i = 1; i < p.length - 1; i++) { const d = L < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > m) { m = d; at = i; } } return m > e ? [...thin(p.slice(0, at + 1), e).slice(0, -1), ...thin(p.slice(at), e)] : [a, b]; };
const len = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
const path = (ls) => ls.filter((l) => len(l) > 26).map((l) => { const t = thin(l, 0.7).map(([x, y]) => [Math.round(x), Math.round(y)]); let s = `M${t[0].join(' ')}l`; for (let i = 1; i < t.length; i++) s += `${i > 1 ? ' ' : ''}${t[i][0] - t[i - 1][0]} ${t[i][1] - t[i - 1][1]}`; return s.replace(/ -/g, '-'); }).join('');
const at = [200, 400, 600, 800, 1000, 1200, 1400, 1600, 1800], svg = `<svg viewBox="0 0 ${VW} ${VH}" aria-hidden="true"><path d="${path(at.flatMap(lines))}"/></svg>`;
fs.writeFileSync('src/loading/contours.svg', svg); console.log(`map.bin ${(gz.length / 1024).toFixed(0)} KB, contours.svg ${(svg.length / 1024).toFixed(0)} KB (${(gzipSync(svg).length / 1024).toFixed(0)} KB sent)`);
