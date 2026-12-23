import type { Tour } from '../../shared/enquiry.js';
import { price } from '../../shared/enquiry.js';
import { Cost, Stepper, facts } from './Finder';
import { X, useDialog } from './Stops';
import { dim, money, src, thumb } from './data';

const List = ({ title, items }: { title: string; items: string[] }) => (items.length ? <div><h3>{title}</h3><ul>{items.map((x) => <li key={x}>{x}</li>)}</ul></div> : null);
export const Sheet = ({ tour: t, people, setPeople, onClose, onAsk, onLook }: { tour: Tour; people: number; setPeople: (n: number) => void; onClose: () => void; onAsk: (t: Tour) => void; onLook: (l: string[], i: number) => void }) => {
  const ref = useDialog(onClose), p = price(t, people), four = price(t, 4), [w, h] = dim(t.pics[0]);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="sheet-title">
      <div className="sheet-in">
        <div className="shots"><button className="big" onClick={() => onLook(t.pics, 0)} aria-label="Open photo 1"><img src={src(t.pics[0])} width={w} height={h} alt="" /></button>{t.pics.slice(1, 5).map((x, i) => <button key={x} onClick={() => onLook(t.pics, i + 1)} aria-label={`Open photo ${i + 2}`}><img src={thumb(x)} width="520" height="390" alt="" loading="lazy" /></button>)}</div>
        <div className="sheet-body">
          <div className="story">
            <h2 id="sheet-title">{t.title}</h2>
            <dl className="stats">{[['Where', t.place], ['Time', facts(t)[0]], ['Difficulty', t.level], ['Distance', t.km && `${Math.round(t.km * 10) / 10} km`], ['Climb', t.climb && `${t.climb} m`], ['Pickup', t.pickup && `${t.pickup}${t.pickupTime ? `, ${t.pickupTime.replace('.', ':')}` : ''}`], ['Ages', t.ages]].filter((x) => x[1]).map(([a, b]) => <div key={a as string}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
            {t.overview.map((x) => <p key={x}>{x}</p>)}
            {t.highlights.length > 0 && <List title="What you will see and do" items={t.highlights} />}
            {t.days_.length > 0 && <div className="plan-days"><h3>Day by day</h3>{t.days_.map((d, i) => <details key={d.n} open={i === 0}><summary><b>Day {d.n}</b> <span>{d.title}</span>{d.km && <em>{d.km.replace(/\s*km/i, ' km')}{d.up ? `, ${d.up}` : ''}</em>}</summary>{d.text.map((x) => <p key={x}>{x}</p>)}</details>)}</div>}
            <div className="two"><List title="In the price" items={t.includes} /><List title="Not in the price" items={t.excludes} /><List title="Bring with you" items={t.bring} /><List title="Good to know" items={t.notice} /></div>
          </div>
          <aside className="buy"><div className="cost"><Cost tour={t} people={people} /></div><div className="pick"><span id="ppl2">How many of you</span><Stepper people={people} setPeople={setPeople} id="ppl2" /></div>
            {p && four && people < 4 && four.each < p.each && <p className="tip">With 4 or more it is {money(four.each)} per person.</p>}{!t.group && <p className="tip">This is the starting price. We confirm the price for your group when you ask.</p>}
            <button className="btn" onClick={() => onAsk(t)}>Ask about this trek</button><p className="calm">Asking is free. You pay nothing on this website.</p></aside>
        </div>
      </div>
      <X onClick={onClose} label="Close trek details" />
    </dialog>
  );
};
