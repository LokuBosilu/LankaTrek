import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../server/index.js';
let s, url; beforeAll(() => new Promise((r) => { s = app.listen(0, '127.0.0.1', () => { url = `http://127.0.0.1:${s.address().port}`; r(); }); })); afterAll(() => new Promise((r) => s.close(r)));
const post = (body, type = 'application/json') => fetch(`${url}/api/enquiry`, { method: 'POST', headers: { 'Content-Type': type }, body });
describe('server', () => {
  it('serves the page with safety headers', async () => { const r = await fetch(url); expect(r.status).toBe(200); expect(await r.text()).toContain('Lanka Trek'); expect(r.headers.get('content-security-policy')).toContain("default-src 'self'"); expect(r.headers.get('x-powered-by')).toBeNull(); });
  it('lists the tours', async () => { expect(await (await fetch(`${url}/api/tours`)).json()).toHaveLength(47); });
  it('answers a good enquiry', async () => { const r = await post(JSON.stringify({ name: 'Test Buyer', contact: 'buyer@example.com', people: 4, trek: 20 })); expect(r.status).toBe(200); expect(r.headers.get('cache-control')).toBe('no-store'); expect((await r.json()).total).toBe(680); });
  it('explains a bad one', async () => { const r = await post('{}'); expect(r.status).toBe(400); expect(Object.keys((await r.json()).errors)).toEqual(['name', 'contact', 'people']); });
  it('survives broken, missing and huge bodies', async () => { expect((await post('{oops')).status).toBe(400); expect((await post('x', 'text/plain')).status).toBe(400); expect((await post(JSON.stringify({ message: 'x'.repeat(30000) }))).status).toBe(413); });
  it('gives a plain 404 and never leaks files', async () => { expect((await fetch(`${url}/nope`)).status).toBe(404); expect((await fetch(`${url}/api/nope`)).status).toBe(404); expect((await fetch(`${url}/..%2fpackage.json`)).status).toBeGreaterThanOrEqual(400); });
});
