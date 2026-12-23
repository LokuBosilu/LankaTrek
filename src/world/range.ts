import * as THREE from 'three';
import { Grid, canopyTile } from './grid';
import { rest } from './rest';
import { U, makeSky, mat } from './glsl';
import { FALLS, ROUTE } from './route';

const HEIGHT = /* glsl */ `
uniform highp sampler2D tH;uniform vec2 uGrid,uSize;uniform float uK;
float th(ivec2 i){return texelFetch(tH,clamp(i,ivec2(0),ivec2(uGrid)-1),0).r;}
vec4 cr(float t){float a=t*t,b=a*t;return .5*vec4(-t+2.*a-b,2.-5.*a+3.*b,t+4.*a-3.*b,-a+b);}
float hgt(vec2 p){vec2 g=(p/uSize+.5)*uGrid-.5,i=floor(g),f=g-i;vec4 x=cr(f.x),y=cr(f.y);ivec2 q=ivec2(i);float s=0.;
 for(int j=0;j<4;j++){vec4 r=vec4(th(q+ivec2(-1,j-1)),th(q+ivec2(0,j-1)),th(q+ivec2(1,j-1)),th(q+ivec2(2,j-1)));s+=dot(r,x)*y[j];}return s*uK;}
float hlin(vec2 p){vec2 g=(p/uSize+.5)*uGrid-.5,i=floor(g),f=g-i;ivec2 q=ivec2(i);return mix(mix(th(q),th(q+ivec2(1,0)),f.x),mix(th(q+ivec2(0,1)),th(q+ivec2(1,1)),f.x),f.y)*uK;}
`;

/** The Knuckles Range from the air. 1 unit is 100 metres. */
export class Range {
  scene = new THREE.Scene(); trees: THREE.Mesh[] = []; dots!: THREE.InstancedMesh; walk = { value: 0 };
  private shadow!: THREE.WebGLRenderTarget; private sq!: THREE.Mesh; private sc = new THREE.Scene(); private cam = new THREE.Camera(); private last = new THREE.Vector3(9, 9, 9);
  path!: THREE.CatmullRomCurve3;
  private constructor(public g: Grid) {}
  /** Built in small steps, so the page never freezes. `on` hears how far it is, 0 to 1. */
  static async make(g: Grid, quality: number, on: (f: number) => void = () => {}) { const r = new Range(g); await r.build(g, quality, on); return r; }
  private async build(g: Grid, quality: number, on: (f: number) => void) {
    // the two open grasslands of day 3; the land-cover data shows them half hidden by scrub
    for (const [la, lo, rad] of [[7.4752, 80.7962, 6], [7.4988, 80.7955, 5]]) { const x0 = g.x(lo), z0 = g.z(la); for (let j = 0; j < g.d; j++) for (let i = 0; i < g.w; i++) { const x = ((i + 0.5) / g.w - 0.5) * g.ux, z = ((j + 0.5) / g.d - 0.5) * g.uz; if (Math.abs(z - z0) > rad + 2) break; if (Math.abs(x - x0) > rad + 2) continue; const d = Math.hypot(x - x0, z - z0) + Math.sin(x * 1.1) * 0.9 + Math.sin(z * 1.5 + x) * 0.7; if (d < rad && g.cover[j * g.w + i] === 10) g.cover[j * g.w + i] = 30; } }
    const teaAt = [g.x(80.787), g.z(7.4135)], pad = [[7.5142, 80.792], [7.506, 80.7895], [7.499, 80.7868], [7.522, 80.7965], [7.4415, 80.8442]].map(([a, o]) => [g.x(o), g.z(a)]);
    const [tA, tB] = await g.maps((x, z, m) => { if (m >= 1330) return 0; const a = (x - teaAt[0]) / 26, b = (z - teaAt[1]) / 20, d = a * a + b * b; return d >= 1 ? 0 : Math.min(1, (1 - Math.sqrt(d)) * 3); },
      (x, z, m) => { let v = 0; for (const [a, b] of pad) { const p = x - a, q = z - b, d = p * p + q * q; if (d < 42.25) v = Math.max(v, 1 - Math.sqrt(d) / 6.5); } return m < 640 || v > 0.6 ? Math.max(0, Math.min(1, v * 3)) : 0; });
    on(0.4); const canopy = await canopyTile(); on(0.7);
    const T = { tH: { value: g.heightTex() }, tA: { value: tA }, tB: { value: tB }, tC: { value: canopy }, tS: { value: null as THREE.Texture | null }, uGrid: { value: new THREE.Vector2(g.w, g.d) }, uSize: { value: new THREE.Vector2(g.ux, g.uz) }, uK: { value: g.lift / g.unit } };
    // long soft mountain shadows, marched across the height grid whenever the sun moves
    this.shadow = new THREE.WebGLRenderTarget(g.w >> 1, g.d >> 1, { depthBuffer: false }); T.tS.value = this.shadow.texture;
    this.sq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(`varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`, `${HEIGHT}varying vec2 vU;void main(){vec2 p=(vU-.5)*uSize;float y=hlin(p)+.12;vec3 s=uSun;float sh=1.,t=.5;
 for(int i=0;i<60;i++){vec2 q=p+s.xz*t;float d=y+s.y*t-hlin(q);sh=min(sh,.5+d*16./(t+3.));t+=.38+t*.055;if(sh<0.||t>150.)break;}gl_FragColor=vec4(vec3(smoothstep(0.,1.,sh)),1.);}`, T)); this.sc.add(this.sq); this.sq.frustumCulled = false;

