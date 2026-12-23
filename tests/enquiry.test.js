import { describe, expect, it } from 'vitest';
import tours from '../shared/tours.json' with { type: 'json' };
import { buildEnquiry, isCamping, price } from '../shared/enquiry.js';
const NOW = Date.parse('2026-12-23T08:00:00Z'), trek = tours.find((t) => t.id === 20), ok = { name: 'Test Buyer', contact: 'buyer@example.com', people: 2, trek: 20, date: '2027-02-01', message: '' };
const run = (x) => buildEnquiry({ ...ok, ...x }, tours, NOW);
describe('price', () => {
  it('uses the booking-form table', () => { expect(price(trek, 1)).toEqual({ total: 400, each: 400 }); expect(price(trek, 2)).toEqual({ total: 480, each: 240 }); expect(price(trek, 3)).toEqual({ total: 570, each: 190 }); expect(price(trek, 4)).toEqual({ total: 680, each: 170 }); expect(price(trek, 10).total).toBe(1700); });
  it('gives nothing for a bad group or a trek without a table', () => { for (const n of [0, -1, NaN, 'x']) expect(price(trek, n)).toBeNull(); expect(price(tours.find((t) => !t.group), 2)).toBeNull(); expect(price(null, 2)).toBeNull(); });
  it('never costs more per person when the group grows', () => { for (const t of tours.filter((t) => t.group)) for (let n = 1; n < 6; n++) expect(price(t, n + 1).each, `${t.id} ${t.title} at ${n + 1}`).toBeLessThanOrEqual(price(t, n).each); });
});
describe('enquiry', () => {
  it('writes the message with the price', () => { const r = run({}); expect(r.ok).toBe(true); expect(r.total).toBe(480); expect(r.text).toContain('$480 for 2 people'); expect(r.whatsapp).toMatch(/^https:\/\/wa\.me\/94777562425\?text=/); expect(decodeURIComponent(r.whatsapp.split('text=')[1])).toBe(r.text); expect(r.email).toMatch(/^mailto:bookings@lankatrek\.com\?/); });
  it('works when the buyer is not sure yet', () => { const r = run({ trek: '', date: '' }); expect(r.ok).toBe(true); expect(r.total).toBeNull(); expect(r.text).toContain('not sure'); });
  it('accepts phone numbers and emails, refuses the rest', () => { for (const c of ['+44 7700 900123', '0777562425', 'a.b@c.co']) expect(run({ contact: c }).ok, c).toBe(true); for (const c of ['', 'abc', '12', 'a@b', 'a b@c.com']) expect(run({ contact: c }).errors?.contact, c).toBeTruthy(); });
  it('checks name, group size and trek', () => { expect(run({ name: ' ' }).errors.name).toBeTruthy(); for (const p of [0, 31, 2.5, 'x']) expect(run({ people: p }).errors.people).toBeTruthy(); expect(run({ trek: 99999 }).errors.trek).toBeTruthy(); });
  it('checks dates', () => { expect(run({ date: '2026-12-22' }).errors.date).toContain('passed'); expect(run({ date: '2027-02-31' }).errors.date).toBeTruthy(); expect(isCamping(trek)).toBe(true); expect(run({ date: '2027-01-05' }).errors.date).toContain('two weeks'); expect(run({ date: '2027-01-06' }).ok).toBe(true); });
  it('cleans what is typed', () => { const r = run({ name: 'A\u0000\nB', message: 'x'.repeat(5000) }); expect(r.text).toContain('Name: A B'); expect(r.text.length).toBeLessThan(1300); });
  it('survives nonsense', () => { for (const x of [null, 5, 'x', [], {}]) expect(buildEnquiry(x, tours, NOW).ok).toBe(false); });
});
