import * as THREE from 'three';

/** Random values in a texture: far quicker to compile and to draw than hashing in every pixel. */
const dots = (n: number) => { let s = 9173; return Float32Array.from({ length: n }, () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646); };
const half = (a: Float32Array) => Uint16Array.from(a, (v) => THREE.DataUtils.toHalfFloat(v));
const soft = <T extends THREE.Texture>(t: T) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const n2 = soft(new THREE.DataTexture(half(dots(65536)), 256, 256, THREE.RedFormat, THREE.HalfFloatType));
const n3 = new THREE.Data3DTexture(half(dots(48 ** 3)), 48, 48, 48); n3.format = THREE.RedFormat; n3.type = THREE.HalfFloatType; n3.wrapR = THREE.RepeatWrapping; soft(n3);

/** One set of light and air values, shared by every material in every scene. */
export const U = {
  tN2: { value: n2 as THREE.Texture }, tN3: { value: n3 as THREE.Texture },
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.4, 0.3, 0.2) }, uSunCol: { value: new THREE.Color() },
  uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uFog: { value: new THREE.Color() },
  uAmb: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uDens: { value: 0.01 },
  uMist: { value: new THREE.Vector4(6, 0.3, 0.5, 1) }, // height, density, falloff, patchiness
  uMistCol: { value: new THREE.Color() }, uStars: { value: 0 }, uCloud: { value: 0.5 }, uWhite: { value: 0 }, uExp: { value: 1 },
  uTorch: { value: new THREE.Vector4(0, 0, -1, 0) }, // direction, strength
  uFire: { value: new THREE.Vector4(0, 0, 0, 0) }, // position, strength
};
export type Uniforms = typeof U;

export const NOISE = /* glsl */ `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
uniform sampler2D tN2;uniform highp sampler3D tN3;
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tN2,(i+f+.5)/256.,0.).r;}
float vn3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tN3,(i+f+.5)/48.,0.).r;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
float fb3(vec3 p){return vn3(p)*.55+vn3(p*2.1+3.7)*.28+vn3(p*4.3+8.1)*.15;}
float fb2(vec2 p){return vn(p)*.55+vn(mat2(1.6,1.2,-1.2,1.6)*p+7.1)*.28+vn(p*4.1+3.3)*.15;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=mat3(0.,1.62,1.22,-1.62,.73,-.98,-1.22,-.98,1.3)*p+5.7;a*=.5;}return s;}
`;

export const AIR = /* glsl */ `
uniform float uTime,uDens,uStars,uCloud,uWhite,uExp;uniform vec3 uSun,uSunCol,uTop,uHor,uFog,uAmb,uGnd,uMistCol;uniform vec4 uMist,uTorch,uFire;
vec3 skyBase(vec3 rd){float h=max(rd.y,0.);vec3 c=mix(uHor,uTop,1.-exp(-h*3.6));float s=max(dot(rd,uSun),0.);
 c+=uSunCol*(pow(s,6.)*.10+pow(s,48.)*.22)*smoothstep(-.14,.05,uSun.y);return c;}
vec3 airCol(vec3 rd){float s=max(dot(rd,uSun),0.);return uFog+uSunCol*(pow(s,5.)*.20+pow(s,24.)*.16)*smoothstep(-.14,.05,uSun.y);}
vec3 atmos(vec3 col,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);vec3 rd=v/d;
 float k=uMist.z,ry=abs(rd.y)<1e-3?1e-3:rd.y,a=cameraPosition.y-uMist.x;
 float od=uMist.y*exp(-k*clamp(a,-3.,40.))*(1.-exp(-clamp(k*ry*d,-20.,20.)))/(k*ry);
 float pat=mix(1.,smoothstep(.22,.72,vn(wp.xz*.11+uTime*.012)+.35*vn(wp.xz*.37-uTime*.02)-.12),uMist.w);
 float m=1.-exp(-max(od,0.)*pat);vec3 mc=uMistCol+uSunCol*pow(max(dot(rd,uSun),0.),4.)*.16;col=mix(col,mc,m);float ae=1.-exp(-pow(d*uDens,1.35));return mix(col,airCol(vec3(rd.x,max(rd.y,.0),rd.z)),ae);}
vec3 grade(vec3 c){c=mix(c,uMistCol,uWhite);c*=uExp;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.02);return pow(c,vec3(1./2.2));}
`;

export const fromHex = (h: string) => new THREE.Color(h); // three converts sRGB hex to linear
export const mat = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform> = {}, o: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ vertexShader: NOISE + AIR + vertexShader, fragmentShader: NOISE + AIR + fragmentShader, uniforms: { ...U, ...uniforms }, ...o });

/** Sky: gradient, sun, drifting high cloud, stars. Drawn behind everything. */
export const makeSky = () => {
  const m = mat(`varying vec3 vD;void main(){vec4 p=vec4(position.xy,1.,1.);vec4 v=inverse(projectionMatrix)*p;vD=mat3(inverse(viewMatrix))*(v.xyz/v.w);gl_Position=vec4(position.xy,.999999,1.);}`,
    `varying vec3 vD;void main(){vec3 rd=normalize(vD);vec3 c=skyBase(rd);
 if(rd.y>0.01){vec2 q=rd.xz/(rd.y+.16);float n=fb2(q*1.15+uTime*.006)*.75+fb2(q*vec2(.7,3.1)-uTime*.01)*.45;float cl=smoothstep(.60-.22*uCloud,.98,n)*smoothstep(.01,.2,rd.y)*uCloud;
  float lit=pow(max(dot(rd,uSun),0.),3.);c=mix(c,uAmb*1.1+uSunCol*(.16+.5*lit)+uHor*.35,cl*.8);
  if(uStars>.01){vec3 g=rd*170.;vec3 i=floor(g);float s=h31(i);vec3 f=fract(g)-.5;float st=smoothstep(.985,1.,s)*smoothstep(.36,.0,length(f))*(.6+.4*sin(uTime*2.+s*900.));
   float mw=smoothstep(.45,.9,fbm(rd.xz*3.+rd.y*2.))*exp(-pow(dot(rd,normalize(vec3(.6,.35,-.5)))*2.6,2.));c+=uStars*(st*vec3(1.,.96,.88)*1.7+mw*vec3(.045,.06,.09))*(1.-cl);}}
 float s=max(dot(rd,uSun),0.);c+=uSunCol*smoothstep(.99955,.9998,s)*3.*step(-.02,rd.y);
 c=mix(airCol(rd),c,smoothstep(-.015,.11,rd.y));
 c+=(h1(gl_FragCoord.xy+fract(uTime))-.5)/300.;gl_FragColor=vec4(grade(c),1.);}`, {}, { depthWrite: false });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = 20; // last of the solid things, so hidden sky costs nothing
  return s;
};
