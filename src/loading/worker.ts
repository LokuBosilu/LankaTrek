import * as THREE from 'three';
import { STOPS } from '../stops';
import { Grid } from '../world/grid';
import { ROUTE } from '../world/route';
import { lens, mapView } from '../world/view';

/* The loading scene. It runs on its own thread with its own canvas, so it keeps moving while the page is busy building the real mountains.
   A flat contour map rises into the Knuckles, and the camera comes down to the exact spot where the page opens. */
export type ToScene = { type: 'start'; canvas: OffscreenCanvas; w: number; h: number; dpr: number; still: boolean; least: number } | { type: 'size'; w: number; h: number; dpr: number } | { type: 'to'; f: number } | { type: 'hold' } | { type: 'go' } | { type: 'end' };
export type FromScene = { type: 'drawn' } | { type: 'at'; f: number } | { type: 'held' } | { type: 'arrived' } | { type: 'gone' } | { type: 'failed' };
const port = self as unknown as { postMessage(m: FromScene): void; onmessage: ((e: MessageEvent<ToScene>) => void) | null }; const say = (m: FromScene) => port.postMessage(m);
const { clamp, lerp, smoothstep, smootherstep } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const INK = new THREE.Color().setRGB(0.11, 0.137, 0.122);
const SKY = new THREE.Color().setRGB(0.15, 0.185, 0.172), tint = new THREE.Color();
const HEIGHT = /* glsl */ `
uniform highp sampler2D tH;uniform vec2 uGrid,uSize;
float th(ivec2 i){return texelFetch(tH,clamp(i,ivec2(0),ivec2(uGrid)-1),0).r;}
vec4 cr(float t){float a=t*t,b=a*t;return vec4(1.-3.*t+3.*a-b,4.-6.*a+3.*b,1.+3.*t+3.*a-3.*b,b)/6.;}
float metres(vec2 p){vec2 g=(p/uSize+.5)*uGrid-.5,i=floor(g),f=g-i;vec4 x=cr(f.x),y=cr(f.y);ivec2 q=ivec2(i);float s=0.;
 for(int j=0;j<4;j++){vec4 r=vec4(th(q+ivec2(-1,j-1)),th(q+ivec2(0,j-1)),th(q+ivec2(1,j-1)),th(q+ivec2(2,j-1)));s+=dot(r,x)*y[j];}return s;}`;

let cam = new THREE.PerspectiveCamera(40, 1, 0.4, 900), r: THREE.WebGLRenderer, scene = new THREE.Scene(), g: Grid, path: THREE.CatmullRomCurve3, size = { w: 1, h: 1, dpr: 1 }, still = false;
let goal = 0, f = 0, told = -1, last = 0, held = false, ending = false, arrived = false, lift = 0, first = true, dead = false, wait = 0, sharp = 1, born = 0, least = 0; const spot = V();
const U = { uRise: { value: 0 }, uFill: { value: 1 }, uLines: { value: 1 }, uFine: { value: 0 }, uWalk: { value: 0 }, uPx: { value: 1 }, uThick: { value: 1 } };

const fit = () => { const d = Math.min(size.dpr, 1.5), k = Math.min(1, Math.sqrt(1.5e6 / (size.w * size.h * d * d))) * sharp; r.setPixelRatio(d * k); r.setSize(size.w, size.h, false); cam.aspect = size.w / size.h; U.uPx.value = 2 / size.h; U.uThick.value = d * k; };

const build = (man: ImageBitmap | null) => {
  const T = { ...U, tH: { value: g.heightTex() }, uGrid: { value: new THREE.Vector2(g.w, g.d) }, uSize: { value: new THREE.Vector2(g.ux, g.uz) } };
  const geo = new THREE.PlaneGeometry(g.ux, g.uz, g.w - 1, g.d - 1); geo.rotateX(-Math.PI / 2); const gp = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i) * 0.998, z = gp.getZ(i) * 0.998; gp.setXYZ(i, x, g.y(x, z), z); } geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: T, vertexShader: `uniform float uRise;varying vec3 vP,vN;void main(){vN=normal;vP=vec3(position.x,position.y*uRise,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    fragmentShader: `${HEIGHT}uniform float uRise,uFill,uLines,uFine,uThick;varying vec3 vP,vN;
