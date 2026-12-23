import { useEffect, useMemo, useRef } from 'react';
import type { World } from '../world/world';
import { STOPS } from '../stops';
import { go } from './App';

/** The true height profile of the walk, with the hiker from the logo standing on it. */
export const Profile = ({ heights, world, stop }: { heights: number[]; world: World | null; stop: string }) => {
  const n = heights.length, on = n > 0 && !['top', 'treks', 'plan', 'rise'].includes(stop);
  const { d, y } = useMemo(() => { if (!n) return { d: '', y: () => 0 }; const lo = Math.min(...heights) - 60, hi = Math.max(...heights) + 60; const y = (u: number) => { const f = Math.max(0, Math.min(1, u)) * (n - 1), a = Math.floor(f), b = Math.min(n - 1, a + 1); return 100 - ((heights[a] + (heights[b] - heights[a]) * (f - a) - lo) / (hi - lo)) * 92; }; return { d: heights.map((_, i) => `${i ? 'L' : 'M'}${((i / (n - 1)) * 1000).toFixed(1)} ${y(i / (n - 1)).toFixed(1)}`).join(''), y }; }, [heights, n]);
  const man = useRef<HTMLDivElement>(null), high = useRef<HTMLSpanElement>(null), cut = useRef<SVGRectElement>(null);
  useEffect(() => { if (!world || !n) return; const f = (w: number) => { if (!man.current) return; man.current.style.left = `${w * 100}%`; man.current.style.top = `${y(w)}%`; cut.current!.setAttribute('width', String(w * 1000)); const m = `${(Math.round(heights[Math.round(w * (n - 1))] / 10) * 10).toLocaleString('en-US')} m`; if (high.current!.textContent !== m) high.current!.textContent = m; }; f(world.walked); world.onWalk = f; }, [world, n, y, heights]);
  if (!n) return null; const marks = STOPS.filter((s) => s.bar && s.id !== 'top');
  return (
    <nav className="profile" data-on={on || undefined} aria-label="Places on the walk" inert={!on}>
      <div className="land"><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d={`${d}L1000 100L0 100Z`} className="all" /><clipPath id="done"><rect ref={cut} width="0" height="100" /></clipPath><path d={`${d}L1000 100L0 100Z`} className="done" clipPath="url(#done)" /></svg>
        <div className="walker" ref={man}><span ref={high} /><img src="/img/hiker.webp" width="170" height="240" alt="" /></div></div>
      <ol>{marks.map((s) => <li key={s.id} style={{ left: `${((s.walk[0] + s.walk[1]) / 2) * 100}%` }}><button onClick={() => go(s.id)} aria-current={s.id === stop || (stop === 'night' && s.id === 'cave') ? 'step' : undefined}>{s.bar}</button></li>)}</ol>
    </nav>
  );
};
