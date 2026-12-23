import { memo, useState, type FormEvent } from 'react';
import { buildEnquiry, price, type Result, type Tour } from '../../shared/enquiry.js';
import { Stepper } from './Finder';
import { REGIONS, TOURS, folk, money, src } from './data';

export const Plan = memo(({ trek, setTrek, people, setPeople }: { trek: Tour | null; setTrek: (t: Tour | null) => void; people: number; setPeople: (n: number) => void }) => {
  const [errors, setErrors] = useState<Record<string, string>>({}), [done, setDone] = useState<Extract<Result, { ok: true }> | null>(null), [busy, setBusy] = useState(false), p = price(trek, people);
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, d = new FormData(form), body = { name: d.get('name'), contact: d.get('contact'), date: d.get('date'), message: d.get('message'), trek: trek?.id ?? '', people }; setBusy(true); let r: Result;
    try { const a = new AbortController(), t = setTimeout(() => a.abort(), 6000); const res = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: a.signal }); clearTimeout(t); r = await res.json(); if (typeof r?.ok !== 'boolean') throw 0; } catch { r = buildEnquiry(body, TOURS); }
    setBusy(false); if (r.ok) { setErrors({}); setDone(r); setTimeout(() => document.getElementById('ready')?.focus(), 30); } else { setErrors(r.errors); const k = Object.keys(r.errors)[0]; form.querySelector<HTMLElement>(`[name=${k}]`)?.focus(); }
  };
  const F = (k: string) => ({ 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `e-${k}` : undefined }), E = ({ k }: { k: string }) => (errors[k] ? <em id={`e-${k}`} className="err">{errors[k]}</em> : null);
  return (
    <section className="plan stop" id="plan" data-stop="plan" aria-labelledby="plan-title" style={{ '--still': `url(${src('camp')})` } as React.CSSProperties}>
      <div className="camp-form">
        {done ? (
          <div className="ready" id="ready" tabIndex={-1}><h2>Your message is ready</h2><p>Press one button and it opens with everything filled in. We only get it when you press send there.</p><pre>{done.text}</pre>
            <div className="acts"><a className="btn" href={done.whatsapp} target="_blank" rel="noopener noreferrer">Open in WhatsApp</a><a className="btn ghost" href={done.email}>Open as email</a></div><button className="link" onClick={() => setDone(null)}>Change something</button></div>
        ) : (
          <form onSubmit={send} noValidate><h2 id="plan-title">Tell us where you want to walk</h2><p>Asking is free, and you pay nothing here. We answer by WhatsApp or email.</p>
            <label className="field wide"><span>Trek</span><select name="trek" value={trek?.id ?? ''} onChange={(e) => setTrek(TOURS.find((t) => t.id === Number(e.target.value)) ?? null)} {...F('trek')}><option value="">I am not sure yet, please help</option>{REGIONS.map((r) => <optgroup key={r.id} label={r.name}>{TOURS.filter((t) => t.region === r.id).map((t) => <option key={t.id} value={t.id}>{t.title} ({t.duration})</option>)}</optgroup>)}</select><E k="trek" /></label>
            <label className="field"><span>Your name</span><input name="name" autoComplete="name" maxLength={80} {...F('name')} /><E k="name" /></label>
            <label className="field"><span>WhatsApp or email</span><input name="contact" autoComplete="email" maxLength={120} {...F('contact')} /><E k="contact" /></label>
            <label className="field"><span>Start date, if you know it</span><input type="date" name="date" {...F('date')} /><E k="date" /></label>
            <div className="field"><span id="ppl3">How many of you</span><Stepper people={people} setPeople={setPeople} id="ppl3" /><E k="people" /></div>
            <label className="field wide"><span>Anything else</span><textarea name="message" rows={3} maxLength={800} /></label>
            <div className="sum">{trek ? p ? <p><b>{money(p.total)}</b> for {folk(people)}{people > 1 && `, ${money(p.each)} each`}</p> : <p><b>From {money(trek.from)}</b> We confirm your price</p> : <p>Pick a trek to see the price</p>}<button className="btn" disabled={busy}>{busy ? 'One moment' : 'Write my message'}</button></div>
          </form>)}
      </div>
    </section>
  );
});
