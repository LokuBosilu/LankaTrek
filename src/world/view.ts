import { MathUtils } from 'three';

/** Which part of the ground the flat map shows: centre, and kilometres from top to bottom of the screen. style.css has the same numbers. */
export const mapView = (aspect: number) => (aspect < 1.05 ? { lat: 7.448, lon: 80.7885, km: 20 } : { lat: 7.4555, lon: 80.7885, km: 16.5 });
/** Tall screens need a wider lens to keep the same mountains in view. */
export const lens = (fov: number, aspect: number, least: number) => (aspect < 1.05 ? Math.min(74, Math.max(fov, MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(least)) / aspect)))) : fov);
