import { memo, useEffect, useRef, type ReactNode } from 'react';
import { FIND_TEXT, NOTES, dim, src, thumb } from './data';

export const Panel = ({ children }: { children: ReactNode }) => <div className="panel">{children}</div>;
export const Stop = memo(({ id, onLook }: { id: string; onLook: (n: string) => void }) => {
  const n = NOTES[id];
  return (
    <section className="stop" data-stop={id} aria-labelledby={`h-${id}`} style={{ '--still': `url(${src(n.photo!)})`, '--y': n.y } as React.CSSProperties}>
      <div className="hold"><Panel>
        <p className="day"><b>{n.day}</b>{n.dist && <span>{n.dist}</span>}</p>
        <h2 id={`h-${id}`}>{n.title}</h2><p>{n.text}</p>
        <button className="snap" onClick={() => onLook(n.photo!)}><img src={thumb(n.photo!)} width="520" height="390" alt={n.alt} loading="lazy" /><span>Open the real photo</span></button>
      </Panel></div>
    </section>
  );
});
/** Night at the cave: the pointer is the head torch, and three things are waiting to be found. */
export const Finds = ({ find, found }: { find: string | null; found: string[] }) => (
  <section className="stop" data-stop="night" aria-labelledby="h-night" style={{ '--still': `url(${src('dinner')})` } as React.CSSProperties}>
    <div className="hold"><Panel>
      <p className="day"><b>Night 2</b><span>{found.length === 3 ? 'All 3 found' : `${found.length} of 3 found`}</span></p>
      <h2 id="h-night">You have the head torch</h2>
      <p><span className="fine">Move your pointer to shine it around the camp.</span><span className="coarse">Slide your finger sideways to shine it around the camp.</span> Three things here are part of the price.</p>
      <ul className="finds">{Object.entries(FIND_TEXT).map(([k, [t, d]]) => <li key={k} data-got={found.includes(k) || undefined} data-now={find === k || undefined}><b>{t}</b> <span>{d}</span></li>)}</ul>
    </Panel></div>
  </section>
);
export const useDialog = (onClose: () => void) => {
  const ref = useRef<HTMLDialogElement>(null), close = useRef(onClose); close.current = onClose;
  useEffect(() => { const d = ref.current!, was = document.activeElement as HTMLElement | null; if (!d.open) d.showModal(); const c = (e: Event) => { e.preventDefault(); close.current(); }, k = (e: MouseEvent) => { if (e.target === d) close.current(); }; d.addEventListener('cancel', c); d.addEventListener('click', k); document.documentElement.classList.add('locked'); return () => { d.removeEventListener('cancel', c); d.removeEventListener('click', k); if (d.open) d.close(); if (was?.isConnected && was !== document.body) was.focus({ preventScroll: true }); if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('locked'); }; }, []);
  return ref;
};
export const X = ({ onClick, label }: { onClick: () => void; label: string }) => <button className="x" onClick={onClick} aria-label={label}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>;
export const Zoom = ({ list, i, onMove, onClose }: { list: string[]; i: number; onMove: (i: number) => void; onClose: () => void }) => {
  const ref = useDialog(onClose), n = list.length, [w, h] = dim(list[i]);
  useEffect(() => { if (n < 2) return; const f = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') onMove((i + 1) % n); if (e.key === 'ArrowLeft') onMove((i + n - 1) % n); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [i, n, onMove]);
  return (
    <dialog ref={ref} className="zoom" aria-label="Photo"><img key={list[i]} src={src(list[i])} width={w} height={h} alt="Photo from a Lanka Trek tour" /><X onClick={onClose} label="Close photo" />
      {n > 1 && <div className="turn"><button onClick={() => onMove((i + n - 1) % n)}>Previous</button><span>{i + 1} of {n}</span><button onClick={() => onMove((i + 1) % n)}>Next</button></div>}
    </dialog>
  );
};
