import * as THREE from 'three';
import { STOPS, type SceneName } from '../stops';
import { Cave, FIRE } from './cave';
import { Forest, pathX } from './forest';
import { U } from './glsl';
import { Grid } from './grid';
import { Island } from './island';
import { MOODS, setMood, type MoodName } from './moods';
import { Range } from './range';
import { PEAKS } from './route';
import { lens } from './view';

type Pose = { p: THREE.Vector3; l: THREE.Vector3 };
type K = { t: number; p: THREE.Vector3; l: THREE.Vector3 };
export type Focus = { lat: number; lon: number; km: number } | null;
const { clamp, lerp, smoothstep, damp } = THREE.MathUtils; const V = () => new THREE.Vector3();
/** Where the head torch finds something: spot in the cave and the note it shows. */
export const FINDS: [string, number, number, number][] = [['tent', -3.9, 0.9, -8.6], ['pot', FIRE.x + 0.98, 0.5, FIRE.z + 0.25], ['falls', 16.5, 9, -36]];

/** Runs the 3D places behind the page: which one is showing, where the camera is, and how the light changes. */
export class World {
  r: THREE.WebGLRenderer; cam = new THREE.PerspectiveCamera(45, 1, 0.05, 3000); range?: Range; forest?: Forest; cave?: Cave; island?: Island;
  quality: number; still: boolean; ready = false; fps = 60; get scale() { return this.fit[this.on]; } onReady?: (profile: number[]) => void; onFail?: () => void; onStop?: (i: number) => void; onWalk?: (walk: number) => void; onFind?: (id: string | null) => void; onProgress?: (f: number) => void; /** Resolves when nothing else is using the graphics chip, so the timing in `rate` is fair. */ quiet?: (on: boolean) => Promise<unknown>; /** The place the visitor is looking at can be drawn. */ onHere?: () => void; /** Set while the loading screen covers everything: one picture is drawn and kept, the rest would be wasted work. */ hidden = false; private peeked = false;
  private stages: { el: HTMLElement; i: number }[] = []; private t = 0; private goal = 0; private covered = false; private last = 0; private raf = 0; private intro = 1; private keys = new Map<string, K[]>();
  private yaw = 0; private pitch = 0; private px = 0; private py = 0; private drag = 0; private dragging: { x: number; y: number; id: number; moved: boolean } | null = null; private torch = V(); private touch = false; private torchOn = 0; private pointerAt = 0;
  private labels: { el: HTMLElement; at: THREE.Vector3; ok: boolean }[] = []; private pins: { el: HTMLElement; at: THREE.Vector3 }[] = []; private focus: Focus = null; private fp: Pose = { p: V(), l: V() }; private fset = false; private off = { x: 0, y: 0, z: 1 }; private calm = 0; private acc = 0; private frames = 0; private stopNow = -1; private walkNow = -1; private find: string | null = null; private slot = 0; private dead = false; private failed = false; private haze = 0;
  constructor(public canvas: HTMLCanvasElement, private labelBox: HTMLElement) {
    this.touch = matchMedia('(pointer:coarse)').matches; this.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8; this.quality = this.touch || innerWidth < 800 || mem <= 4 ? 1 : 2;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.info.autoReset = true;
    this.pic = new THREE.WebGLRenderTarget(4, 4, { samples: this.quality > 1 ? 4 : 0, generateMipmaps: false }); this.spread.pic.value = this.pic.texture;
    const all = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.spread, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D pic;uniform vec4 part;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(pic,min(u*part.xy,part.zw)).rgb,1.);}' })); all.frustumCulled = false; this.sheet.add(all);
    setMood(MOODS.dawn, MOODS.dawn, 0); U.uWhite.value = 1; this.r.setClearColor(0xaebccf); this.size();
    for (const s of STOPS) { const el = document.querySelector<HTMLElement>(`[data-stop="${s.id}"]`); if (el) this.stages.push({ el, i: STOPS.indexOf(s) }); }
    addEventListener('resize', this.size); addEventListener('pointermove', this.move, { passive: true }); addEventListener('pointerdown', this.down); addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up);
    this.read(); this.t = this.goal; void this.load(); this.raf = requestAnimationFrame(this.tick);
  }
  private async load() {
    const pause = (ms = 0) => new Promise((k) => setTimeout(k, ms));
    try {
      const far = (f: number) => this.onProgress?.(f); const g = await Grid.load('knuckles', 100, 1.3, (f) => far(0.08 + f * 0.5)); if (this.dead) return; await pause(); const land = await Range.make(g, this.quality, (f) => far(0.6 + f * 0.28)); if (this.dead) return; this.range = land; this.makeKeys(g); this.peaks(g); await pause(); await this.compile(land.scene); if (this.dead) return; far(0.96); const q: Pose = { p: V(), l: V() }; this.pose(0, 0, q); this.range.prepare(this.r, this.cam); await this.measure('range', q); if (this.dead) return; this.ready = true;
      const v = V(); this.onReady?.(Array.from({ length: 121 }, (_, i) => { this.range!.path.getPointAt(i / 120, v); return g.metres(v.x, v.z); }));
      const idle = () => new Promise<void>((k) => ('requestIdleCallback' in window ? requestIdleCallback(() => k(), { timeout: 1500 }) : setTimeout(k, 300)));
      const order: SceneName[] = STOPS[Math.round(this.goal)].scene === 'cave' ? ['cave', 'forest', 'island'] : STOPS[Math.round(this.goal)].scene === 'island' ? ['island', 'forest', 'cave'] : ['forest', 'cave', 'island'];
      const here = () => this.covered || !!this.show(STOPS[Math.round(this.goal)].scene); let told = here(); if (told) this.onHere?.(); await pause(this.goal < 0.5 ? 900 : 0);
      for (const n of order) { await idle(); if (this.dead) return; if (n === 'forest') { const f = new Forest(this.quality); await this.compile(f.scene); this.forest = f; this.pose(2, 2, q); await this.measure('forest', q); } else if (n === 'cave') { const c = new Cave(this.quality); await this.compile(c.scene); this.cave = c; this.pose(5, 5, q); await this.measure('cave', q); } else { const ig = await Grid.load('island', 1000, 8); await idle(); const s = new Island(ig, this.quality); await this.compile(s.scene); this.island = s; q.p.set(0, 420, 260); q.l.set(0, 0, 0); await this.measure('island', q); this.place(); } if (this.dead) return; if (!told && here()) { told = true; this.onHere?.(); } }
    } catch (e) { this.failed = true; console.warn('The 3D view could not load; showing photos instead.', e); document.documentElement.classList.add('no3d'); this.onFail?.(); }
  }
  /** Build the shaders, then draw once into a tiny hidden picture, so nothing has to load at the moment it is first seen. */
  private async compile(s: THREE.Scene) {
    await this.r.compileAsync(s, this.cam); if (this.dead) return; const parts = s.children.filter((o) => o.type !== 'Group'), groups = s.children.filter((o) => o.type === 'Group'); const all = [...parts, ...groups], see = all.map((o) => o.visible); const cull: [THREE.Object3D, boolean][] = []; s.traverse((o) => { cull.push([o, o.frustumCulled]); o.frustumCulled = false; });
    for (let k = 0; k < all.length; k += 4) { const old = all.map((o) => o.visible); all.forEach((o, i) => (o.visible = i >= k && i < k + 4)); this.r.setRenderTarget(this.tiny); this.r.render(s, this.cam); this.r.setRenderTarget(null); all.forEach((o, i) => (o.visible = old[i])); if (this.ready) await new Promise((q) => setTimeout(q, 20)); }
    all.forEach((o, i) => (o.visible = see[i])); for (const [o, c] of cull) o.frustumCulled = c;
  }
  /** The loading scene already brought the visitor to the first view: start there, with no mist to clear. */
  arrive() { if (this.goal >= 0.5) return false; this.intro = 0; return true; }
  private async measure(n: SceneName, pose: Pose) { await this.quiet?.(true); if (!this.dead) this.rate(n, pose); void this.quiet?.(false); }
  /** How far along the walk the visitor is, 0 to 1. */
  get walked() { return Math.max(0, this.walkNow); }
  private tiny = new THREE.WebGLRenderTarget(4, 4);
  /** Time one full-size picture of a place and choose how finely this machine can draw it. */
  private rate(n: SceneName, pose: Pose) {
    const size = this.r.getDrawingBufferSize(new THREE.Vector2()), k = Math.min(1, 900 / size.x), t = new THREE.WebGLRenderTarget(Math.round(size.x * k), Math.round(size.y * k)), g = this.r.getContext(), px = new Uint8Array(4), c = new THREE.PerspectiveCamera(50, this.cam.aspect, n === 'island' ? 4 : 0.1, 5200); c.position.copy(pose.p); c.lookAt(pose.l); c.updateMatrixWorld(); this.r.setRenderTarget(t); let ms = 0;
    for (let i = 0; i < 3; i++) { const a = performance.now(); this.r.render(this.show(n)!, c); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); ms = performance.now() - a; } this.r.setRenderTarget(null); t.dispose(); const full = ms * (0.35 + 0.65 / (k * k)) * 1.15; this.fit[n] = clamp(Math.sqrt(15 / full), 0.62, 1); this.cost[n] = +full.toFixed(1);
  }
  fit: Record<SceneName, number> = { range: 1, forest: 1, cave: 1, island: 1 }; cost: Partial<Record<SceneName, number>> = {}; private on: SceneName = 'range';
  private makeKeys(g: Grid) {
    STOPS.forEach((s, i) => { const run = s.scene === 'island' ? 'island' : this.runOf(i); const list = this.keys.get(run) ?? []; for (const [u, a, b, c, d, e, f] of s.keys) { if (s.scene === 'range') { const x = g.x(b), z = g.z(a); list.push({ t: i + u, p: new THREE.Vector3(x, Math.max((c / 100) * 1.3, g.y(x, z) + 0.6), z), l: new THREE.Vector3(g.x(e), (f / 100) * 1.3, g.z(d)) }); } else if (s.scene === 'forest') list.push({ t: i + u, p: new THREE.Vector3(a + pathX(c), b, c), l: new THREE.Vector3(d + pathX(f), e, f) }); else list.push({ t: i + u, p: new THREE.Vector3(a, b, c), l: new THREE.Vector3(d, e, f) }); } this.keys.set(run, list); });
  }
  private runOf(i: number) { let a = i; while (a > 0 && STOPS[a - 1].scene === STOPS[i].scene) a--; return `${STOPS[i].scene}${a}`; }
  private pose(t: number, i: number, out: Pose) {
    const k = this.keys.get(this.runOf(i)); if (!k) return; let a = 0; while (a < k.length - 2 && k[a + 1].t < t) a++; const A = k[a], B = k[Math.min(a + 1, k.length - 1)]; if (A === B) { out.p.copy(A.p); out.l.copy(A.l); return; }
    const u = clamp((t - A.t) / (B.t - A.t), 0, 1), P = k[Math.max(0, a - 1)], N = k[Math.min(k.length - 1, a + 2)], h = B.t - A.t; const m0 = 1 / Math.max(1e-3, B.t - P.t), m1 = 1 / Math.max(1e-3, N.t - A.t), u2 = u * u, u3 = u2 * u;
    for (const f of ['p', 'l'] as const) for (const c of ['x', 'y', 'z'] as const) { const d0 = P === A ? (B[f][c] - A[f][c]) / h : (B[f][c] - P[f][c]) * m0, d1 = N === B ? (B[f][c] - A[f][c]) / h : (N[f][c] - A[f][c]) * m1; out[f][c] = (2 * u3 - 3 * u2 + 1) * A[f][c] + (u3 - 2 * u2 + u) * h * d0 + (-2 * u3 + 3 * u2) * B[f][c] + (u3 - u2) * h * d1; }
  }
  private peaks(g: Grid) { for (const [name, h, la, lo] of PEAKS) { const el = document.createElement('div'); el.className = 'peak'; el.innerHTML = `<b>${name}</b> ${h}`; this.labelBox.append(el); const x = g.x(lo), z = g.z(la); this.labels.push({ el, at: new THREE.Vector3(x, (parseFloat(h.replace(/\D/g, '')) / 100) * 1.3 + 0.35, z), ok: false }); } }
  setPins(list: { el: HTMLElement; lat: number; lon: number }[]) { this.pinSrc = list; this.place(); }
  private pinSrc: { el: HTMLElement; lat: number; lon: number }[] = [];
  private place() { const g = this.island?.g; if (!g) return; this.pins = this.pinSrc.map(({ el, lat, lon }) => { const x = g.x(lon), z = g.z(lat); return { el, at: new THREE.Vector3(x, Math.max(0, g.y(x, z)) + 1.5, z) }; }); }
  setFocus(f: Focus) { this.focus = f; }
  poke() { if (this.cave) this.cave.burst.value = 1.1; }
  size = () => { const w = innerWidth, h = this.canvas.clientHeight || innerHeight; const cap = this.quality > 1 ? 2.4e6 : 1.15e6; const d = Math.min(devicePixelRatio || 1, 1.75), k = Math.min(1, Math.sqrt(cap / (w * h * d * d))); this.r.setPixelRatio(d * k); this.r.setSize(w, h, false); this.cam.aspect = w / h;
    const b = this.r.getDrawingBufferSize(new THREE.Vector2()); if (this.pic.width !== b.x || this.pic.height !== b.y) this.pic.setSize(b.x, b.y); };
  /** Everything is drawn into a corner of this fixed picture and then spread over the canvas. Resizing a canvas can freeze a small graphics chip for a second; using less of the picture costs nothing. */
  private pic: THREE.WebGLRenderTarget; private spread = { pic: { value: null as THREE.Texture | null }, part: { value: new THREE.Vector4(1, 1, 1, 1) } }; private sheet = new THREE.Scene(); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private draw(sc: THREE.Scene) {
    const { width: W, height: H } = this.pic, w = Math.round(W * this.scale), h = Math.round(H * this.scale); this.pic.viewport.set(0, 0, w, h); this.pic.scissor.set(0, 0, w, h); this.pic.scissorTest = true; this.spread.part.value.set(w / W, h / H, (w - 0.5) / W, (h - 0.5) / H);
    this.r.setRenderTarget(this.pic); this.r.render(sc, this.cam); this.r.setRenderTarget(null); this.r.render(this.sheet, this.flat);
  }
  private read() {
    const y = innerHeight / 2; let best = 1e9, goal = this.goal, seen = false;
    for (const { el, i } of this.stages) { const b = el.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) seen = true; const h = b.height, v = clamp(y - b.top, 0, h), a = Math.min(h / 2, innerHeight * 0.85), u = v < a ? (0.5 * v) / a : h - v < a ? 1 - (0.5 * (h - v)) / a : 0.5, d = y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0; if (d < best) { best = d; goal = i - 0.5 + u; } }
    this.goal = clamp(goal, 0, STOPS.length - 0.501); this.covered = !seen;
  }
  private move = (e: PointerEvent) => { this.px = (e.clientX / innerWidth) * 2 - 1; this.py = -(e.clientY / innerHeight) * 2 + 1; this.pointerAt = performance.now(); const g = this.dragging; if (g && e.pointerId === g.id) { const dx = e.clientX - g.x; if (!g.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - g.y)) { g.moved = true; document.documentElement.classList.add('looking'); } if (g.moved && !(this.touch && this.torchOn > 0.5)) { this.drag = clamp(this.drag + (dx / innerWidth) * 1.5, -0.95, 0.95); g.x = e.clientX; } } };
  private down = (e: PointerEvent) => { const el = e.target as HTMLElement; if (!el.closest?.('[data-stop]') || el.closest('a,button,input,select,textarea,label,.panel,.finder-list,.camp-form')) return; if (STOPS[Math.round(this.t)].scene === 'island') return; this.dragging = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; this.px = (e.clientX / innerWidth) * 2 - 1; this.py = -(e.clientY / innerHeight) * 2 + 1; this.pointerAt = performance.now(); };
  private up = (e: PointerEvent) => { const g = this.dragging; this.dragging = null; document.documentElement.classList.remove('looking'); if (!g || g.moved || this.slot !== 2) return; const v = V().copy(FIRE).project(this.cam); if (Math.hypot(((v.x + 1) / 2) * innerWidth - e.clientX, ((1 - v.y) / 2) * innerHeight - e.clientY) < 110) this.poke(); };
  private show(name: SceneName) { return name === 'range' ? this.range?.scene : name === 'forest' ? this.forest?.scene : name === 'cave' ? this.cave?.scene : this.island?.scene; }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const raw = now - (this.last || now); const dt = clamp(raw / 1000, 0, 0.1); this.last = now; this.read(); if (document.hidden || this.failed || !this.ready || this.covered) { this.frames = 0; this.acc = 0; if (this.covered) this.t = this.goal; return; }
    if (this.hidden && this.peeked) { this.t = this.goal; this.frames = 0; this.acc = 0; return; } if (this.show(STOPS[Math.round(this.goal)].scene)) this.peeked = true;
    U.uTime.value += dt; const jump = Math.abs(this.goal - this.t) > 1.6; if (jump) { this.haze = 1; this.t = this.goal; } this.t = this.still ? this.goal : damp(this.t, this.goal, 5.5, dt); this.haze = Math.max(0, this.haze - dt * 1.3);
    const i = clamp(Math.round(this.t), 0, STOPS.length - 1), s = STOPS[i], u = this.t - i, j = clamp(i + (u >= 0 ? 1 : -1), 0, STOPS.length - 1), n = STOPS[j], same = this.runOf(i) === this.runOf(j) && i !== j, edge = 0.5 - Math.abs(u); const sc = this.show(s.scene);
    // light: blend to the neighbour in the same place, or hide the change of place in mist
    const m = same ? 0.5 * smoothstep(Math.abs(u), 0.12, 0.5) : 0; setMood(MOODS[s.mood as MoodName], MOODS[n.mood as MoodName], m); this.intro = Math.max(0, this.intro - dt / (this.still ? 0.4 : 2.6));
    let white = same || i === j ? 0 : 1 - smoothstep(edge, 0.03, 0.2); if (s.id === 'plan' || (s.id === 'treks' && u > 0)) white = 0; white = Math.max(white, this.intro ** 1.5, sc ? this.haze : 1); U.uWhite.value = white;
    if (this.on !== s.scene && sc) { this.on = s.scene; this.frames = 0; this.acc = 0; } else this.pace(raw);
    const c = this.cam, P = this.now; const narrow = innerWidth / innerHeight < 1.05; c.fov = lens(lerp(s.fov, same ? n.fov : s.fov, m), innerWidth / innerHeight, s.scene === 'range' ? 21 : 24);
    if (s.scene === 'island') this.islandPose(P, dt); else { this.pose(this.t, i, P); this.fset = false; }
    if (this.intro > 0 && s.id === 'top' && !this.still) { const e = this.intro ** 2.2; P.p.x -= 9 * e; P.p.y += 3.5 * e; P.p.z += 6 * e; }
    if (s.scene === 'range' && this.range) { const g = this.range.g; P.p.y = Math.max(P.p.y, g.y(P.p.x, P.p.z) + 0.9); }
    // look around: the pointer leans the view a little, dragging turns it
    if (!this.dragging && !this.still) this.drag = damp(this.drag, 0, Math.abs(this.goal - this.t) > 0.02 ? 2.5 : 0.25, dt); const lean = this.touch && s.id === 'night' ? 5.5 : this.touch || this.still ? 0 : 1; this.yaw = damp(this.yaw, -this.px * 0.05 * lean + this.drag, 5, dt); this.pitch = damp(this.pitch, this.py * 0.028 * lean, 5, dt);
    c.position.copy(P.p); if (s.scene === 'forest' && !this.still) c.position.y += Math.sin(this.t * 38) * 0.035; c.lookAt(P.l); if (s.scene !== 'island') { c.rotateOnWorldAxis(UP, this.yaw); c.rotateX(this.pitch); }
    c.near = s.scene === 'island' ? 4 : s.scene === 'range' ? 0.12 : 0.06; c.far = s.scene === 'island' ? 3000 : s.scene === 'range' ? 700 : 5200; this.frameShift(s.id, narrow, dt); c.updateMatrixWorld();
    if (s.scene === 'cave') this.night(s.id, dt); else { U.uTorch.value.w = 0; U.uFire.value.w = 0; this.setFind(null); } this.slot = s.scene === 'cave' ? 2 : 0;
    const w = clamp(lerp(s.walk[0], s.walk[1], clamp(u + 0.5, 0, 1)), 0, 1); if (this.range) { this.range.walk.value = w; } if (i !== this.stopNow) { this.stopNow = i; this.onStop?.(i); } if (Math.abs(w - this.walkNow) > 0.0004) { this.walkNow = w; this.onWalk?.(w); }
    if (s.scene === 'range') this.range!.prepare(this.r, c); this.mark(s.scene, white); this.draw(sc ?? this.range!.scene);
  };
  private now: Pose = { p: V(), l: V() };
  private islandPose(P: Pose, dt: number) {
    const g = this.island?.g; if (!g) { P.p.set(0, 400, 300); P.l.set(0, 0, 0); return; } const f = this.focus, half = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)); const wide = this.win.w / innerWidth, tall = this.win.h / innerHeight; const need = f ? f.km : 470, d = Math.max(need / 2 / half / tall, (need * 0.56) / 2 / (half * this.cam.aspect) / wide) * (f ? 1 : 1.02); const el = f ? 0.72 : 1.02, sway = this.still ? 0 : Math.sin(U.uTime.value * 0.05) * 0.1 + this.px * 0.05;
    const l = this.tmp.set(f ? g.x(f.lon) : g.x(80.72), 0, f ? g.z(f.lat) : g.z(7.72)); const p = this.tmp2.set(l.x + Math.sin(sway) * Math.cos(el) * d, Math.sin(el) * d, l.z + Math.cos(sway) * Math.cos(el) * d); if (!this.fset) { this.fp.p.copy(p); this.fp.l.copy(l); this.fset = true; } const k = this.still ? 1 : 1 - Math.exp(-dt * 2.4); this.fp.p.lerp(p, k); this.fp.l.lerp(l, k); P.p.copy(this.fp.p); P.l.copy(this.fp.l);
  }
  private tmp = V(); private tmp2 = V(); win = { x: 0, y: 0, w: 1, h: 1 }; private mapEl = document.querySelector('.finder-map');
  /** Keep the subject clear of the text: shift the picture instead of covering it. */
  private frameShift(id: string, narrow: boolean, dt: number) {
    const W = innerWidth, H = this.canvas.clientHeight || innerHeight; this.win = { x: 0, y: 0, w: W, h: H }; if (id === 'treks') { const el = this.mapEl; if (el) { const b = el.getBoundingClientRect(); this.win = { x: b.left, y: b.top, w: b.width, h: b.height }; } } else if (id === 'top') this.win = { x: 0, y: 0, w: W, h: H }; else if (id === 'plan') this.win = narrow ? { x: 0, y: 0, w: W, h: H * 0.5 } : { x: 0, y: 0, w: W * 0.62, h: H }; else this.win = narrow ? { x: 0, y: 0, w: W, h: H * 0.56 } : { x: W * 0.2, y: 0, w: W * 0.8, h: H };
    const x = W / 2 - (this.win.x + this.win.w / 2), y = H / 2 - (this.win.y + this.win.h / 2); const k = id === 'treks' ? 1 : 1 - Math.exp(-dt * 4); this.off.x += (x - this.off.x) * k; this.off.y += (y - this.off.y) * k; this.cam.setViewOffset(W, H, this.off.x, this.off.y, W, H);
  }
  private night(id: string, dt: number) {
    const on = id === 'night' ? 1 : id === 'plan' ? 0.5 : 0; const u = this.t - Math.round(this.t); const dark = id === 'plan' ? 1 : id === 'night' ? 1 : smoothstep(u, 0.1, 0.5) * 0.6 + 0.3; this.torchOn = damp(this.torchOn, on, 3, dt); const idle = performance.now() - this.pointerAt > 4500; const T = U.uTime.value;
    const nx = idle ? Math.sin(T * 0.35) * 0.62 + 0.12 : this.px, ny = idle ? Math.sin(T * 0.53) * 0.3 : this.py; const v = this.tmp.set(nx, ny, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); if (!this.torch.lengthSq()) this.torch.copy(v); this.torch.lerp(v, 1 - Math.exp(-dt * (idle ? 2 : 11))).normalize(); U.uTorch.value.set(this.torch.x, this.torch.y, this.torch.z, this.torchOn * 2.1); this.cave?.tick(dark, dt);
    let f: string | null = null; if (id === 'night' && this.torchOn > 0.5) for (const [name, x, y, z] of FINDS) { const q = this.tmp.set(x, y, z).sub(this.cam.position).normalize(); if (q.dot(this.torch) > 0.986) f = name; } this.setFind(f);
  }
  private setFind(f: string | null) { if (f !== this.find) { this.find = f; this.onFind?.(f); } }
  private mark(scene: SceneName, white: number) {
    const W = innerWidth, H = this.canvas.clientHeight || innerHeight; const v = this.tmp; const on = scene === 'range' && white < 0.25; if (this.r.info.render.frame % 10 === 0 && on) for (const l of this.labels) l.ok = this.range!.sees(this.cam.position, l.at) && l.at.distanceTo(this.cam.position) < 145;
    if (on && ++this.markAt % 6 === 0) this.busy = this.panels.map((e) => e.getBoundingClientRect()).filter((b) => b.bottom > 0 && b.top < H); const busy = this.busy; if (scene !== 'range' && !this.labelsOn) { if (scene !== 'island') return; } const used: [number, number][] = [];
    for (const l of this.labels) { v.copy(l.at).project(this.cam); const x = ((v.x + 1) / 2) * W, y = ((1 - v.y) / 2) * H; let ok = on && l.ok && v.z < 1 && x > 60 && x < W - 165 && y > 110 && y < H * 0.72; if (ok && busy.some((b) => x > b.left - 70 && x < b.right + 70 && y > b.top - 60 && y < b.bottom + 20)) ok = false; if (ok && used.some(([a, b]) => Math.abs(a - x) < 150 && Math.abs(b - y) < 46)) ok = false; if (ok) used.push([x, y]); l.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; l.el.classList.toggle('on', ok); }
    this.labelsOn = used.length > 0; if (scene === 'island') for (const p of this.pins) { v.copy(p.at).project(this.cam); p.el.style.transform = `translate3d(${(((v.x + 1) / 2) * W - this.win.x).toFixed(1)}px,${(((1 - v.y) / 2) * H - this.win.y).toFixed(1)}px,0)`; p.el.classList.toggle('on', white < 0.3); }
  }
  /** Draw a smaller picture if this place still runs slowly, and a finer one again when there is room. */
  private pace(ms: number) { if (ms > 120 || !this.island) return; this.acc += ms; if (++this.frames < 24) return; const a = this.acc / this.frames; this.fps = 1000 / a; this.frames = 0; this.acc = 0; const f = this.fit, n = this.on; if (a > 21 && f[n] > 0.62) { f[n] = Math.max(0.62, f[n] * clamp(Math.sqrt(16 / a), 0.8, 0.94)); this.top[n] = f[n] * 1.04; this.calm = 0; } else if (a < 17.3 && f[n] < this.top[n] && ++this.calm > 14) { f[n] = Math.min(this.top[n], f[n] * 1.08); this.calm = 0; } }
  private top: Record<SceneName, number> = { range: 1, forest: 1, cave: 1, island: 1 };
  private markAt = 0; private busy: DOMRect[] = []; private labelsOn = true; private panels = [...document.querySelectorAll('.panel')];
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); removeEventListener('resize', this.size); removeEventListener('pointermove', this.move); removeEventListener('pointerdown', this.down); removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up); this.labelBox.innerHTML = ''; this.pic.dispose(); this.r.dispose(); }
}
const UP = new THREE.Vector3(0, 1, 0);
