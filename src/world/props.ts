import * as THREE from 'three';
import { mat } from './glsl';

export const rng = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
/** Light at walking height: sun, sky, the fire and the visitor's head torch. */
export const LAMP = /* glsl */ `
vec3 lamp(vec3 al,vec3 n,vec3 wp,float sh,float ao){vec3 l=uSunCol*max(dot(n,uSun),0.)*sh+uAmb*ao*(.6+.4*n.y)+uGnd*(1.-n.y)*.4*ao;
 vec3 f=uFire.xyz-wp;float fd=dot(f,f);l+=vec3(1.,.40,.11)*uFire.w*(max(dot(n,f*inversesqrt(fd)),0.)*.8+.2)/(1.+fd*.16);
 vec3 t=wp-cameraPosition;float td=length(t);t/=td;float co=dot(t,uTorch.xyz);l+=vec3(1.,.96,.86)*uTorch.w*(smoothstep(.930,.992,co)+.16*smoothstep(.80,.96,co))*(max(dot(n,-t),0.)*.8+.2)/(1.+td*td*.012);return al*l*1.9;}
`;
const VERT = `varying vec3 vP,vN;varying vec2 vU;void main(){vU=uv;
#ifdef USE_INSTANCING
 vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
#else
 vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);
#endif
 vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
/** A lit surface: `body` sets vec3 al (colour), and may bend n, sh (sun reaching it), ao and add to glow. */
export const surface = (body: string, uniforms = {}, o: THREE.ShaderMaterialParameters = {}) =>
  mat(VERT, `${LAMP}varying vec3 vP,vN;varying vec2 vU;${(body.match(/uniform [^;]+;/g) ?? []).join('')}void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 al=vec3(.2),glow=vec3(0.);float sh=1.,ao=1.;${body.replace(/uniform [^;]+;/g, '')}
 gl_FragColor=vec4(grade(atmos(lamp(al,normalize(n),vP,sh,ao)+glow,vP)),1.);}`, uniforms, o);
export const leafMat = (t: THREE.Texture, r: number, g: number, b: number) => surface(LEAF, { tL: { value: t }, uTint: { value: new THREE.Vector3(r, g, b) } }, { side: THREE.DoubleSide });
export const BUMP = (s: string, k: string) => `{vec3 q=vP*${s};float e=.06;float b0=fb3(q);n=normalize(n-${k}*vec3(fb3(q+vec3(e,0,0))-b0,fb3(q+vec3(0,e,0))-b0,fb3(q+vec3(0,0,e))-b0)/e);}`;

export const merge = (list: { p: number[]; n?: number[]; u?: number[]; i: number[] }[]) => {
  const p: number[] = [], u: number[] = [], i: number[] = []; for (const g of list) { const o = p.length / 3; for (const v of g.p) p.push(v); for (const v of g.u ?? new Array((g.p.length / 3) * 2).fill(0)) u.push(v); for (const v of g.i) i.push(v + o); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); b.setIndex(i); b.computeVertexNormals(); return b;
};
/** A bent tube through points with a radius at each. */
export const tube = (pts: THREE.Vector3[], rad: number[], sides = 6) => {
  const p: number[] = [], u: number[] = [], i: number[] = []; const t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0.3, 0.1, 1).normalize();
  pts.forEach((c, k) => { t.subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize(); a.crossVectors(t, up).normalize(); b.crossVectors(t, a); for (let s = 0; s <= sides; s++) { const th = (s / sides) * Math.PI * 2; p.push(c.x + (a.x * Math.cos(th) + b.x * Math.sin(th)) * rad[k], c.y + (a.y * Math.cos(th) + b.y * Math.sin(th)) * rad[k], c.z + (a.z * Math.cos(th) + b.z * Math.sin(th)) * rad[k]); u.push(s / sides, k); } });
  for (let k = 0; k < pts.length - 1; k++) for (let s = 0; s < sides; s++) { const q = k * (sides + 1) + s; i.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1); } return { p, u, i };
};
/** A wind-bent cloud-forest tree, like the ones in Lanka Trek's Dothalugala and Horton Plains photos. */
export const twistedTree = (seed: number, tall = 7, lean = 0.25) => {
  const r = rng(seed), wood: ReturnType<typeof tube>[] = [], tips: THREE.Vector3[] = [];
  const grow = (o: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, depth: number) => {
    const n = depth === 0 ? 7 : 5, pts = [o.clone()], rs = [rad * (depth === 0 ? 1.5 : 1)]; const p = o.clone(), v = d.clone();
    for (let k = 1; k <= n; k++) { v.x += (r() - 0.5) * 0.55; v.z += (r() - 0.5) * 0.55; v.y += depth > 1 ? (r() - 0.35) * 0.3 : 0.08; v.normalize(); p.addScaledVector(v, len / n); pts.push(p.clone()); rs.push(rad * (1 - (k / n) * 0.55)); }
    wood.push(tube(pts, rs, depth === 0 ? 8 : depth === 1 ? 6 : 4));
    if (depth < 3) { const m = depth === 0 ? 4 : 3; for (let k = 0; k < m; k++) { const a = r() * 6.28, q = pts[Math.min(n, Math.max(2, n - (k % 3)))], w = new THREE.Vector3(Math.cos(a), 0.35 + r() * 0.7, Math.sin(a)).normalize().lerp(v, 0.25).normalize(); grow(q, w, len * (0.5 + r() * 0.22), rad * (0.48 - depth * 0.04), depth + 1); } } else tips.push(p.clone());
    if (depth === 2) tips.push(p.clone());
  };
  grow(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(lean * (r() - 0.3) * 2, 1, lean * (r() - 0.5) * 2).normalize(), tall * 0.55, tall * 0.032, 0);
  const cards = tips.flatMap((t) => [0, 1, 2].map(() => { const s = 0.55 + r() * 0.75, a = r() * 6.28, b = (r() - 0.5) * 1.6, c = new THREE.Vector3(t.x + (r() - 0.5) * 0.9, t.y + (r() - 0.3) * 0.6, t.z + (r() - 0.5) * 0.9); const x = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(s), y = new THREE.Vector3(-Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)).multiplyScalar(s); const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => c.clone().addScaledVector(x, i).addScaledVector(y, j)); return { p: v.flatMap((q) => [q.x, q.y, q.z]), u: [0, 0, 1, 0, 1, 1, 0, 1], i: [0, 1, 2, 0, 2, 3] }; }));
  return { wood: merge(wood), leaves: merge(cards) };
};
const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; draw(x); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
const leaf = (c: CanvasRenderingContext2D, x: number, y: number, a: number, l: number, w: number, g: number) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = `rgb(${g * 0.55},${g},${g * 0.3})`; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.45, -w, l, 0); c.quadraticCurveTo(l * 0.45, w, 0, 0); c.fill(); c.restore(); };
export const leafTex = () => canvasTex(256, 256, (c) => { const r = rng(5); for (let i = 0; i < 230; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 104; leaf(c, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r() * 6.28, 15 + r() * 13, 4 + r() * 3, 90 + r() * 150); } });
export const frondTex = () => canvasTex(128, 512, (c) => { c.strokeStyle = 'rgb(70,110,40)'; c.lineWidth = 4; c.beginPath(); c.moveTo(64, 512); c.lineTo(64, 6); c.stroke(); for (let i = 0; i < 46; i++) { const y = 500 - i * 10.6, l = 60 * Math.sin(Math.min(1, (i + 4) / 14) * 1.57) * (1 - i / 50); for (const s of [-1, 1]) leaf(c, 64, y, s > 0 ? -0.35 : Math.PI + 0.35, l, 4.6, 130 + (i % 5) * 16); } });
export const lanceTex = () => canvasTex(128, 512, (c) => { c.strokeStyle = 'rgb(80,120,45)'; c.lineWidth = 7; c.beginPath(); c.moveTo(64, 512); c.lineTo(64, 40); c.stroke(); for (let i = 0; i < 11; i++) { const y = 430 - i * 38, s = i % 2 ? 1 : -1; leaf(c, 64, y, s > 0 ? -0.75 : Math.PI + 0.75, 88, 13, 120 + (i % 4) * 24); } });
export const LEAF = `uniform sampler2D tL;uniform vec3 uTint;vec4 tx=texture2D(tL,vU);if(tx.a<.45)discard;al=pow(tx.rgb,vec3(2.2))*uTint*(.6+.8*vn3(vP*.7));al=mix(vec3(dot(al,vec3(.33,.4,.27))),al,.66);sh=.75;ao=.85;glow=al*uSunCol*pow(max(dot(normalize(vP-cameraPosition),uSun),0.),2.)*1.6;`;
/** Arching fronds from one root. */
export const plant = (fronds: number, len: number, wide: number, rise: number, seed: number) => { const r = rng(seed); return merge(Array.from({ length: fronds }, (_, f) => { const a = (f / fronds) * 6.28 + r() * 0.6, l = len * (0.75 + r() * 0.4), up = rise * (0.8 + r() * 0.4), p: number[] = [], u: number[] = [], i: number[] = []; const c = Math.cos(a), s = Math.sin(a); for (let k = 0; k <= 4; k++) { const t = k / 4, d = l * (t * 0.55 + t * t * 0.45) * (1.15 - up * 0.4), y = l * (up * t - (up * 0.75) * t * t); for (const e of [-1, 1]) { p.push(c * d - s * e * wide, y, s * d + c * e * wide); u.push(e * 0.5 + 0.5, t); } if (k < 4) { const q = k * 2; i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } return { p, u, i }; })); };
export const scatter = (geo: THREE.BufferGeometry, m: THREE.Material, list: [number, number, number, number, number][]) => { const im = new THREE.InstancedMesh(geo, m, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, s, a], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(0, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; return im; };
/** The same, cut into strips along the path so whatever is behind the visitor is skipped. */
export const strips = (geo: THREE.BufferGeometry, m: THREE.Material, list: [number, number, number, number, number][], len = 20) => { const by = new Map<number, typeof list>(); for (const l of list) { const k = Math.floor(l[2] / len); by.set(k, [...(by.get(k) ?? []), l]); } return [...by.values()].map((l) => { const im = scatter(geo, m, l); im.computeBoundingSphere(); im.frustumCulled = true; im.position.z = 0; return im; }); };
export const BARK = `float g0=vn3(vP*vec3(16.,2.6,16.)+vn3(vP*3.)*2.),g1=vn3(vP*vec3(47.,11.,47.)),g2=vn3(vP*74.);float mo=smoothstep(.46,.74,fbm3(vP*1.5)+n.y*.3+(g2-.5)*.16);n=normalize(n+(vec3(g0,g1,vn3(vP*vec3(16.,2.6,16.)+9.))-.5)*.9);al=mix(vec3(.026,.021,.017),vec3(.125,.108,.088),g0*.7+g1*.3)*(.6+.6*g2);al=mix(al,mix(vec3(.020,.032,.010),vec3(.072,.092,.030),g2*.6+g1*.4),mo*.85);sh=.45;ao=.45+.45*g0;`;
/** Soft drifting mist or falling-water spray. */
export const puffs = (list: [number, number, number, number][], strength: number) => { const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat(`varying vec2 vQ;varying vec3 vP;varying float vS;void main(){vQ=uv*2.-1.;vec4 w=instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);vS=w.x*3.1+w.z;w.x+=sin(uTime*.12+vS)*s*.12;vP=w.xyz;vP.y+=position.y*s;vec4 c=viewMatrix*w;c.xy+=position.xy*s;gl_Position=projectionMatrix*c;}`, `varying vec2 vQ;varying vec3 vP;varying float vS;void main(){float r=length(vQ);float n=fb2(vQ*1.7+vS+uTime*.05);float a=smoothstep(1.,.1,r)*smoothstep(.2,.75,n)*${strength.toFixed(3)}*smoothstep(1.5,7.,length(vP-cameraPosition))*mix(1.,smoothstep(.1,2.2,vP.y),step(-6.,vP.y));vec3 c=uMistCol*(.55+.45*min(1.,dot(uAmb,vec3(.6))))+uSunCol*.05;gl_FragColor=vec4(grade(c),a*(1.-uWhite));}`, {}, { transparent: true, depthWrite: false }), list.length); const M = new THREE.Matrix4(); list.forEach(([x, y, z, s], i) => im.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z))); im.frustumCulled = false; im.renderOrder = 4; return im; };
