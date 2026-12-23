import { memo, useEffect, useState } from 'react';
import { go } from './App';
import { REGIONS, TOURS } from './data';
import sky from './skyline.json';

const PAGE: [string, string][] = [['treks', 'All treks'], ['photos', 'Photos'], ['kit', 'What is included'], ['team', 'Our team'], ['plan', 'Plan my trek']];
const FOLLOW: [string, string][] = [['Instagram', 'https://www.instagram.com/lankatrek/'], ['Facebook', 'https://www.facebook.com/share/1TcnsFQjrK/'], ['TikTok', 'https://www.tiktok.com/@lanka.trek']];
const RULES: [string, string][] = [['Refund policy', 'refund-policy'], ['Terms and conditions', 'terms-and-conditions'], ['Privacy policy', 'privacy-policy']];
const HELLO = `https://wa.me/94777562425?text=${encodeURIComponent('Hello Lanka Trek, I would like to ask about a trek.')}`;
const clock = () => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Colombo' }).format(new Date());

/** Visitors write from every time zone, so tell them what time it is where the message arrives. */
const Now = () => { const [t, set] = useState(clock); useEffect(() => { const i = setInterval(() => set(clock()), 10000); return () => clearInterval(i); }, []); return <time>{t}</time>; };
const Out = ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to} target="_blank" rel="noopener noreferrer">{children}</a>;

/** The end of the walk: the real skyline of the range, then every way to reach the people who guide it. */
export const Footer = memo(({ onRegion }: { onRegion: (id: string) => void }) => {
  const to = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); go(id); };
  return (
    <footer>
      <div className="skyline"><div>
        <svg viewBox={`0 0 ${sky.w} ${sky.h}`} aria-hidden="true"><path className="far" d={sky.far} /><path className="mid" d={sky.mid} /><path d={sky.near} /></svg>
        <a href="#top" onClick={to('top')} style={{ left: `${sky.hiker[0]}%`, top: `${sky.hiker[1]}%` }}><img src="/img/hiker.webp" width="170" height="240" alt="" />Back to the start</a>
      </div></div>
      <div className="wrap">
        <div className="foot-ask">
          <h2>Not sure which trek? Ask us.</h2>
          <p>It is <Now /> in Sri Lanka now. Asking is free.</p>
          <div className="acts"><a className="btn" href={HELLO} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a></div>
          <address><a href="tel:+94777562425">+94 77 756 2425</a><a href="mailto:bookings@lankatrek.com">bookings@lankatrek.com</a><span>436A Methsara, Delgalla, Sri Lanka</span></address>
        </div>
        <nav className="foot-where" aria-label="Treks by area"><h3>Where we walk</h3><ul>{REGIONS.map((r) => <li key={r.id}><a href="#treks" onClick={(e) => { e.preventDefault(); onRegion(r.id); }}>{r.name}<span>{TOURS.filter((t) => t.region === r.id).length}<span className="sr"> treks</span></span></a></li>)}</ul></nav>
        <nav aria-label="On this page"><h3>On this page</h3><ul>{PAGE.map(([id, t]) => <li key={id}><a href={`#${id}`} onClick={to(id)}>{t}</a></li>)}</ul></nav>
        <nav aria-label="Follow us"><h3>Follow us</h3><ul>{FOLLOW.map(([n, u]) => <li key={n}><Out to={u}>{n}</Out></li>)}</ul></nav>
        <div className="foot-end">
          <ul>{RULES.map(([n, u]) => <li key={u}><Out to={`https://www.lankatrek.com/${u}/`}>{n}</Out></li>)}</ul>
          <p>The path in the 3D walk joins real places on the trek. It is not a GPS track, so do not use it to find your way.</p>
          <p>Map data: Copernicus DEM GLO-30, © DLR and Airbus, provided under Copernicus by the European Union and ESA. Mapzen terrain tiles. ESA WorldCover 2021, CC BY 4.0. © OpenStreetMap contributors.</p>
        </div>
      </div>
    </footer>
  );
});
