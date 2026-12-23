import { memo } from 'react';
import type { Tour } from '../../shared/enquiry.js';
import { FAQ, REVIEWS, TOURS, src } from './data';

export const Kit = memo(() => (
  <section className="kit" id="kit" aria-labelledby="kit-title"><div className="wrap">
    <h2 id="kit-title">We bring the heavy things</h2>
    <div className="packs">
      <img src={src('tent')} alt="A tent set up on a mountain camp" loading="lazy" width="1200" height="900" />
      <div><h3>In the price of a hike or trek</h3><ul><li>A guide for your group only</li><li>Pickup and drop-off, by private vehicle</li><li>Entrance tickets</li><li>Lunch on day hikes, all main meals on camping treks</li><li>Tents, sleeping bags and mattresses when you camp</li><li>Leech socks and repellent on forest trails</li><li>Basic first aid</li></ul></div>
      <div><h3>In your bag</h3><ul><li>Comfortable walking shoes</li><li>Rain gear</li><li>Sunscreen and a hat</li><li>Slippers for the camp</li><li>A power bank</li><li>A water bottle</li></ul><p>Each trek page shows its own full list.</p></div>
    </div>
    <div className="faq"><h3>Before you ask</h3><div>{FAQ.map(([q, a]) => <details key={q} name="faq"><summary>{q}</summary><p>{a}</p></details>)}</div></div>
  </div></section>
));
export const Reviews = memo(({ onOpen }: { onOpen: (t: Tour) => void }) => (
  <section className="reviews" aria-labelledby="rev-title"><div className="wrap"><h2 id="rev-title">From people who walked it</h2>
    <div className="quotes">{REVIEWS.map((r) => { const t = TOURS.find((x) => x.id === r.trek)!; return <figure key={r.who}><blockquote>“{r.text}”</blockquote><figcaption><b>{r.who}</b>, {r.when}<button className="link" onClick={() => onOpen(t)}>{t.title}</button></figcaption></figure>; })}</div>
    <p className="more">Read more on <a href="https://www.trustpilot.com/review/lankatrek.com" target="_blank" rel="noopener noreferrer">Trustpilot</a> and <a href="https://www.lankatrek.com/testimonials/" target="_blank" rel="noopener noreferrer">our review page</a>.</p></div></section>
));
export const Team = () => (
  <section className="team" id="team" aria-labelledby="team-title"><div className="wrap">
    <div><h2 id="team-title">The people behind Lanka Trek</h2><p>More than eight years of guiding hikes and treks in Sri Lanka, with a guide who stays with your group the whole way.</p>
      <ul><li><b>Thathsara Munasingha</b> Founder and CEO</li><li><b>Nanduni Hansika</b> Chief Operating Officer</li><li><b>Ashen Samod</b> IT and Marketing</li><li><b>Rajeev Methsara</b> Client Services</li></ul></div>
    <div className="faces"><img src="/img/team-thathsara.webp" width="640" height="640" loading="lazy" alt="Thathsara Munasingha" /><img src="/img/team-ashen.webp" width="640" height="640" loading="lazy" alt="Ashen Samod" /></div>
  </div></section>
);
