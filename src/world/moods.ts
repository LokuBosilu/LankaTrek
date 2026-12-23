import * as THREE from 'three';
import { U, fromHex } from './glsl';

/** Light and air at one moment of the trek. az is the compass bearing of the sun, el its height in degrees. */
export type Mood = { az: number; el: number; sun: string; si: number; top: string; hor: string; fog: string; amb: string; ai: number; gnd: string; dens: number; mist: [number, number, number, number]; mistCol: string; stars: number; cloud: number; exp: number };
const base: Mood = { az: 95, el: 9, sun: '#ffc68a', si: 2.6, top: '#4f7fb0', hor: '#e9c9b0', fog: '#a9b7c9', amb: '#8fb0d6', ai: 0.8, gnd: '#5a5a40', dens: 0.0105, mist: [7.4, 0.2, 0.62, 0.75], mistCol: '#c9d3df', stars: 0, cloud: 0.8, exp: 1 };
export const MOODS = {
  dawn: { ...base, az: 88, el: 8, sun: '#ffb277', si: 3, top: '#456fa6', hor: '#f0bfa2', fog: '#8fa2bd', amb: '#86a4d0', ai: 0.75, mist: [8.2, 0.26, 0.55, 0.7], mistCol: '#bccadd' },
  morning: { ...base, az: 96, el: 24, sun: '#ffe2b8', si: 2.9, top: '#3472b8', hor: '#c9dcea', fog: '#93b0cd', amb: '#8fb4e0', ai: 0.75, dens: 0.0085, mist: [6.2, 0.1, 0.7, 0.9], mistCol: '#dbe6ee', cloud: 0.7 },
  noon: { ...base, az: 150, el: 52, sun: '#fff3dd', si: 2.5, top: '#1f5fae', hor: '#a9c9e2', fog: '#7fa6ca', amb: '#8db4e2', ai: 0.62, dens: 0.0056, mist: [4.5, 0.05, 0.8, 1], mistCol: '#e6eef2', cloud: 0.75 },
  golden: { ...base, az: 48, el: 25, sun: '#ffce8c', si: 2.9, top: '#2f6bb0', hor: '#ecc794', fog: '#93a8bf', amb: '#83a7d6', ai: 0.6, dens: 0.0052, mist: [4.6, 0.13, 0.8, 0.95], mistCol: '#d3d8de' },
  forest: { ...base, az: 120, el: 38, sun: '#fff0cf', si: 2.1, top: '#aebfbd', hor: '#c6d1c8', fog: '#a3b2a9', amb: '#b3c6bf', ai: 0.72, gnd: '#33402a', dens: 0.021, mist: [0, 0.02, 0.3, 0.8], mistCol: '#bccac2', cloud: 0, exp: 1.02 },
  hut: { ...base, az: 262, el: 5, sun: '#ff9d5c', si: 1.1, top: '#39506e', hor: '#c99b80', fog: '#5b6b78', amb: '#6f8aa6', ai: 0.5, gnd: '#1d2a1c', dens: 0.026, mist: [0, 0.02, 0.4, 0.8], mistCol: '#7e8d98', cloud: 0.2, exp: 1 },
  cavedusk: { ...base, az: 284, el: 7, sun: '#ff9a55', si: 2.4, top: '#3c5c8c', hor: '#f2a878', fog: '#8a8fa3', amb: '#7f9cc6', ai: 0.62, gnd: '#3c3024', dens: 0.0042, mist: [-60, 0.02, 0.05, 0.6], mistCol: '#c0a9a6', cloud: 0.9 },
  cavenight: { ...base, az: 215, el: 34, sun: '#8fb0ea', si: 0.26, top: '#04091a', hor: '#16243e', fog: '#0f1a2d', amb: '#3a5687', ai: 0.16, gnd: '#0a0d12', dens: 0.0045, mist: [-60, 0.01, 0.05, 0.6], mistCol: '#1a2740', stars: 1, cloud: 0.15, exp: 1.1 },
  island: { ...base, az: 118, el: 40, sun: '#fff0d6', si: 3, top: '#2d6ea8', hor: '#bfd9e6', fog: '#9cc0d6', amb: '#a6c8ea', ai: 0.8, dens: 0.0005, mist: [-50, 0, 0.5, 0], mistCol: '#e6eef2', cloud: 0.4 },
} satisfies Record<string, Mood>;
export type MoodName = keyof typeof MOODS;

const A = new THREE.Color(), B = new THREE.Color(); const lerp = THREE.MathUtils.lerp;
export const setMood = (p: Mood, q: Mood, t: number) => {
  const c = (u: { value: THREE.Color }, a: string, b: string, k = 1) => u.value.copy(A.copy(fromHex(a)).lerp(B.copy(fromHex(b)), t)).multiplyScalar(k);
  const si = lerp(p.si, q.si, t); c(U.uSunCol, p.sun, q.sun, si); c(U.uTop, p.top, q.top); c(U.uHor, p.hor, q.hor); c(U.uFog, p.fog, q.fog); c(U.uAmb, p.amb, q.amb, lerp(p.ai, q.ai, t)); c(U.uGnd, p.gnd, q.gnd, lerp(p.ai, q.ai, t)); c(U.uMistCol, p.mistCol, q.mistCol);
  const az = THREE.MathUtils.degToRad(lerp(p.az, q.az, t)), el = THREE.MathUtils.degToRad(lerp(p.el, q.el, t)); U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  U.uDens.value = lerp(p.dens, q.dens, t); U.uMist.value.set(lerp(p.mist[0], q.mist[0], t), lerp(p.mist[1], q.mist[1], t), lerp(p.mist[2], q.mist[2], t), lerp(p.mist[3], q.mist[3], t));
  U.uStars.value = lerp(p.stars, q.stars, t); U.uCloud.value = lerp(p.cloud, q.cloud, t); U.uExp.value = lerp(p.exp, q.exp, t);
};
