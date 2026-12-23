import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Tour } from '../../shared/enquiry.js';
import type { World } from '../world/world';
import { loading } from '../loading/control';
import { goBack } from '../loading/place';
import { Sound } from '../sound';
import { STOPS } from '../stops';
import { Finder } from './Finder';
import { Footer } from './Footer';
import { Nav } from './Nav';
import { Photos } from './Photos';
import { Plan } from './Plan';
import { Profile } from './Profile';
import { Kit, Reviews, Team } from './Sections';
import { Sheet } from './Sheet';
import { Finds, Panel, Stop, Zoom } from './Stops';
import { STAR, TOURS, money } from './data';

export const go = (id: string) => { const el = document.querySelector<HTMLElement>(`[data-stop="${id}"], #${id}`); if (!el) return; const still = matchMedia('(prefers-reduced-motion:reduce)').matches; const b = el.getBoundingClientRect(), y = scrollY + b.top + (el.dataset.stop && !['top', 'treks', 'plan'].includes(id) ? Math.max(0, b.height - innerHeight) * 0.55 : 0); scrollTo({ top: id === 'top' ? 0 : y + 1, behavior: still || Math.abs(y - scrollY) > innerHeight * 4 ? 'auto' : 'smooth' }); };
const fromHash = () => TOURS.find((t) => `#trek/${t.id}` === location.hash) ?? null;

export const App = () => {
  const canvas = useRef<HTMLCanvasElement>(null), labels = useRef<HTMLDivElement>(null), sound = useRef(new Sound());
  const [world, setWorld] = useState<World | null>(null), [profile, setProfile] = useState<number[]>([]), [at, setAt] = useState(0), [loaded, setLoaded] = useState(0), [ready, setReady] = useState(false);
  const [find, setFind] = useState<string | null>(null), [found, setFound] = useState<string[]>([]), [people, setPeople] = useState(2), [trek, setTrek] = useState<Tour | null>(null), [open, setOpen] = useState<Tour | null>(fromHash), [zoom, setZoom] = useState<{ list: string[]; i: number } | null>(null), [noise, setNoise] = useState(false);

  useLayoutEffect(() => goBack(!loading.open), []);
  useEffect(() => {
    let w: World | null = null, gone = false; const off = () => { document.documentElement.classList.add('no3d'); setReady(true); loading.close(); };
    const test = document.createElement('canvas').getContext('webgl2'); if (!test) { off(); return; } test.getExtension('WEBGL_lose_context')?.loseContext();
    import('../world/world').then(({ World }) => { if (gone || !canvas.current || !labels.current) return; w = new World(canvas.current, labels.current); w.onProgress = (f) => { setLoaded(Math.round(f * 100) / 100); loading.to(f); }; w.quiet = loading.quiet; w.onFail = loading.close; w.onReady = (p) => { setProfile(p); setReady(true); }; w.hidden = loading.open; w.onHere = () => { const v = w!; loading.finish(loading.open && v.arrive(), () => { v.hidden = false; }); }; w.onStop = setAt; w.onFind = (f) => { setFind(f); if (f) setFound((l) => (l.includes(f) ? l : [...l, f])); }; setWorld(w); if (import.meta.env.DEV || location.search.includes('debug')) (window as unknown as { world: World }).world = w; }).catch(off);
    return () => { gone = true; w?.dispose(); };
  }, []);
  useEffect(() => { sound.current.place(STOPS[at].id); }, [at]);
  useEffect(() => { const h = () => setOpen(fromHash()); addEventListener('popstate', h); addEventListener('hashchange', h); return () => { removeEventListener('popstate', h); removeEventListener('hashchange', h); }; }, []);
  const show = useCallback((t: Tour | null) => { setOpen(t); history[t && !location.hash ? 'pushState' : 'replaceState'](null, '', t ? `#trek/${t.id}` : location.pathname + location.search); }, []);
  const ask = useCallback((t: Tour | null) => { setTrek(t); show(null); requestAnimationFrame(() => { go('plan'); setTimeout(() => document.querySelector<HTMLInputElement>('.camp-form input[name=name]')?.focus({ preventScroll: true }), 500); }); }, [show]);
  const [jump, setJump] = useState<{ region: string } | null>(null), region = useCallback((id: string) => { setJump({ region: id }); go('treks'); document.querySelector<HTMLElement>('#treks-title')?.focus({ preventScroll: true }); }, []);
  const look = useCallback((n: string) => setZoom({ list: [n], i: 0 }), []), wide = useCallback((list: string[], i: number) => setZoom({ list, i }), []);

  return (
    <>
      <a className="skip" href="#treks" onClick={(e) => { e.preventDefault(); go('treks'); document.querySelector<HTMLElement>('#treks-title')?.focus(); }}>Skip to the list of treks</a>
      <Nav noise={noise} onNoise={() => { sound.current.set(!noise); setNoise(!noise); }} onPlan={() => ask(trek)} />
      <div className="sky" aria-hidden="true"><canvas ref={canvas} /><div className="peaks" ref={labels} /></div>
      <main>
        <section className="stop top" data-stop="top" aria-label="Welcome">
          <div className="hero">
            <h1>Walk the Knuckles before you pack</h1>
            <p>These are the real mountains, shaped from satellite height data. Scroll to walk our 3-day trek from Bambarella to Ranamure, then choose from {TOURS.length} guided treks and tours across Sri Lanka.</p>
            <div className="acts"><button className="btn" onClick={() => go('treks')}>Find my trek</button><button className="btn ghost" onClick={() => go('tea')}>Start walking</button></div>
          <p className="hint" data-on={ready || undefined}>{ready ? <><span className="fine">Drag sideways to look around</span><span className="coarse">Swipe sideways to look around</span></> : loaded > 0 ? `The mist is clearing, ${Math.round(loaded * 100)}%` : 'The mist is clearing'}</p>
          </div>
        </section>
        <Stop id="tea" onLook={look} /><Stop id="forest" onLook={look} /><Stop id="hut" onLook={look} /><Stop id="falls" onLook={look} /><Stop id="cave" onLook={look} />
        <Finds find={find} found={found} />
        <Stop id="grass" onLook={look} /><Stop id="paddy" onLook={look} />
        <section className="stop" data-stop="rise" aria-label="The whole trek"><div className="hold"><Panel>
          <h2>You just walked 32 km. Do it for real from {money(STAR.from)} each.</h2>
          <p>That is the price per person for four or more. Guide, transport from Kandy, tickets, camping gear, leech socks and 8 main meals are included.</p>
          <div className="acts"><button className="btn" onClick={() => show(STAR)}>See this trek</button><button className="btn ghost" onClick={() => go('treks')}>See the whole island</button></div>
        </Panel></div></section>
        <Finder jump={jump} world={world} people={people} setPeople={setPeople} onOpen={show} />
        <Photos onLook={wide} />
        <Kit /><Reviews onOpen={show} /><Team />
        <Plan trek={trek} setTrek={setTrek} people={people} setPeople={setPeople} />
      </main>
      <Footer onRegion={region} />
      <Profile heights={profile} world={world} stop={STOPS[at].id} />
      {open && <Sheet key={open.id} tour={open} people={people} setPeople={setPeople} onClose={() => show(null)} onAsk={ask} onLook={wide} />}
      {zoom && <Zoom {...zoom} onMove={(i) => setZoom({ ...zoom, i })} onClose={() => setZoom(null)} />}
    </>
  );
};
