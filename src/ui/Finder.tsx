import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { price, type Tour } from '../../shared/enquiry.js';
import type { World } from '../world/world';
import { DAYS, KINDS, LEVELS, NONE, REGIONS, TOURS, fits, folk, money, thumb, type Filter } from './data';

export const Stepper = ({ people, setPeople, id }: { people: number; setPeople: (n: number) => void; id: string }) => (
  <div className="stepper" role="group" aria-labelledby={id}><button type="button" onClick={() => setPeople(Math.max(1, people - 1))} disabled={people <= 1} aria-label="One person fewer">−</button><output aria-live="polite">{people}</output><button type="button" onClick={() => setPeople(Math.min(20, people + 1))} disabled={people >= 20} aria-label="One person more">+</button></div>
);
export const Cost = ({ tour, people }: { tour: Tour; people: number }) => { const p = price(tour, people); return p ? <><b>{money(p.each)}</b> <span>{people === 1 ? 'for 1 person' : 'per person'}</span>{people > 1 && <small>{money(p.total)} for {people}</small>}</> : <><b>From {money(tour.from)}</b> <small>We confirm your price</small></>; };
export const facts = (t: Tour) => [t.duration, t.level, t.km ? `${Math.round(t.km * 10) / 10} km` : null].filter(Boolean) as string[];
const Pick = ({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: readonly string[] }) => <label className="pick"><span>{label}</span><select value={value} onChange={(e) => set(e.target.value)}><option value="">Any</option>{options.map((o) => <option key={o}>{o}</option>)}</select></label>;
const PICKS = [20, 19, 1, 43, 14, 51, 26, 85, 11, 86];
const each = (t: Tour, n: number) => price(t, n)?.each ?? t.from;

export const Finder = memo(({ jump, world, people, setPeople, onOpen }: { jump: { region: string } | null; world: World | null; people: number; setPeople: (n: number) => void; onOpen: (t: Tour) => void }) => {
  const [f, setF] = useState<Filter>(NONE), [all, setAll] = useState(false), pins = useRef(new Map<string, HTMLButtonElement>()), top = useRef<HTMLDivElement>(null);
  const list = useMemo(() => { const l = TOURS.filter((t) => fits(t, f)); const rank = (t: Tour) => { const i = PICKS.indexOf(t.id); return i < 0 ? 99 : i; }; return l.sort((a, b) => (f.sort === 'price' ? each(a, people) - each(b, people) : f.sort === 'days' ? a.days - b.days || each(a, people) - each(b, people) : rank(a) - rank(b))); }, [f, people]);
  useEffect(() => { if (!world) return; world.setPins(REGIONS.flatMap((r) => { const el = pins.current.get(r.id); return el ? [{ el, lat: r.lat, lon: r.lon }] : []; })); }, [world]);
  useEffect(() => { world?.setFocus(REGIONS.find((r) => r.id === f.region) ?? null); }, [world, f.region]);
  useLayoutEffect(() => { if (jump) { setF({ ...NONE, region: jump.region }); setAll(false); } }, [jump]); // an area picked in the footer
  const set = (p: Partial<Filter>) => { setF({ ...f, ...p }); setAll(false); const el = top.current; if (el && el.getBoundingClientRect().top < -40) el.scrollIntoView({ block: 'start' }); };
  const shown = all ? list : list.slice(0, 10), any = f.region || f.days || f.level || f.kind, region = REGIONS.find((r) => r.id === f.region);
  return (
    <section className="finder" id="treks" data-stop="treks" aria-labelledby="treks-title">
      <div className="finder-map"><div className="pins">{REGIONS.map((r) => { const n = TOURS.filter((t) => t.region === r.id && fits(t, { ...f, region: '' })).length; return <button key={r.id} ref={(el) => { if (el) pins.current.set(r.id, el); }} className="pin" data-side={r.side} aria-pressed={f.region === r.id} disabled={!n} aria-label={`${r.name}, ${n} treks`} onClick={() => set({ region: f.region === r.id ? '' : r.id })}><i>{n}</i><span>{r.name} <em>{n}</em></span></button>; })}</div>{region && <button className="btn ghost back" onClick={() => set({ region: '' })}>Show the whole island</button>}</div>
      <div className="finder-list" ref={top}>
        <h2 id="treks-title" tabIndex={-1}>{TOURS.length} guided treks and tours. Find the one that fits you.</h2>
        <div className="filters">
          <div className="pick"><span id="ppl">How many of you</span><Stepper people={people} setPeople={setPeople} id="ppl" /></div>
          <Pick label="Time you have" value={f.days} set={(days) => set({ days })} options={DAYS.map((d) => d[0])} /><Pick label="How hard" value={f.level} set={(level) => set({ level })} options={LEVELS} /><Pick label="You want to see" value={f.kind} set={(kind) => set({ kind })} options={KINDS.map((k) => k[0])} />
          <label className="pick"><span>Where</span><select value={f.region} onChange={(e) => set({ region: e.target.value })}><option value="">Whole island</option>{REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
          <label className="pick"><span>Sort by</span><select value={f.sort} onChange={(e) => set({ sort: e.target.value })}><option value="pick">Our picks first</option><option value="price">Lowest price</option><option value="days">Shortest first</option></select></label>
        </div>
        <p className="count" role="status">{list.length === 0 ? 'No trek matches all of that.' : `${list.length} ${list.length === 1 ? 'trek' : 'treks'}${region ? ` in ${region.name}` : ''}, priced for ${folk(people)}`}{any && <button className="link" onClick={() => { setF(NONE); setAll(false); }}>Clear filters</button>}</p>
        <ul className="rows">{shown.map((t) => (
          <li key={t.id}><button className="row" onClick={() => onOpen(t)}><img src={thumb(t.pics[0])} width="520" height="390" alt="" loading="lazy" /><span className="what"><strong>{t.title}</strong><span>{t.place}</span><span className="facts">{facts(t).map((x) => <span key={x}>{x}</span>)}</span></span><span className="cost"><Cost tour={t} people={people} /></span></button></li>))}</ul>
        {list.length > shown.length && <button className="btn dark" onClick={() => setAll(true)}>Show {list.length - shown.length} more</button>}
      </div>
    </section>
  );
});
