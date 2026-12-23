import fs from 'node:fs';
import { expect, it } from 'vitest';
import tours from '../shared/tours.json' with { type: 'json' };
import { REGIONS } from '../src/ui/data.ts';
const img = (n) => new URL(`../public/img/${n}.webp`, import.meta.url);
it('has 47 different tours', () => { expect(tours).toHaveLength(47); expect(new Set(tours.map((t) => t.id)).size).toBe(47); });
it('every tour can be shown and sold', () => { for (const t of tours) { const n = `${t.id} ${t.title}`; expect(t.title.length, n).toBeGreaterThan(4); expect(t.from, n).toBeGreaterThan(0); expect(t.days, n).toBeGreaterThan(0); expect(t.level, n).toBeTruthy(); expect(t.place, n).toBeTruthy(); expect(t.overview.length, n).toBeGreaterThan(0); expect(REGIONS.some((r) => r.id === t.region), n).toBe(true); if (t.group) { expect(t.group, n).toHaveLength(4); expect(t.from, n).toBe(t.group[3]); } } });
it('every photo is there', () => { for (const t of tours) { expect(t.pics.length, t.title).toBeGreaterThan(0); for (const p of t.pics) expect(fs.existsSync(img(p)), `${t.id} ${p}`).toBe(true); } });
it('has no web code or placeholder text left in the words', () => { for (const t of tours) { const s = JSON.stringify([t.title, t.overview, t.highlights, t.days_, t.includes, t.excludes, t.bring, t.notice]); expect(s, t.title).not.toMatch(/<\/?[a-z]+[ >]|&[a-z]+;|lorem|undefined|\uFFFD/i); } });