float ring(float h,float w,float gap,float px){float d=abs(fract(h/gap-.5)-.5)*gap;return (1.-smoothstep(px*.5-.5,px*.5+.6,d/w))*(1.-smoothstep(.1,.42,w/gap));}
const vec3 SKY=vec3(.150,.185,.172);void main(){float h=metres(vP.xz),w=max(fwidth(h),1e-4),d=length(vP-cameraPosition);vec2 q=abs(vP.xz/uSize)*2.;float edge=smoothstep(1.,.82,max(q.x,q.y));
 float a=max(ring(h,w,200.,max(1.,mix(1.2,1.6,uRise)*uThick))*mix(.62,.85,uRise),max(ring(h,w,50.,1.)*mix(.24,.5,uRise)*uFine,ring(h,w,10.,1.)*.3*uRise));a*=edge*mix(1.,exp(-d*.0042),uRise);
 vec3 n=normalize(vN);float li=max(dot(n,normalize(vec3(.62,.42,.5))),0.);
 vec3 ink=vec3(.110,.137,.122),c=mix(ink,mix(vec3(.075,.105,.088),vec3(.235,.325,.255),li*li*.55+li*.4+.12*smoothstep(600.,1800.,h)),uRise);c=mix(c,SKY*1.25,uRise*(1.-exp(-d*.0042)));c=mix(ink,c,edge);
 float l=a*uLines;vec3 col=mix(c*uFill,vec3(.725,.776,.749),l);gl_FragColor=vec4(col,max(uFill,l));}` })); land.frustumCulled = false; scene.add(land);

  // the walk, in the same dots the page uses, turning green as the page loads
  const n = 170, dot = new THREE.PlaneGeometry(1, 1), at = new Float32Array(n * 3), u = new Float32Array(n), v = V(); for (let i = 0; i < n; i++) { path.getPointAt(i / (n - 1), v); at.set([v.x, g.y(v.x, v.z), v.z], i * 3); u[i] = i / (n - 1); }
  const ig = new THREE.InstancedBufferGeometry(); ig.index = dot.index; ig.setAttribute('position', dot.attributes.position); ig.setAttribute('uv', dot.attributes.uv); ig.setAttribute('aP', new THREE.InstancedBufferAttribute(at, 3)); ig.setAttribute('aU', new THREE.InstancedBufferAttribute(u, 1)); ig.instanceCount = n;
  const dots = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: T, transparent: true, depthWrite: false, premultipliedAlpha: true, vertexShader: `attribute vec3 aP;attribute float aU;uniform float uRise,uWalk,uPx;varying vec2 vQ;varying float vA;void main(){vQ=uv*2.-1.;vA=smoothstep(uWalk+.004,uWalk-.004,aU);vec4 c=viewMatrix*vec4(aP.x,aP.y*uRise+.2,aP.z,1.);float px=mix(3.,5.,vA);c.xy+=position.xy*max(px*uPx*-c.z/projectionMatrix[1][1],.05);gl_Position=projectionMatrix*c;}`,
    fragmentShader: `uniform float uLines;varying vec2 vQ;varying float vA;void main(){float r=length(vQ),a=smoothstep(1.,.6,r)*mix(.6,1.,vA)*uLines;gl_FragColor=vec4(mix(vec3(.725,.776,.749),vec3(.46,.82,.30),vA)*a,a);}` })); (dots.material as THREE.ShaderMaterial).blending = THREE.CustomBlending; Object.assign(dots.material, { blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); dots.frustumCulled = false; dots.renderOrder = 2; scene.add(dots);
  if (man) { // the hiker from the logo stands at the end of the green line
    const t = new THREE.Texture(man); t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { ...T, tM: { value: t }, uAt: { value: spot }, uShape: { value: man.width / man.height } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: `uniform vec3 uAt;uniform float uPx,uShape;varying vec2 vU;void main(){vU=uv;vec4 c=projectionMatrix*viewMatrix*vec4(uAt,1.);float s=46.*uPx*c.w;c.xy+=vec2(position.x*s*uShape*projectionMatrix[0][0]/projectionMatrix[1][1],(position.y+.56)*s);gl_Position=c;}`, fragmentShader: `uniform sampler2D tM;uniform float uLines;varying vec2 vU;void main(){vec4 c=texture2D(tM,vU);float a=c.a*uLines;gl_FragColor=vec4(c.rgb*a,a);}` })); Object.assign(m.material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
  }
};

/** From straight above the walk down to the first view of the page. */
const from = V(), look = V(), mid = V(), dir = V(); const place = (k: number) => {
  const s = STOPS[0], [, la, lo, m, la2, lo2, m2] = s.keys[0], x = g.x(lo), z = g.z(la); from.set(x, Math.max((m / 100) * g.lift, g.y(x, z) + 0.9), z); look.set(g.x(lo2), (m2 / 100) * g.lift, g.z(la2)); const v = mapView(cam.aspect); cam.fov = lens(s.fov, cam.aspect, 21); const high = (v.km * 10) / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  dir.subVectors(look, from); const near = dir.length(); dir.normalize(); const yaw = -Math.atan2(dir.x, -dir.z), tip = Math.asin(dir.y), e = smootherstep(k, 0, 1), t = smootherstep(k, 0.04, 1), turn = smoothstep(k, 0, 0.94); cam.rotation.set(lerp(-Math.PI / 2, tip, t), yaw * turn, 0, 'YXZ'); mid.set(g.x(v.lon), 0, g.z(v.lat)).lerp(look, e); const far = Math.exp(lerp(Math.log(high), Math.log(near), e)); cam.getWorldDirection(dir); cam.position.copy(mid).addScaledVector(dir, -far);
  if (k > 0 && k < 1) { const floor = g.y(cam.position.x, cam.position.z) * U.uRise.value + 1.5 * (1 - e); cam.position.y = Math.max(cam.position.y, floor); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
};

/** How long one picture really takes on this graphics chip. */
const cost = () => { const c = r.getContext(), px = new Uint8Array(4); let ms = 0; for (let i = 0; i < 2; i++) { const a = performance.now(); r.render(scene, cam); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); ms = performance.now() - a; } return ms; };

const tick = (now: number) => {
  if (dead) return; requestAnimationFrame(tick); if (!arrived && now - last < wait - 4) return; const dt = clamp((now - last) / 1000, 0, 0.1); last = now; if (held) return;
  // never faster than a walk you can follow, never quite standing still
  // and spread over the whole time, so a fast computer sees a flight and not a wait at 99%
  const part = clamp((now - born) / least, 0, 1), aim = Math.min(ending ? 1 : Math.min(goal + 0.03, 0.985), part), gap = aim - f; f += clamp(gap * (1 - Math.exp(-dt * (ending ? 9 : 4))), 0, dt * 0.75); if (ending && part === 1 && gap < 0.006) f = 1;
  const k = still ? 0 : clamp((f - 0.34) / 0.66, 0, 1); U.uRise.value = smoothstep(k, 0, 0.62); U.uFine.value = Math.min(1, U.uFine.value + dt * 1.4); U.uWalk.value = f; path.getPointAt(f, spot); spot.y = g.y(spot.x, spot.z) * U.uRise.value + 0.2;
  if (still && f === 1 && !arrived) { arrived = true; say({ type: 'at', f: 1 }); say({ type: 'arrived' }); return; } // no flight: the page fades in over the flat map
  if (!still) place(k); else place(0);
  if (arrived && !still) { lift += dt; U.uFill.value = 1 - smoothstep(lift, 0.12, 0.95); U.uLines.value = 1 - smoothstep(lift, 0.55, 1.7); }
  r.setClearColor(tint.copy(INK).lerp(SKY, U.uRise.value), U.uFill.value); r.render(scene, cam); if (first) { first = false; say({ type: 'drawn' }); } const p = Math.floor(f * 100); if (p !== told) { told = p; say({ type: 'at', f }); } if (f === 1 && !arrived) { arrived = true; say({ type: 'arrived' }); }
  if (lift > 1.75) { dead = true; r.forceContextLoss(); say({ type: 'gone' }); }
};

port.onmessage = async ({ data: m }) => {
  if (m.type === 'to') goal = Math.max(goal, m.f); else if (m.type === 'hold') { held = true; say({ type: 'held' }); } else if (m.type === 'go') held = false; else if (m.type === 'end') { held = false; ending = true; } else if (m.type === 'size') { size = m; if (r) fit(); } else if (m.type === 'start') {
    try {
      born = performance.now(); least = m.least; size = m; still = m.still; r = new THREE.WebGLRenderer({ canvas: m.canvas, alpha: true, antialias: true, premultipliedAlpha: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace;
      const [map, man] = await Promise.all([Grid.load('map', 100, 1.3), fetch('/img/hiker.webp').then((x) => x.blob()).then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none' })).catch(() => null)]); g = map;
      path = new THREE.CatmullRomCurve3(ROUTE.map(([la, lo]) => V(g.x(lo), 0, g.z(la))), false, 'centripetal'); fit(); build(man); place(0); await r.compileAsync(scene, cam);
      // The real mountains need the graphics chip more than this does: draw a smaller picture if it is slow, and leave it at least two thirds of the time.
      let ms = cost(); if (ms > 7) { sharp = clamp(Math.sqrt(7 / ms), 0.6, 1); fit(); ms = cost(); } wait = Math.min(66, ms * 3); if (location.search === '?debug') console.log(`loading scene: ${ms.toFixed(1)} ms a picture, sharpness ${sharp.toFixed(2)}`); last = performance.now(); requestAnimationFrame(tick);
    } catch (e) { console.warn('The loading scene could not start; the flat map stays.', e); say({ type: 'failed' }); }
  }
};
