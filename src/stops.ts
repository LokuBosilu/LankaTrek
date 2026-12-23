import type { MoodName } from './world/moods';

export type SceneName = 'range' | 'forest' | 'cave' | 'island';
/** Camera keys. range: [stop time, lat, lon, height m, look lat, look lon, look height m]; forest and cave: [time, x, y, z, look x, y, z] in metres. */
export type Key = [number, number, number, number, number, number, number];
export type Stop = { id: string; scene: SceneName; mood: MoodName; fov: number; walk: [number, number]; bar?: string; km?: string; keys: Key[] };
export const STOPS: Stop[] = [
  { id: 'top', scene: 'range', mood: 'dawn', fov: 40, walk: [0, 0], bar: 'Start', keys: [[0, 7.452, 80.775, 1500, 7.4, 80.83, 1100]] },
  { id: 'tea', scene: 'range', mood: 'morning', fov: 45, walk: [0, 0.16], bar: 'Tea', km: 'Day 1', keys: [[-0.12, 7.404, 80.767, 1330, 7.422, 80.795, 1220], [0.5, 7.411, 80.774, 1330, 7.434, 80.796, 1230]] },
  { id: 'forest', scene: 'forest', mood: 'forest', fov: 52, walk: [0.16, 0.32], bar: 'Cloud forest', keys: [[-0.5, 0, 1.7, 10, 0, 2.4, -8], [0.5, 0, 1.7, -30, 0, 2.2, -48]] },
  { id: 'hut', scene: 'forest', mood: 'hut', fov: 50, walk: [0.32, 0.4], bar: 'Hut', keys: [[-0.25, 0, 1.75, -46, 1.4, 1.6, -74], [0.5, 0.3, 1.6, -69.5, 3.2, 1.7, -79]] },
  { id: 'falls', scene: 'range', mood: 'noon', fov: 45, walk: [0.4, 0.56], bar: 'Waterfalls', km: 'Day 2', keys: [[-0.5, 7.4775, 80.783, 1080, 7.468, 80.8, 860], [0.5, 7.4735, 80.7865, 930, 7.4675, 80.802, 890]] },
  { id: 'cave', scene: 'cave', mood: 'cavedusk', fov: 58, walk: [0.56, 0.58], bar: 'Cave camp', keys: [[-0.5, 0.2, 2.1, 4.2, 0.4, 3.0, -20], [0.5, 0.9, 1.75, -0.6, 1, 2.7, -20]] },
  { id: 'night', scene: 'cave', mood: 'cavenight', fov: 58, walk: [0.58, 0.58], keys: [[0.1, -0.9, 1.75, 0.8, -0.6, 2.5, -20], [0.5, -0.8, 1.7, 0.3, -0.4, 2.6, -20]] },
  { id: 'grass', scene: 'range', mood: 'golden', fov: 45, walk: [0.58, 0.8], bar: 'Grassland', km: 'Day 3', keys: [[-0.5, 7.5095, 80.7895, 1420, 7.468, 80.829, 960], [0.35, 7.505, 80.7875, 1230, 7.468, 80.829, 940]] },
  { id: 'paddy', scene: 'range', mood: 'noon', fov: 45, walk: [0.8, 1], bar: 'Ranamure', keys: [[-0.1, 7.4975, 80.7785, 760, 7.513, 80.796, 430], [0.3, 7.5, 80.7815, 680, 7.515, 80.796, 440]] },
  { id: 'rise', scene: 'range', mood: 'noon', fov: 45, walk: [1, 1], keys: [[-0.1, 7.522, 80.772, 2300, 7.46, 80.8, 900], [0.5, 7.56, 80.755, 5200, 7.45, 80.81, 900]] },
  { id: 'treks', scene: 'island', mood: 'island', fov: 42, walk: [1, 1], keys: [[-0.5, 0, 0, 0, 0, 0, 0], [0.5, 0, 0, 0, 0, 0, 0]] },
  { id: 'plan', scene: 'cave', mood: 'cavenight', fov: 58, walk: [1, 1], keys: [[-0.5, 0.6, 1.8, 0.6, 0.6, 2.5, -20], [0.5, 1, 1.7, -2.4, 0.8, 2.6, -20]] },
];
