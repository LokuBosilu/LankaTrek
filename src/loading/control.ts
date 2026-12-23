import { goBack } from './place';
import type { FromScene, ToScene } from './worker';

/** The loading screen stays for at least this long, so the walk can be followed. Anyone in a hurry can press the button. */
export const LEAST = 3000;

type Look = { f: number; open: boolean; done: boolean };
const root = document.documentElement, box = document.getElementById('loading'), page = document.getElementById('root'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let opened = 0, meet = false; const left = () => Math.max(0, opened + LEAST - performance.now()); let shown: (() => void) | null = null;
let look: Look = { f: 0, open: !!box, done: false }, scene: Worker | null = null, live = false, held: (() => void) | null = null; const hear = new Set<() => void>(); const set = (n: Partial<Look>) => { look = { ...look, ...n }; hear.forEach((h) => h()); };
const tell = (m: ToScene, give: Transferable[] = []) => scene?.postMessage(m, give);
const size = () => { const c = box!.querySelector('.map')!; return { w: c.clientWidth, h: c.clientHeight, dpr: devicePixelRatio || 1 }; }, resize = () => tell({ type: 'size', ...size() });

/** Gives the page back: it can be scrolled, clicked and tabbed through again. */
const free = () => { root.classList.remove('locked', 'loading'); if (page) page.inert = false; goBack(true); };
const gone = () => { scene?.terminate(); scene = null; removeEventListener('resize', resize); box?.remove(); };
const close = () => { if (!look.open) return; set({ open: false }); held?.(); free(); shown?.(); if (!box) return; box.classList.add('fade'); setTimeout(gone, still ? 250 : 750); };
/** The camera has come down to the first view: let the real mountains appear under the lines. Further down the page there is nothing to line up with, so it just fades. */
const arrive = () => { if (!look.open) return; if (!live || still || !meet) return close(); set({ open: false }); free(); shown?.(); box!.classList.add('lift'); setTimeout(gone, 4000); };

/** The loading screen: opens with the page, follows the real progress, and always lets go. */
export const loading = {
  get open() { return look.open; }, now: () => look, listen: (h: () => void) => { hear.add(h); return () => { hear.delete(h); }; }, close,
  to: (f: number) => { if (!live) set({ f: Math.max(look.f, f) }); tell({ type: 'to', f }); },
  /** Holds the scene still while the page measures how fast this machine draws, then lets it go on. */
  quiet: (on: boolean) => { if (!on) { tell({ type: 'go' }); return Promise.resolve(); } return live && look.open ? new Promise<void>((k) => { held = k; tell({ type: 'hold' }); setTimeout(k, 400); }) : Promise.resolve(); },
  /** Everything is ready. `match`: the page opens on the view the camera flies to. `then` runs when the page comes into sight. */
  finish: (match: boolean, then: () => void) => { if (!look.open) return then(); meet = match; shown = then; if (!live) { setTimeout(() => { set({ f: 1 }); setTimeout(close, 250); }, Math.max(0, left() - 250)); return; } tell({ type: 'end' }); setTimeout(() => look.open && close(), left() + 5000); },
};

export const openLoading = () => {
  opened = performance.now();
  if (!box) return; if (location.hash.length > 1) { set({ open: false }); requestAnimationFrame(free); box.remove(); return; } // a link to one trek opens straight away
  root.classList.add('locked', 'loading'); if (page) page.inert = true;
  const canvas = box.querySelector('canvas'), src = root.dataset.scene && root.dataset.scene + (location.search.includes('debug') ? '?debug' : ''); if (!canvas?.transferControlToOffscreen || !src || typeof Worker === 'undefined') return; // older browsers keep the flat map
  try {
    scene = new Worker(src, { type: 'module' }); const off = () => { live = false; held?.(); scene?.terminate(); scene = null; }; scene.onerror = off;
    scene.onmessage = ({ data: m }: MessageEvent<FromScene>) => { if (m.type === 'drawn') { live = true; box.classList.add('live'); } else if (m.type === 'at') set({ f: m.f }); else if (m.type === 'held') held?.(); else if (m.type === 'arrived') arrive(); else if (m.type === 'gone') gone(); else off(); };
    const o = canvas.transferControlToOffscreen(); tell({ type: 'start', canvas: o, still, least: LEAST, ...size() }, [o]); addEventListener('resize', resize);
  } catch (e) { console.warn('The loading scene could not start; the flat map stays.', e); scene = null; }
};