    const N = quality > 1 ? 128 : 104, geo = new THREE.InstancedBufferGeometry(); const pos = new Float32Array((N + 1) ** 2 * 3); const idx: number[] = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.set([i - N / 2, j - N / 2, 0], (j * (N + 1) + i) * 3);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; (i + j) & 1 ? idx.push(a, c, b, b, c, d) : idx.push(a, c, d, a, d, b); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx); const s0 = quality > 1 ? 0.15 : 0.2; geo.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3, 4, 5].map((l) => s0 * 2 ** l)), 1)); geo.instanceCount = 6;
    const land = new THREE.Mesh(geo, mat(`${HEIGHT}attribute float aS;varying vec3 vP;varying float vL;
 void main(){float N=${N}.;vec2 c=floor(cameraPosition.xz/(2.*aS)+.5)*2.*aS;vec2 g=position.xy;vec2 r=abs(g)/(N*.5);float m=smoothstep(.78,.96,max(r.x,r.y));vec2 od=mod(g+N*.5,2.);vec2 p=c+(g-od*m)*aS;
  p=clamp(p,-.499*uSize,.499*uSize);float y=hgt(p);float s1=aS*.5;vec2 ci=floor(cameraPosition.xz/(2.*s1)+.5)*2.*s1;vec2 q=abs(p-ci);if(aS>${(s0 * 1.5).toFixed(3)}&&max(q.x,q.y)<N*.25*aS-1.6*aS)y-=aS*2.5+1.;
  vP=vec3(p.x,y,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      `uniform sampler2D tA,tB,tC,tS;uniform vec2 uSize;varying vec3 vP;
 void main(){vec2 uv=vP.xz/uSize+.5;vec4 a=texture2D(tA,uv),b=texture2D(tB,uv);vec2 sl=(a.xy-.5)*2.;vec3 n=vec3(sl.x,sqrt(max(.02,1.-dot(sl,sl))),sl.y);
 float d=length(vP-cameraPosition),w1=vn(vP.xz*2.7),w2=fbm(vP.xz*.16),w3=vn(vP.xz*9.);
 vec4 c1=texture2D(tC,vP.xz*.62),c2=texture2D(tC,vP.zx*.171+.3);
 float steep=1.-n.y;float forest=smoothstep(.35,.62,a.w+(w1-.5)*.35);float rock=smoothstep(.47,.60,steep+(w2-.5)*.16+(w1-.5)*.12)*(1.-b.x);
 vec3 fo=mix(vec3(.011,.021,.010),vec3(.050,.076,.028),c1.z*.75+c2.z*.25);fo=mix(fo,vec3(.088,.088,.030),smoothstep(.62,1.,c1.w)*.45*c1.z);fo*=.72+.62*w2;fo=mix(fo,fo*vec3(.80,1.02,1.12),smoothstep(9.,20.,vP.y));
 vec3 gr=mix(vec3(.080,.092,.030),vec3(.165,.140,.058),w2*1.1)*(.78+.34*w1+.16*w3);gr*=mix(1.,.62+.76*vn(vP.xz*vec2(34.,21.)),smoothstep(24.,5.,d));
 vec3 ro=vec3(.2),te=ro,pd=ro;
 if(rock>.01){float str=fb2(vec2((vP.x+vP.z)*1.3,vP.y*7.)),dr=vn(vec2((vP.x-vP.z)*9.,vP.y*1.1));ro=mix(vec3(.10,.088,.072),vec3(.33,.285,.225),str*.75+dr*.35)*(.55+.75*w3);ro=mix(ro,vec3(.05,.072,.025),smoothstep(.45,.7,w1*.6+w2*.5)*.6);}
 float rows=vP.y*52.+w1*2.6+w3*.5;float fr=fwidth(rows);if(b.x>.05){float row=mix(.5+.5*sin(rows*6.283*.5),.5,smoothstep(.35,.9,fr));te=mix(vec3(.020,.036,.012),vec3(.068,.112,.026),mix(.42,row,.62))*(.62+.35*w2+.45*w3);}
 float st=vP.y*11.+w2*3.;float sf=fwidth(st);if(b.y>.05){float ed=mix(smoothstep(.0,.16,fract(st))*.75+.25,.8,smoothstep(.25,.8,sf));pd=mix(vec3(.066,.125,.024),vec3(.150,.175,.045),h1(vec2(floor(st),floor(w2*7.))))*ed;}
 vec3 al=mix(gr,fo,forest);al=mix(al,te,smoothstep(.3,.7,b.x+(w1-.5)*.3)*(1.-smoothstep(.72,.95,vn(vP.xz*1.3+9.))));al=mix(al,pd,smoothstep(.35,.6,b.y+(w1-.5)*.25));al=mix(al,ro,rock);
 float fk=forest*(1.-rock)*(1.-smoothstep(.3,.7,b.x));vec2 cn=((c1.xy-.5)*1.5+(c2.xy-.5)*.7)*fk+(vec2(vn(vP.xz*7.),vn(vP.xz*7.+31.))-.5)*(.13+rock*1.3)*(1.-fk);vec3 nn=normalize(n+vec3(cn.x,0.,cn.y)*mix(1.,.45,smoothstep(20.,90.,d)));
 float sh=texture2D(tS,uv).r;float nl=dot(nn,uSun);float dif=mix(max(nl,0.),max((nl+.25)/1.25,0.),fk);float ao=mix(.35,1.,a.z)*mix(1.,.55+.6*c1.z,fk);
 vec3 li=uSunCol*dif*sh+uAmb*ao*(.55+.45*nn.y)+uGnd*(1.-nn.y)*.6*ao;vec3 col=al*li*1.9;
 vec3 rd=normalize(vP-cameraPosition);col+=al*uSunCol*sh*pow(max(dot(rd,uSun),0.),3.)*fk*.9;
 if(b.w>.4){float f=pow(1.-max(-rd.y,0.),3.);vec3 wr=skyBase(reflect(rd,normalize(vec3((w3-.5)*.05,1.,(w1-.5)*.05))));col=mix(vec3(.02,.05,.055),wr,.25+.7*f);}
 gl_FragColor=vec4(grade(atmos(col,vP)),1.);}`, T)); land.frustumCulled = false;
    this.scene.add(makeSky(), land);

    this.path = new THREE.CatmullRomCurve3(ROUTE.map(([la, lo]) => { const x = g.x(lo), z = g.z(la); return new THREE.Vector3(x, 0, z); }), false, 'centripetal');
    await rest(); await this.plant(T, quality); on(1); this.dots = this.trail(); this.scene.add(this.dots, this.water());
  }

  /** White water running down the real slope below each point. */
  private water() {
    const g = this.g, p: number[] = [], u: number[] = [], ix: number[] = []; const e = 0.18, sl = (x: number, z: number) => [g.y(x + e, z) - g.y(x - e, z), g.y(x, z + e) - g.y(x, z - e)];
    FALLS.forEach(([la, lo], f) => { let x = g.x(lo), z = g.z(la); const pts: [number, number][] = [[x, z]]; for (let k = 0; k < 5; k++) { const [a, b] = sl(x, z), l = Math.hypot(a, b) || 1; x += (a / l) * 0.12; z += (b / l) * 0.12; pts.unshift([x, z]); } [x, z] = pts[pts.length - 1]; for (let k = 0; k < 22; k++) { const [a, b] = sl(x, z), l = Math.hypot(a, b) || 1; if (l < 0.05) break; x -= (a / l) * 0.12; z -= (b / l) * 0.12; pts.push([x, z]); }
      const o = p.length / 3, n = pts.length; pts.forEach(([a, b], k) => { const q = pts[Math.min(n - 1, k + 1)], r = pts[Math.max(0, k - 1)]; const dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1, w = 0.05 + (k / n) * 0.075; for (const s of [-1, 1]) { const X = a - (dz / l) * w * s, Z = b + (dx / l) * w * s; p.push(X, Math.max(g.y(X, Z), g.y(a, b)) + 0.07, Z); u.push(s * 0.5 + 0.5, k / (n - 1)); } if (k < n - 1) { const i = o + k * 2; ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); } }); void f; });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); ge.setIndex(ix);
    const m = new THREE.Mesh(ge, mat(`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, `varying vec2 vU;varying vec3 vP;void main(){float t=uTime*1.5;float s=vn(vec2(vU.x*9.,vU.y*22.-t*3.))*.6+vn(vec2(vU.x*21.,vU.y*48.-t*6.))*.5;float e=smoothstep(0.,.35,vU.x)*smoothstep(1.,.65,vU.x);float a=(.35+.65*smoothstep(.3,.62,s))*smoothstep(.12,.5,s*e+e*.3)*(.62+.38*vn(vec2(vP.y*2.3,vU.y*7.)))*smoothstep(0.,.05,vU.y)*smoothstep(1.,.86,vU.y);gl_FragColor=vec4(grade(atmos(vec3(.80,.86,.90)*(uAmb*1.2+uSunCol*.42)*(.35+.8*s),vP)),a*(1.-uWhite));}`, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.renderOrder = 2; m.frustumCulled = false; return m;
  }

  /** Individual trees along the walk; past them the canopy tile takes over. */
  private async plant(T: Record<string, THREE.IUniform>, quality: number) {
    const g = this.g; let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const ico = new THREE.IcosahedronGeometry(1, 1); const p = ico.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const b = 1 + 0.2 * Math.sin(x * 5 + 1) * Math.sin(y * 4.3) * Math.sin(z * 5.5 + 2) + 0.13 * Math.sin(x * 11 + y * 9) * Math.sin(z * 12 + 1); p.setXYZ(i, x * b, (y < 0 ? y * 0.75 : y * 0.92) * b, z * b); }
    ico.computeVertexNormals();
    const m = mat(`attribute vec4 aP;attribute vec3 aQ;varying vec3 vP,vN;varying vec3 vI;void main(){float c=cos(aQ.x),q=sin(aQ.x);mat2 r=mat2(c,-q,q,c);vec3 l=position;l.xz=r*l.xz;vec3 n=normal;n.xz=r*n.xz;
 float far=smoothstep(22.,14.,distance(aP.xyz,cameraPosition));vP=aP.xyz+l*vec3(1.,aQ.y,1.)*aP.w*far;vN=n;vI=vec3(aQ.z,position.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      `uniform sampler2D tS,tA;uniform vec2 uSize;varying vec3 vP,vN,vI;void main(){vec3 n=normalize(vN);float k=vn3(vP*46.),k2=vn3(vP*120.);n=normalize(n*.8+vec3(0.,.6,0.)+(vec3(k,k2,vn3(vP*46.+9.))-.5)*.8);vec2 uv=vP.xz/uSize+.5;float sh=texture2D(tS,uv).r,ao=texture2D(tA,uv).b;
 vec3 al=mix(vec3(.038,.060,.024),vec3(.092,.124,.046),vI.x);al=mix(al,vec3(.105,.092,.034),step(.93,vI.x)*.7);al*=.7+.4*k+.35*k2;float up=smoothstep(-.9,.8,vI.y);
 float nl=dot(n,uSun);vec3 li=uSunCol*max((nl+.2)/1.2,0.)*sh*(.35+.65*up)+uAmb*mix(.45,1.,ao)*(.45+.6*up);vec3 rd=normalize(vP-cameraPosition);vec3 col=al*li*1.9+al*uSunCol*sh*pow(max(dot(rd,uSun),0.),3.)*1.1*up;gl_FragColor=vec4(grade(atmos(col,vP)),1.);}`, T);
    const L = this.path.getLength(), chunks = 26, per: number[][] = Array.from({ length: chunks }, () => []); const target = quality > 1 ? 27000 : 13000; const v = new THREE.Vector3(), tn = new THREE.Vector3();
    for (let i = 0; i < target; i++) {
      if (i % 64 === 0) await rest();
      const u = rnd(), side = (rnd() + rnd() - 1) * 3.6; this.path.getPoint(u, v); this.path.getTangent(u, tn); const x = v.x - tn.z * side, z = v.z + tn.x * side; const c = g.cell(x, z), m0 = g.metres(x, z);
      const tea = Math.hypot((x - g.x(80.787)) / 26, (z - g.z(7.4135)) / 20) < 0.95 && m0 < 1330, pad = Math.hypot(x - g.x(80.789), z - g.z(7.507)) < 9 && m0 < 640; const cv = g.cover[c];
      if (cv === 80 || (pad && rnd() < 0.97) || (tea && rnd() < 0.93) || (cv !== 10 && rnd() < 0.93)) continue;
      const r = (tea || cv !== 10 ? 0.04 : 0.062) + rnd() ** 2 * 0.075; if (Math.abs(side) > 1.4 && rnd() < (Math.abs(side) - 1.4) * 0.5) continue; per[Math.min(chunks - 1, Math.floor(u * chunks))].push(x, g.y(x, z) + r * 0.4, z, r, rnd() * 6.28, 0.8 + rnd() * 0.5, rnd());
    }
    for (const c of per) { await rest(); if (!c.length) continue; const n = c.length / 7, ge = new THREE.InstancedBufferGeometry(); ge.index = ico.index; ge.setAttribute('position', ico.attributes.position); ge.setAttribute('normal', ico.attributes.normal); const a = new Float32Array(n * 4), b = new Float32Array(n * 3); const box = new THREE.Box3(); for (let i = 0; i < n; i++) { a.set(c.slice(i * 7, i * 7 + 4), i * 4); b.set(c.slice(i * 7 + 4, i * 7 + 7), i * 3); box.expandByPoint(v.set(c[i * 7], c[i * 7 + 1], c[i * 7 + 2])); } ge.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); ge.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 3)); ge.instanceCount = n; ge.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); ge.boundingSphere.radius += 0.5; const me = new THREE.Mesh(ge, m); this.trees.push(me); this.scene.add(me); }
    void L;
  }

  /** Marks along the route: walked ones turn brand green. */
  private trail() {
    const n = 520, m = mat(`attribute float aU;varying vec2 vQ;varying float vA;uniform float uWalk;void main(){vQ=uv*2.-1.;vec4 c=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=clamp(-c.z*.0042,.016,.12);vA=aU;c.xy+=position.xy*s*2.;gl_Position=projectionMatrix*c;}`,
      `varying vec2 vQ;varying float vA;uniform float uWalk;void main(){float r=length(vQ);float a=smoothstep(1.,.7,r)*(1.-uWhite);vec3 c=vA<uWalk?vec3(.39,.86,.29):vec3(1.);gl_FragColor=vec4(c,a*(vA<uWalk?1.:.72));}`, { uWalk: this.walk }, { transparent: true, depthWrite: false });
    const q = new THREE.PlaneGeometry(1, 1), im = new THREE.InstancedMesh(q, m, n), M = new THREE.Matrix4(), v = new THREE.Vector3(), a = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.path.getPointAt(i / (n - 1), v); M.makeTranslation(v.x, this.g.y(v.x, v.z) + 0.24, v.z); im.setMatrixAt(i, M); a[i] = i / (n - 1); }
    q.setAttribute('aU', new THREE.InstancedBufferAttribute(a, 1)); im.frustumCulled = false; im.renderOrder = 5; return im;
  }
  prepare(r: THREE.WebGLRenderer, cam: THREE.Camera) { for (const t of this.trees) t.visible = t.geometry.boundingSphere!.center.distanceTo(cam.position) < 22.5 + t.geometry.boundingSphere!.radius; if (this.last.distanceToSquared(U.uSun.value) < 2e-4) return; this.last.copy(U.uSun.value); const t = r.getRenderTarget(); r.setRenderTarget(this.shadow); r.render(this.sc, this.cam); r.setRenderTarget(t); }
  /** Can the camera see this point, or is a mountain in the way? */
  sees(from: THREE.Vector3, to: THREE.Vector3) { for (let i = 1; i < 40; i++) { const t = (i / 40) ** 1.3 * 0.985; const x = from.x + (to.x - from.x) * t, z = from.z + (to.z - from.z) * t; if (this.g.y(x, z) > from.y + (to.y - from.y) * t + 0.15) return false; } return true; }
}
