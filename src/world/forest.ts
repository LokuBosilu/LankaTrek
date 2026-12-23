import * as THREE from 'three';
import { makeSky, mat } from './glsl';
import { BARK, BUMP, leafMat, frondTex, lanceTex, leafTex, merge, plant, puffs, rng, strips, surface, tube, twistedTree } from './props';

/** Cloud forest and the 50-year-old cardamom hut. 1 unit is 1 metre; the path runs towards -z. */
export const pathX = (z: number) => Math.sin(z * 0.055) * 2.6 + Math.sin(z * 0.021 + 1) * 3;
export const HUT = new THREE.Vector3(pathX(-74) + 4.2, 0, -79);
const gy = (x: number, z: number) => { const d = Math.abs(x - pathX(z)); return Math.sin(x * 0.21 + z * 0.13) * 0.35 + Math.sin(x * 0.5 - z * 0.31) * 0.13 + Math.max(0, d - 2.2) * 0.13 - Math.exp(-d * d * 0.7) * 0.16; };
const flat = (x: number, z: number) => { const k = THREE.MathUtils.smoothstep(Math.hypot(x - HUT.x, z - HUT.z), 5, 10); return gy(x, z) * k; };
export class Forest {
  scene = new THREE.Scene();
  constructor(q: number) {
    const s = this.scene, r = rng(77); s.add(makeSky());
    const g = new THREE.PlaneGeometry(90, 150, 180, 300); g.rotateX(-Math.PI / 2); g.translate(0, 0, -52); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, flat(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    s.add(new THREE.Mesh(g, surface(`float px=sin(vP.z*.055)*2.6+sin(vP.z*.021+1.)*3.;float w=vn(vP.xz*1.3),w2=vn(vP.xz*7.),w3=vn(vP.xz*31.);float pa=smoothstep(1.25,.45,abs(vP.x-px)+(w-.5)*.9);${BUMP('3.2', '.35')}
 vec3 li=mix(vec3(.055,.034,.018),vec3(.15,.088,.040),w2*.6+w3*.5);vec3 mo=mix(vec3(.028,.046,.012),vec3(.075,.105,.024),w3);al=mix(li,mo,smoothstep(.42,.66,w)*.85);al=mix(al,mix(vec3(.085,.058,.036),vec3(.15,.108,.070),w2)*(.8+.4*w3),pa);float dp=smoothstep(.42,.62,fbm(vP.xz*.5+3.));sh=dp*.9;ao=.75;`)));
    const lt = leafTex(), trunk = surface(BARK), leaves = leafMat(lt, 0.4, 0.42, 0.28);
    const n = q > 1 ? 46 : 26; for (let v = 0; v < 5; v++) { const t = twistedTree(101 + v * 37, 8 + v * 1.3, 0.35); const at: [number, number, number, number, number][] = []; let tries = 0; while (at.length < n && tries++ < 900) { const z = 14 - r() * 128, e = r() < 0.5 ? -1 : 1, x = pathX(z) + e * (2.7 + r() ** 1.5 * 27); if (Math.hypot(x - HUT.x, z - HUT.z) < 8.5 || (z < -58 && z > -76 && Math.abs(x - pathX(z)) < 6)) continue; at.push([x, flat(x, z) - 0.1, z, 0.75 + r() * 0.75, r() * 6.28]); } s.add(...strips(t.wood, trunk, at), ...strips(t.leaves, leaves, at)); }
    // pillars: a few big old trunks close to the path
    const big = merge([tube([0, 2, 5, 9, 15].map((y, i) => new THREE.Vector3(Math.sin(i) * 0.25, y - 0.4, Math.cos(i * 2) * 0.2)), [0.95, 0.5, 0.42, 0.36, 0.3], 10), ...[0, 1.3, 2.5, 3.9, 5.2].map((a) => tube([0, 1, 2, 3].map((k) => new THREE.Vector3(Math.cos(a) * (0.35 + k * 0.42), 0.75 - k * 0.32, Math.sin(a) * (0.35 + k * 0.42))), [0.2, 0.16, 0.1, 0.04], 5))]);
    s.add(...strips(big, trunk, [[-2.9, 5], [3.4, -9], [-3.2, -24], [3.1, -37], [-3.6, -52], [4.4, -26], [-6, -12]].map(([x, z], i) => [pathX(z) + x, flat(pathX(z) + x, z), z, 0.85 + (i % 3) * 0.2, i * 1.3])));
    // lianas slung between trunks and hanging roots
    const vines = Array.from({ length: q > 1 ? 34 : 18 }, () => { const z = 4 - r() * 46, x = pathX(z) + (r() - 0.5) * 11, l = 2 + r() * 4, sw = r() < 0.35; const b = sw ? 2.5 + r() * 3 : 0; return tube(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return sw ? new THREE.Vector3(x - b + 2 * b * t, 6.2 - Math.sin(t * Math.PI) * l * 0.65, z + Math.sin(t * 5) * 0.4) : new THREE.Vector3(x + Math.sin(t * 4 + z) * 0.14, 9 - t * (l + 2.6), z + Math.cos(t * 5) * 0.1); }), ((w) => Array.from({ length: 9 }, (_, k) => w * (sw ? 1 : 1 - k * 0.115)))(0.022 + r() * 0.02), 4); });
    s.add(new THREE.Mesh(merge(vines), trunk));
    const fern = leafMat(frondTex(), 0.36, 0.36, 0.24), fg = plant(9, 1.05, 0.17, 0.85, 3); const fa: [number, number, number, number, number][] = [];
    for (let i = 0; i < (q > 1 ? 1500 : 600); i++) { const z = 12 - r() * 100, e = r() < 0.5 ? -1 : 1, x = pathX(z) + e * (1.25 + r() ** 1.8 * 13); if (Math.hypot(x - HUT.x, z - HUT.z) < 5.6) continue; fa.push([x, flat(x, z) - 0.05, z, 0.45 + r() * 0.75, r() * 6.28]); } s.add(...strips(fg, fern, fa));
    // cardamom: tall leafy canes around the hut
    const cane = leafMat(lanceTex(), 0.46, 0.52, 0.32), cg = plant(11, 2.5, 0.34, 1.35, 9); const ca: [number, number, number, number, number][] = [];
    for (let i = 0; i < 170; i++) { const a = r() * 6.28, d = 6.2 + r() * 12, x = HUT.x + Math.cos(a) * d, z = HUT.z + Math.sin(a) * d; if (z > -76 && Math.abs(x - pathX(z)) < 2.6) continue; ca.push([x, flat(x, z) - 0.05, z, 0.6 + r() * 0.5, r() * 6.28]); } s.add(...strips(cg, cane, ca));
    this.hut(); const mist: [number, number, number, number][] = []; for (let i = 0; i < 26; i++) { const z = 2 - i * 4.4; mist.push([pathX(z) + (r() - 0.5) * 22, 1.2 + r() * 2.5, z, 7 + r() * 8]); } s.add(puffs(mist, 0.3));
    // sun coming down through the leaves
    const shaft = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat(`varying vec2 vQ;varying float vS;void main(){vQ=uv;vec4 w=instanceMatrix*vec4(position,1.);vS=instanceMatrix[3].z;gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec2 vQ;varying float vS;void main(){float a=sin(vQ.x*3.14159);a*=a*smoothstep(0.,.35,vQ.y)*smoothstep(1.,.7,vQ.y);a*=.55+.45*sin(uTime*.25+vS*2.)*vn(vec2(vQ.x*4.+vS,uTime*.1));gl_FragColor=vec4(uSunCol*a*.13*(1.-uWhite),1.);}`, {}, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 14); const o = new THREE.Object3D(); for (let i = 0; i < 14; i++) { const z = 0 - i * 4.6; o.position.set(pathX(z) + (r() - 0.5) * 7, 5, z); o.rotation.set(0, (r() - 0.5) * 0.7, -0.42); o.scale.set(0.8 + r() * 1.6, 13, 1); o.updateMatrix(); shaft.setMatrixAt(i, o.matrix); } shaft.frustumCulled = false; shaft.renderOrder = 5; s.add(shaft);
  }
  private hut() {
    const h = new THREE.Group(); h.position.copy(HUT); h.rotation.y = 0.32; const plaster = surface(`float a=fbm3(vP*1.3),b=fbm3(vP*7.),low=smoothstep(1.1,.0,vP.y+a*.8);${BUMP('5.', '.25')}al=mix(vec3(.40,.215,.075),vec3(.52,.46,.33),smoothstep(.45,.56,a+b*.08));al=mix(al,vec3(.10,.115,.040),low*.75);al*=.65+.5*b;sh=.35;ao=.7;`);
    const box = (w: number, y: number, d: number, x: number, hy: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, y, d), m); b.position.set(x, hy, z); h.add(b); };
    const stone = surface(`float a=vn3(vP*3.);${BUMP('4.', '.5')}al=mix(vec3(.09,.085,.075),vec3(.075,.095,.035),smoothstep(.4,.7,a))*(.6+.7*vn3(vP*12.));sh=.4;ao=.7;`); const wood = surface(`al=mix(vec3(.05,.032,.02),vec3(.12,.075,.04),vn3(vP*vec3(14.,2.,14.)));sh=.3;ao=.6;`);
    box(8.6, 0.42, 5.6, 0, 0.05, 0.4, stone); for (const [w, x] of [[2.9, -2.35], [1.35, 0.72], [1.5, 3.05]]) box(w, 2.3, 0.22, x, 1.35, 1.6, plaster); box(1.0, 0.85, 0.22, 1.85, 0.66, 1.6, plaster); box(1.0, 0.5, 0.22, 1.85, 2.25, 1.6, plaster); box(0.98, 0.35, 0.22, -0.42, 2.33, 1.6, plaster); box(0.22, 2.3, 4.2, -3.7, 1.35, -0.4, plaster); box(0.22, 2.3, 4.2, 3.7, 1.35, -0.4, plaster); box(7.4, 2.3, 0.22, 0, 1.35, -2.4, plaster);
    const warm = mat(`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying vec2 vU;void main(){float f=.86+.14*sin(uTime*7.)*sin(uTime*3.1+1.);float g=smoothstep(.62,.02,length((vU-vec2(.42,.22))*vec2(1.6,.75)));float sf=step(abs(vU.y-.62),.012)+step(length((vU-vec2(.83,.70))*vec2(2.,1.)),.055)+step(length((vU-vec2(.75,.685))*vec2(2.,1.)),.04)+step(abs(vU.x-.355),.006)*step(.55,vU.y);gl_FragColor=vec4(grade(vec3(1.25,.40,.075)*(.10+1.2*g*g+.12*vn(vU*vec2(9.,5.)))*f*(1.-.8*min(sf,1.))),1.);}`);
    const inn = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), warm); inn.position.set(0.6, 1.35, 1.2); h.add(inn); for (const x of [-3.7, -1.2, 1.2, 3.7]) box(0.13, 2.2, 0.13, x, 1.3, 3.1, wood); box(0.09, 1.96, 0.1, -0.95, 1.2, 1.64, wood); box(0.09, 1.96, 0.1, 0.1, 1.2, 1.64, wood); box(1.9, 0.09, 0.5, -2.3, 0.62, 2.5, wood); box(0.1, 0.4, 0.4, -3.1, 0.42, 2.5, wood); box(0.1, 0.4, 0.4, -1.5, 0.42, 2.5, wood);
    const rf = new THREE.PlaneGeometry(9.4, 7.2, 188, 20); const a = rf.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setXYZ(i, x, 2.62 + (3.6 - y) * 0.17 * -1 + 0.95 + Math.sin(x * 21) * 0.035 + Math.sin(x * 1.7 + y) * 0.05, -y * 1.0 + 0.25); } rf.computeVertexNormals();
    h.add(new THREE.Mesh(rf, surface(`float a=fbm3(vP*1.1);al=mix(vec3(.045,.045,.048),vec3(.17,.075,.035),smoothstep(.45,.7,a));al=mix(al,vec3(.045,.065,.022),smoothstep(.55,.75,vn3(vP*2.+4.))*.6);al*=.7+.5*vn3(vP*vec3(20.,3.,4.));sh=.7;ao=.8;`, {}, { side: THREE.DoubleSide }))); this.scene.add(h);
    const sm: [number, number, number, number][] = []; for (let i = 0; i < 7; i++) sm.push([HUT.x - 1 + i * 0.5, 3.6 + i * 1.1, HUT.z - 1 - i * 0.4, 1.6 + i * 0.9]); this.scene.add(puffs(sm, 0.42));
  }
}
