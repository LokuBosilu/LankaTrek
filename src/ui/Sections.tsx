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
export const Footer = () => (
  <footer><div className="wrap">
    <div><img src="/img/logo.webp" width="640" height="184" alt="Lanka Trek" loading="lazy" /><p>Journey Beyond the Ordinary</p></div>
    <div><h2>Contact</h2><a href="https://wa.me/94777562425">WhatsApp +94 77 756 2425</a><a href="mailto:bookings@lankatrek.com">bookings@lankatrek.com</a><p>436A Methsara, Delgalla, Sri Lanka</p></div>
    <div><h2>Follow</h2>{[['Instagram', 'https://www.instagram.com/lankatrek/'], ['Facebook', 'https://www.facebook.com/share/1TcnsFQjrK/'], ['TikTok', 'https://www.tiktok.com/@lanka.trek']].map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}</div>
    <div><h2>Terms</h2>{[['Refund policy', 'refund-policy'], ['Terms and conditions', 'terms-and-conditions'], ['Privacy policy', 'privacy-policy']].map(([n, u]) => <a key={u} href={`https://www.lankatrek.com/${u}/`} target="_blank" rel="noopener noreferrer">{n}</a>)}</div>
    <p className="credit">Mountain shapes: Copernicus DEM GLO-30, © DLR and Airbus, provided under Copernicus by the European Union and ESA, and Mapzen terrain tiles. Land cover: ESA WorldCover 2021, CC BY 4.0. Place positions: © OpenStreetMap contributors. The path in the 3D walk joins real places on the trek and is not a GPS track. Do not use it to find your way.</p>
  </div></footer>
);
