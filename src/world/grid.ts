import * as THREE from 'three';
import info from '../../shared/terrain.json';

export type Info = (typeof info)['knuckles'];
/** A real piece of Sri Lanka: heights in metres, land cover and how much sky each spot sees. */
export class Grid {
  h: Float32Array; cover: Uint8Array; ao: Uint8Array; w: number; d: number; ux: number; uz: number;
  constructor(public info: Info, raw: Uint8Array, public unit: number, public lift: number) {
    const { w, h, step } = info; const n = w * h; this.w = w; this.d = h; this.h = new Float32Array(n);
    for (let y = 0; y < h; y++) { let p = 0; for (let x = 0; x < w; x++) { const i = y * w + x; p += ((raw[i] | (raw[n + i] << 8)) << 16) >> 16; this.h[i] = p * step; } }
    this.cover = raw.subarray(2 * n, 3 * n); this.ao = raw.subarray(3 * n, 4 * n);
    this.ux = (info.km * 1000) / unit; this.uz = (info.kmH * 1000) / unit; // size in world units
  }
  static async load(name: 'knuckles' | 'island', unit: number, lift: number, onBytes?: (f: number) => void) {
    const r = await fetch(`/data/${name}.bin`); if (!r.ok || !r.body) throw new Error('Terrain did not load');
    const total = Number(r.headers.get('content-length')) || 0; let got = 0;
    const counted = r.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(c, k) { got += c.length; if (total) onBytes?.(got / total); k.enqueue(c); } }));
    const buf = await new Response(counted.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return new Grid(info[name], new Uint8Array(buf), unit, lift);
  }
  x(lon: number) { return ((lon - this.info.lon0) / (this.info.lon1 - this.info.lon0) - 0.5) * this.ux; }
  z(lat: number) { return ((this.info.lat1 - lat) / (this.info.lat1 - this.info.lat0) - 0.5) * this.uz; }
  at(ix: number, iy: number) { return this.h[Math.min(this.d - 1, Math.max(0, iy)) * this.w + Math.min(this.w - 1, Math.max(0, ix))]; }
  cell(x: number, z: number) { return Math.min(this.d - 1, Math.max(0, Math.floor((z / this.uz + 0.5) * this.d))) * this.w + Math.min(this.w - 1, Math.max(0, Math.floor((x / this.ux + 0.5) * this.w))); }
  /** Smooth height in metres; the same Catmull-Rom curve the vertex shader uses. */
  metres(x: number, z: number) {
    const gx = (x / this.ux + 0.5) * this.w - 0.5, gz = (z / this.uz + 0.5) * this.d - 0.5; const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const c = (a: number, b: number, d: number, e: number, t: number) => b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
    const r = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) r[j] = c(this.at(ix - 1, iz - 1 + j), this.at(ix, iz - 1 + j), this.at(ix + 1, iz - 1 + j), this.at(ix + 2, iz - 1 + j), fx);
    return c(r[0], r[1], r[2], r[3], fz);
  }
  y(x: number, z: number) { return (this.metres(x, z) / this.unit) * this.lift; }
  heightTex() { const t = new THREE.DataTexture(this.h, this.w, this.d, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; return t; }
  /** xy = ground slope, z = sky seen, w = forest. Second texture: tea, paddy, grass, water. */
  maps(tea: (x: number, z: number, m: number) => number, paddy: (x: number, z: number, m: number) => number) {
    const { w, d } = this, A = new Uint8Array(w * d * 4), B = new Uint8Array(w * d * 4); const sx = (2 * this.ux) / w, sz = (2 * this.uz) / d, k = this.lift / this.unit;
    for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, dx = ((this.at(x + 1, y) - this.at(x - 1, y)) * k) / sx, dz = ((this.at(x, y + 1) - this.at(x, y - 1)) * k) / sz; const l = 1 / Math.hypot(dx, 1, dz);
      const c = this.cover[i], wx = ((x + 0.5) / w - 0.5) * this.ux, wz = ((y + 0.5) / d - 0.5) * this.uz, m = this.h[i];
      const te = tea(wx, wz, m), pa = Math.max(paddy(wx, wz, m), c === 40 ? 1 : 0);
      A[i * 4] = 127.5 - dx * l * 127; A[i * 4 + 1] = 127.5 - dz * l * 127; A[i * 4 + 2] = this.ao[i]; A[i * 4 + 3] = c === 10 || c === 95 ? 255 * (1 - Math.max(te * 0.85, pa)) : 0;
      B[i * 4] = te * 255; B[i * 4 + 1] = pa * 255; B[i * 4 + 2] = c === 30 || c === 20 ? 255 : 0; B[i * 4 + 3] = c === 80 ? 255 : 0;
    }
    return [A, B].map((a) => { const t = new THREE.DataTexture(a, w, d, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; });
  }
}

/** A tile of tree crowns seen from above: slope in xy, height in z, tint in w. Made once, reused for all distant forest. */
export const canopyTile = (size = 512, crowns = 15) => {
  const pts: number[][] = []; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let j = 0; j < crowns; j++) for (let i = 0; i < crowns; i++) pts.push([(i + 0.1 + rnd() * 0.8) / crowns, (j + 0.1 + rnd() * 0.8) / crowns, 0.62 + rnd() * 0.6, rnd()]);
  const H = new Float32Array(size * size), T = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, ci = Math.floor(u * crowns), cj = Math.floor(v * crowns); let best = 0, tint = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const p = pts[((cj + j + crowns) % crowns) * crowns + ((ci + i + crowns) % crowns)]; let dx = Math.abs(u - p[0]), dy = Math.abs(v - p[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const r = (Math.hypot(dx, dy) * crowns) / p[2]; const e = Math.sqrt(Math.max(0, 1 - r * r * 0.9)) * p[2]; if (e > best) { best = e; tint = p[3]; } }
    const a = Math.sin(u * 220 + Math.sin(v * 180) * 2) * Math.sin(v * 230 + Math.sin(u * 160) * 2); H[y * size + x] = best + a * 0.018; T[y * size + x] = tint;
  }
  const D = new Uint8Array(size * size * 4), g = (x: number, y: number) => H[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; D[i] = Math.max(0, Math.min(255, 127.5 - (g(x + 1, y) - g(x - 1, y)) * 900)); D[i + 1] = Math.max(0, Math.min(255, 127.5 - (g(x, y + 1) - g(x, y - 1)) * 900)); D[i + 2] = Math.min(255, g(x, y) * 210); D[i + 3] = T[y * size + x] * 255; }
  const t = new THREE.DataTexture(D, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
};
