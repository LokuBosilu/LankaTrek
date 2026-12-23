/* Keeps the visitor's place when the page is refreshed. The browser cannot do it itself, because the loading screen holds the page still at that moment.
   The place is kept as "this far into that section", so it stays right when the page is a little taller or shorter than before. */
const KEY = 'lanka-trek-place', parts = () => [...document.querySelectorAll<HTMLElement>('main>section,footer')], top = (e: HTMLElement) => e.getBoundingClientRect().top + scrollY;
type Place = { i: number; f: number };
const kind = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type; let back: Place | null = null;

if (kind === 'reload' || kind === 'back_forward') try { const p = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); if (p && Number.isInteger(p.i) && Number.isFinite(p.f)) back = p; } catch { /* storage is off: start at the top */ }
history.scrollRestoration = 'manual';
const keep = () => { if (back) return; const mid = scrollY + innerHeight / 2, l = parts(), i = l.findLastIndex((e) => top(e) <= mid); try { if (scrollY < 4 || i < 0) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, JSON.stringify({ i, f: (mid - top(l[i])) / (l[i].offsetHeight || 1) } satisfies Place)); } catch { /* storage is off */ } };
addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });

/** Go back to the remembered place. The last call is made when the page opens; after that the visitor is in charge. */
export const goBack = (last = false) => { if (!back) return; const e = parts()[back.i]; if (!e) return; scrollTo({ top: Math.round(top(e) + back.f * e.offsetHeight - innerHeight / 2), behavior: 'instant' }); if (last) back = null; };
