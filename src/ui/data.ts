import raw from '../../shared/tours.json';
import photos from '../../shared/photos.json';
import type { Tour } from '../../shared/enquiry.js';

export const TOURS = raw as unknown as Tour[];
export const STAR = TOURS.find((t) => t.id === 20)!;
const named = photos.named as Record<string, string>, dims = photos.dims as unknown as Record<string, [number, number]>;
export const pic = (n: string) => named[n] ?? n;
export const src = (n: string) => `/img/${pic(n)}.webp`;
export const mid = (n: string) => `/img/m/${pic(n)}.webp`;
export const thumb = (n: string) => `/img/t/${pic(n)}.webp`;
export const dim = (n: string) => dims[pic(n)] ?? [1500, 1000];
export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
export const folk = (n: number) => (n === 1 ? '1 person' : `${n} people`);

export const REGIONS: { id: string; name: string; lat: number; lon: number; km: number; side?: 'left' }[] = [
  { id: 'knuckles', name: 'Knuckles Range', lat: 7.45, lon: 80.82, km: 62 }, { id: 'kandy', name: 'Kandy', lat: 7.29, lon: 80.6, km: 70, side: 'left' }, { id: 'pekoe', name: 'Pekoe Trail', lat: 7.03, lon: 80.72, km: 80, side: 'left' }, { id: 'horton', name: 'Horton Plains', lat: 6.8, lon: 80.81, km: 60 },
  { id: 'south', name: 'Southern rainforest', lat: 6.4, lon: 80.5, km: 95, side: 'left' }, { id: 'safari', name: 'Safari parks', lat: 6.45, lon: 81.2, km: 110 }, { id: 'pilgrim', name: 'Kebiliththa shrine', lat: 6.66, lon: 81.53, km: 80, side: 'left' },
];
export const LEVELS = ['Easy', 'Moderate', 'Hard'] as const;
export const KINDS: [string, (t: Tour) => boolean][] = [
  ['Waterfalls', (t) => t.kinds.includes('Waterfall Hunting')], ['Peaks', (t) => t.kinds.includes('Mountain Climbing')], ['Camping', (t) => t.kinds.includes('Camping') || t.region === 'pilgrim'],
  ['Village life', (t) => t.kinds.includes('Village Experience')], ['Wildlife', (t) => t.kinds.includes('Wildlife Observation')], ['Pilgrimage', (t) => t.region === 'pilgrim'],
];
export const DAYS: [string, (t: Tour) => boolean][] = [['1 day', (t) => t.days <= 1], ['2 days', (t) => t.days === 2], ['3 or 4 days', (t) => t.days === 3 || t.days === 4], ['6 or 7 days', (t) => t.days > 4]];
export type Filter = { region: string; days: string; level: string; kind: string; sort: string };
export const NONE: Filter = { region: '', days: '', level: '', kind: '', sort: 'pick' };
export const fits = (t: Tour, f: Filter) => (!f.region || t.region === f.region) && (!f.days || DAYS.find((d) => d[0] === f.days)![1](t)) && (!f.level || (t.level ?? '').toLowerCase().includes(f.level.toLowerCase()) || (f.level === 'Hard' && t.level === 'Challenging')) && (!f.kind || KINDS.find((k) => k[0] === f.kind)![1](t));

export const NOTES: Record<string, { day?: string; dist?: string; title: string; text: string; photo?: string; alt?: string; y?: string }> = {
  tea: { day: 'Day 1', dist: '14 km, 700 m up', title: 'Up through the tea', text: 'We collect you in Kandy at 6:30 in the morning. From Bambarella village the path climbs through the Lebanon Estate tea fields to the edge of the forest.', photo: 'tea', alt: 'Rows of tea on green hills' },
  forest: { day: 'Day 1', title: 'Into the cloud forest', text: 'Past the last houses the trees turn short, twisted and mossy. Lunch is village-style, in the shade beside a mountain stream.', photo: 'stream', alt: 'Trekkers walking under twisted forest branches' },
  hut: { day: 'Night 1', title: 'Sleep in a 50-year-old cardamom hut', text: 'Cardamom farmers once used it. It stands in the last cardamom plantation in the Knuckles Range, with nothing around it but forest.', photo: 'hut', y: '100%', alt: 'Trekkers under the tin roof of the old cardamom hut' },
  falls: { day: 'Day 2', dist: '6 km, mostly downhill', title: 'Find the hidden waterfalls', text: 'Two hours through thick forest brings you to the Raach falls. You explore several of six waterfalls, with natural infinity pools along the way.', photo: 'pool', alt: 'A trekker standing at the edge of a natural infinity pool' },
  cave: { day: 'Night 2', title: 'Camp in a cave beside a 70-metre waterfall', text: 'Your tent goes up under the rock, right next to Duwili Ella. Click or tap the fire to stir it.', photo: 'cave', y: '85%', alt: 'Blue tents pitched under a huge rock overhang' },
  grass: { day: 'Day 3', dist: '12 km, 900 m down', title: 'Out onto the open grassland', text: 'Two wide grasslands look back over the whole range. Then you stand at the top of Ginikuru Falls.', photo: 'plains', alt: 'Golden grass slope with the Knuckles peaks behind' },
  paddy: { day: 'Day 3', title: 'Down to Ranamure', text: 'Wash off three days in the Ranamure Oya, then eat rice and curry beside the paddy fields. Our vehicle is waiting with your luggage.', photo: 'paddy', alt: 'Walking between green paddy fields' },
};
export const FIND_TEXT: Record<string, [string, string]> = { tent: ['The tents', 'Tents, sleeping bags and mattresses are in the price.'], pot: ['The cooking pot', '8 main meals are in the price, and tea with biscuits.'], falls: ['Duwili Ella', '70 metres of falling water, right beside your tent.'] };
export const REVIEWS: { who: string; when: string; trek: number; text: string }[] = [
  { who: 'Arthur', when: 'March 2025', trek: 20, text: 'The absolute highlight was finishing our trek at a pristine water stream in the middle of Ranamure’s paddy fields. It was the most peaceful bathing experience I’ve ever had.' },
  { who: 'Alexandre Caron', when: 'August 2025', trek: 19, text: 'Sleeping in the only Cardamom hut remaining in the middle of the jungle and a few meters away from a magnificent waterfall was truly unforgettable.' },
  { who: 'Cordelia Anderson', when: 'July 2026', trek: 43, text: 'My guide, Koki, was with me throughout the entire week and provided incredible support from start to finish.' },
  { who: 'Amanda Poeheim', when: 'November 2025', trek: 21, text: 'Even though this was a budget package, the service was excellent and highly recommended for backpackers.' },
];
export const FAQ: [string, string][] = [
  ['Will there be leeches?', 'In the wet forest, yes. We give you leech socks and repellent on the forest treks.'],
  ['How early do I need to book?', 'Camping treks need at least two weeks, because the forest permits must be handed in seven working days before you start. For day hikes, send us your date and we will tell you what is free.'],
  ['Do I pay on this website?', 'No. You send a question, we reply and agree the plan. An advance payment then confirms your place, through a secure payment link.'],
  ['What if I cancel?', 'More than 14 days before: the advance is returned, less bank and admin charges. 7 to 14 days before: part of it is returned. Less than 7 days before: it is not returned.'],
  ['Will I be put in a group with strangers?', 'No. Hikes and treks are private tours. The price depends on how many of you there are, and it drops a lot from four people.'],
  ['Which trek is right for a beginner?', 'Start with Dothalugala, Thotupola or Pitawala Pathana for one easy day. With a week free, the 7-day Novice Trek is made for first-timers.'],
];
