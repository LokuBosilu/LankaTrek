// Corrects known slips in the data copied from lankatrek.com. Run after scripts/assets.mjs. Safe to run again.
import fs from 'node:fs';
const F = new URL('../shared/tours.json', import.meta.url), T = JSON.parse(fs.readFileSync(F, 'utf8')), by = (id) => T.find((t) => t.id === id);
// Multi-day Pekoe pages show stage 1 numbers only: use the sum of the day distances instead.
for (const [id, level] of [[71, 'Hard'], [72, 'Hard'], [73, 'Hard'], [74, 'Hard']]) { const t = by(id); t.km = Math.round(t.days_.reduce((a, d) => a + parseFloat(d.km), 0) * 10) / 10; t.level = level; t.climb = null; }
by(74).level = 'Moderate'; by(53).level = 'Hard';
const soft = { 'Private Tour': 'Private tour', 'Specialized guide': 'Specialised guide', '8 main Meals': '8 main meals', '5 main Meals': '5 main meals', 'Hotel pickup and drop off': 'Hotel pickup and drop-off', 'Cabana Accomodation': 'Cabana accommodation', 'Cabana Accommodation': 'Cabana accommodation', 'Cabana accomodation (half board)': 'Cabana accommodation (half board)', 'Leech Socks and repellent': 'Leech socks and repellent', 'Basic First-Aid': 'Basic first-aid', 'Basic first-Aid': 'Basic first-aid', Sunscreem: 'Sunscreen' };
const junk = /^(What to Bring|Tour Plan|Pickup from your hotel|Arrive at|Begin village|Visit traditional|Traditional lunch with)/;
for (const t of T) {
  for (const k of ['includes', 'excludes', 'bring']) t[k] = [...new Set(t[k].map((s) => soft[s] ?? s).filter((s) => s && !junk.test(s)))];
  t.from = t.group ? t.group[3] : t.from; // always the booking-form price for 4 or more people
  t.overview = t.overview.map((s) => s.replace('camping in a cave next to an Duwili ella', 'camping in a cave next to the Duwili Ella'));
}
const prep = ['Vegetarian diet for 14 days before the journey and 3 days after it', 'No alcohol or other intoxicants', 'White clothing for the rituals'];
const pil = { 55: ['A 6-day private pilgrimage through the forest to Maha Kebiliththa, the hidden shrine of Lord Murugan near Yala. For devotees only, in small groups.', 'Maximum 8 pilgrims'], 99: ['A 4-day private pilgrimage through the forest to the Maha Kabiliththa Devalaya near Kataragama. For devotees only, in small groups.', 'Maximum 8 pilgrims'], 100: ['Two days from Kataragama to the Maha Kabiliththa Devalaya by four-wheel drive, with a night camping by the river. For devotees only.', 'Maximum 6 pilgrims'] };
for (const [id, [text, max]] of Object.entries(pil)) Object.assign(by(+id), { overview: [text], highlights: ['Fruit pooja at the forest shrine', 'The sacred Siyambala (tamarind) tree', 'A night camping by the river', max], notice: prep, level: 'Challenging' });
const more = { 17: ['knuckles-mountain-range-hiking-trekking-3-', 'lanka-trek-hikers-in-knuckles-range-21', 'sri-lanka-hiking-trekking-22'], 18: ['knuckles-mountain-range-hiking-trekking-3-', 'lanka-trek-hikers-in-knuckles-range-17', 'knuckles-mountain-range-181'], 1: ['knuckles-mountain-range-hiking-trekking-3-', 'img-8026', 'knuckles-mountain-range-50'], 2: ['lanka-trek-hikers-in-knuckles-range-21', 'lanka-trek-hikers-in-knuckles-range-17', 'kotaganga-plains-knuckles'] };
for (const [id, p] of Object.entries(more)) by(+id).pics = [...new Set([...by(+id).pics, ...p])];
fs.writeFileSync(F, JSON.stringify(T)); console.log('tidied', T.length, 'tours', fs.statSync(F).size, 'bytes');
