import { useEffect, useState } from 'react';
import { go } from './App';

const LINKS: [string, string][] = [['treks', 'Treks'], ['photos', 'Photos'], ['kit', 'What is included'], ['team', 'Our team']];
export const Nav = ({ noise, onNoise, onPlan }: { noise: boolean; onNoise: () => void; onPlan: () => void }) => {
  const [solid, setSolid] = useState(false), [menu, setMenu] = useState(false);
  useEffect(() => { const f = () => setSolid(scrollY > innerHeight * 0.6); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => { if (!menu) return; const f = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [menu]);
  const to = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setMenu(false); go(id); };
  return (
    <header className="nav" data-solid={solid || menu || undefined}>
      <a href="#top" className="logo" onClick={to('top')}><img src="/img/logo.webp" width="640" height="184" alt="Lanka Trek, back to the top" /></a>
      <nav id="menu" data-open={menu || undefined} aria-label="Main">
        {LINKS.map(([id, t]) => <a key={id} href={`#${id}`} onClick={to(id)}>{t}</a>)}
        <button className="sound" aria-pressed={noise} onClick={onNoise}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.5z" fill="currentColor" />{noise ? <path d="M15 9a4.200 4.200 0 0 1 0 6M17.500 6.500a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" /> : <path d="M15.500 9.500l5 5m0-5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" />}</svg>{noise ? 'Sound on' : 'Sound off'}</button>
      </nav>
      <button className="btn small" onClick={() => { setMenu(false); onPlan(); }}>Plan my trek</button>
      <button className="burger" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}><span className="sr">{menu ? 'Close menu' : 'Open menu'}</span><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d={menu ? 'M5 5l14 14M19 5L5 19' : 'M3 7h18M3 12h18M3 17h18'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
    </header>
  );
};
