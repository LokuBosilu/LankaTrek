import { memo, useEffect, useRef, useState } from 'react';
import { mid } from './data';

const SHOTS: [string, string, number, number][] = [['duwili', 'A guest in front of a tall waterfall', -30, 4], ['explain', 'Trekkers with backpacks in the forest', 30, -6], ['camp', 'A tent on grass under the Knuckles cliffs', -26, -8], ['lakegala', 'Lakegala, a pointed rock peak', 32, 6], ['dinner', 'Dinner by head torch in the hut', -33, 7], ['falltop', 'Standing at the top of a waterfall', 26, -7], ['roots', 'A trekker among hanging roots', -28, -4], ['elephants', 'Elephants in Udawalawe', 34, 5], ['slab', 'Trekkers on a wet rock ledge above the forest', -34, 3], ['leopard', 'A leopard in Yala', 27, -5], ['ridge', 'Sunset over the ridges', -27, -6], ['group', 'A line of trekkers crossing a meadow', 28, 6]];
const GAP = 720, NAMES = SHOTS.map((s) => s[0]);
/** Real photos standing along the path; scrolling walks between them. */
export const Photos = memo(({ onLook }: { onLook: (list: string[], i: number) => void }) => {
  const box = useRef<HTMLElement>(null), title = useRef<HTMLHeadingElement>(null), els = useRef<(HTMLButtonElement | null)[]>([]), [near, setNear] = useState(false), [flat] = useState(() => matchMedia('(prefers-reduced-motion:reduce)').matches);
  useEffect(() => { const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '1200px' }); io.observe(box.current!); return () => io.disconnect(); }, []);
  useEffect(() => {
    if (flat) return; let raf = 0, cur = -1, mx = 0, tx = 0; const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') tx = e.clientX / innerWidth - 0.5; };
    const run = () => { raf = requestAnimationFrame(run); const b = box.current!.getBoundingClientRect(); if (b.bottom < -200 || b.top > innerHeight + 200) return; const goal = Math.max(-0.05, Math.min(1, -b.top / (b.height - innerHeight))); cur = cur < -0.5 ? goal : cur + (goal - cur) * 0.14; mx += (tx - mx) * 0.08; const cam = cur * (GAP * (SHOTS.length - 0.1)); const small = innerWidth < 760; if (title.current) title.current.style.opacity = String(Math.max(0, Math.min(1, 1.7 - cur * 11)));
      els.current.forEach((el, i) => { if (!el) return; const z = cam - i * GAP - 620, k = Math.min(1, Math.max(0, (z + 4200) / 1700)) * Math.min(1, Math.max(0, (640 - z) / 260)); el.style.opacity = k.toFixed(3); el.style.visibility = k < 0.02 ? 'hidden' : 'visible'; el.style.pointerEvents = z > -1500 && k > 0.6 ? 'auto' : 'none'; el.style.zIndex = String(1000 + Math.round(z / 10)); el.style.transform = `translate(-50%,-50%) translate3d(${SHOTS[i][2] * (small ? 0.42 : 1)}vw,${SHOTS[i][3] * (small ? 2.6 : 1.4)}vh,${z.toFixed(1)}px) rotateY(${((SHOTS[i][2] > 0 ? -1 : 1) * 13 + mx * 10).toFixed(2)}deg)`; }); };
    addEventListener('pointermove', move, { passive: true }); raf = requestAnimationFrame(run); return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  }, [flat]);
  return (
    <section className="photos" id="photos" ref={box} data-flat={flat || undefined} aria-labelledby="photos-title"><div className="walk"><h2 id="photos-title" ref={title}>Now the real thing</h2>
      <div className="lane">{SHOTS.map(([n, alt], i) => <button key={n} aria-label={`Open photo: ${alt}`} ref={(el) => { els.current[i] = el; }} onClick={() => onLook(NAMES, i)} onFocus={(e) => { if (flat || !e.currentTarget.matches(':focus-visible')) return; const b = box.current!; scrollTo({ top: b.offsetTop + ((i * GAP + 100) / (GAP * (SHOTS.length - 0.1))) * (b.offsetHeight - innerHeight) }); }}>{near && <img src={mid(n)} alt="" decoding="async" />}</button>)}</div></div></section>
  );
});
