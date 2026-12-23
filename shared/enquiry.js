/** Prices and enquiry checks, used by both the page and the server so they always agree. */
export const WHATSAPP = '94777562425', EMAIL = 'bookings@lankatrek.com';

/** The booking-form table is [1 person, 2 people, 3 people, each person in a group of 4 or more]. */
export const price = (tour, people) => {
  const n = Math.floor(Number(people)); if (!tour?.group || !(n >= 1)) return null;
  const total = n < 4 ? tour.group[n - 1] : tour.group[3] * n; return { total, each: Math.round(total / n) };
};
export const isCamping = (tour) => /at least two weeks/.test((tour?.notice ?? []).join(' ')) || (tour?.kinds ?? []).includes('Camping');
const line = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const DAY = 864e5, iso = (d) => new Date(d).toISOString().slice(0, 10);

export const buildEnquiry = (input, tours, now = Date.now()) => {
  const q = input && typeof input === 'object' ? input : {}, errors = {};
  const name = line(q.name, 80), contact = line(q.contact, 120), message = line(q.message, 800), date = line(q.date, 10), people = Number(q.people);
  const tour = q.trek === '' || q.trek == null ? null : tours.find((t) => t.id === Number(q.trek));
  if (name.length < 2) errors.name = 'Please write your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact) && !/^\+?[\d\s().-]{7,20}$/.test(contact)) errors.contact = 'Please write a WhatsApp number with country code, or an email address.';
  if (tour === undefined) errors.trek = 'Please pick a trek from the list.';
  if (!Number.isInteger(people) || people < 1 || people > 30) errors.people = 'Please choose between 1 and 30 people.';
  if (date) {
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && iso(Date.parse(date)) === date, gap = ok ? Math.round((Date.parse(date) - Date.parse(iso(now))) / DAY) : 0;
    if (!ok) errors.date = 'Please pick a date from the calendar.';
    else if (gap < 0) errors.date = 'That date has passed. Please pick a later one.';
    else if (tour && isCamping(tour) && gap < 14) errors.date = 'Camping permits take two weeks. Please pick a date 14 days or more from today.';
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  const p = tour ? price(tour, people) : null, who = `${people} ${people === 1 ? 'person' : 'people'}`;
  const text = [`Hello Lanka Trek, I would like to ask about ${tour ? `"${tour.title}" (${tour.duration})` : 'a trek. I am not sure which one yet'}.`, `Name: ${name}`, `Contact: ${contact}`, `Group: ${who}`, `Date: ${date || 'not fixed yet'}`,
    p ? `Price shown on the website: $${p.total} for ${who}` : tour ? 'Please send me the price.' : '', message ? `Message: ${message}` : ''].filter(Boolean).join('\n');
  return { ok: true, text, total: p?.total ?? null, whatsapp: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, email: `mailto:${EMAIL}?subject=${encodeURIComponent(tour ? `Trek enquiry: ${tour.title}` : 'Trek enquiry')}&body=${encodeURIComponent(text)}` };
};
