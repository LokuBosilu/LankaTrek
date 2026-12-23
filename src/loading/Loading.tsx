import { useSyncExternalStore } from 'react';
import { STOPS } from '../stops';
import { loading } from './control';

const PLACES: [number, string][] = [[0, 'Bambarella tea fields'], ...STOPS.filter((s) => s.bar && !['top', 'tea'].includes(s.id)).map((s): [number, string] => [s.walk[0], ({ forest: 'the cloud forest', hut: 'the cardamom hut', falls: 'Duwili Ella waterfall', cave: 'the cave camp', grass: 'the grassland', paddy: 'Ranamure' } as Record<string, string>)[s.id] ?? s.bar!])];

/** The words on the loading screen: how far it is, and which part of the walk the hiker has reached. */
export const Loading = () => {
  const { f, open } = useSyncExternalStore(loading.listen, loading.now); const n = Math.min(100, Math.round(f * 100)), place = PLACES.findLast(([w]) => f >= w)![1];
  return (
    <>
      <p className="load-now" role="progressbar" aria-label="Loading the mountains" aria-valuemin={0} aria-valuemax={100} aria-valuenow={n}>Loading the mountains, <span>{n}%</span></p>
      <p className="load-at">On the trail: {place}</p>
      <button className="btn ghost load-skip" disabled={!open} onClick={loading.close}>Open the page now</button>
    </>
  );
};
