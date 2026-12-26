// DIEZ MARES para comparar (mares.html). No forma parte del juego: usa su cámara, su caña y sus siluetas, pero nada de aquí se carga al jugar.
// h: altura del agua. Se escribe una sola vez y vale para GLSL y para JS (solo números sueltos, sin vec), así el corcho siempre flota donde toca.
// p: color de cada bloque. Puede cambiar c (color), f (espuma 0-1), y (altura), sz (tamaño del bloque) y cut (1 = no hay bloque).
import * as THREE from 'three';
import { createSea, U as U0, W as W0, waveH } from './sea.js';
import { solid, geo, boxGeo, shadow } from './models.js';
THREE.ColorManagement.enabled = false;
const X = n => `vec3(${[n >> 16 & 255, n >> 8 & 255, n & 255].map(v => (v / 255).toFixed(3)).join()})`;
const FIELD = 'sin(x*.3+t*.16+sin(z*.27-t*.1)*1.3)+sin(z*.4-t*.24+sin(x*.24+t*.07)*1.5)+sin(x*.75+z*.6+t*.3)*.22';
const layer = (thr, y, col, lit, rim) => ({ s: [.4, .4], y, down: .55, h: `return ${FIELD};`, flat: 1, p: `if(h<${thr}) cut=1.; c=mix(c,${X(lit)},step(h,${thr + .2})*${rim}); ` + (thr < 1 ? `float s=hgt(q.x-.7,q.y-1.); c*=1.-.24*step(${thr < 0 ? .1 : 1.05},s);` : `f=step(h,${thr + .16})*.9;`), c: col });

const SEAS = [
  { n: 'Oleaje', d: 'Olas largas que vienen hacia ti. El color depende de la altura y la espuma solo sale en la cresta.',
    L: [{ s: [.5, .5], q: .25, c: 0x1aa9c8, h: 'float a=sin(z*.7-t*1.4+sin(x*.17+t*.2)*1.5+x*.1)*.5+.5; return a*a*1.7+sin(x*.6+z*.25+t*.8)*.16+sin(x*.23-z*.5+t*.6)*.22;',
      p: `c=ramp(floor(clamp(h/1.75,0.,1.)*5.+(r-.5)*.3+.5)/5.,${X(0x0697bd)},${X(0x14b4cc)},${X(0x3fcbd3)},${X(0x97efdf)}); f=step(1.5,h+(V2(q*vec2(.45,1.1)+vec2(0.,-uT*.5))-.5)*1.1);` }] },
  { n: 'Laguna', d: 'Agua transparente y tranquila sobre un fondo de arena. La red de luz del sol se mueve por el fondo.',
    L: [{ s: [.4, .4], q: .3, y: -2.4, c: 0xf6e6b8, sh: .5, h: 'return sin(x*.3+sin(z*.21)*2.)*.35+sin(z*.4+x*.18)*.35;',
        p: `float D=smoothstep(.1,.72,V2(q*.1+vec2(4.,1.))); c=ramp(floor(D*6.+r*.3)/6.,${X(0xe9f0c4)},${X(0x84e6d2)},${X(0x3bcfd3)},${X(0x14aecb)}); float e=lace(q*.3,uT*.55); c+=(vec3(1.,1.,.94)-c)*(step(e,.07)*.5+step(e,.14)*.2);` },
      { s: [.8, .8], a: .16, down: .25, c: 0x5fe3e0, h: 'return sin(x*.3+z*.45-t*.8)*.14+sin(x*-.5+z*.3+t*.6)*.1;', p: `f=.8*step(.9,V2(q*vec2(.22,.7)+vec2(uT*.12,-uT*.25)));` }] },
  { n: 'Bloques de juguete', d: 'Pocos bloques, grandes y con canto redondeado. Cada uno flota a su ritmo. El más simple de todos.',
    L: [{ s: [1.1, 1.1], c: 0x2bbcd0, bev: .13, h: 'return sin(z*.5-t*1.1+x*.18)*.5+sin(x*.42+t*.7)*.28;',
      p: `y+=sin(uT*1.3+r*40.)*.09; float k=h*.65+.5+(r-.5)*.22; c=k<.3?${X(0x0fa3c4)}:k<.62?${X(0x2bb9d0)}:k<.92?${X(0x5cd9d8)}:${X(0xa9f3e4)}; f=step(1.06,k+(V2(q*.3+uT*.1)-.5)*.35);` }] },
  { n: 'Encaje', d: 'Una red de espuma que se estira y se deshace sobre agua turquesa. El más de dibujo animado.',
    L: [{ s: [.3, .3], q: .15, c: 0x22b4cd, h: 'return sin(z*.45-t*.7+sin(x*.2)*1.2)*.3+sin(x*.5+t*.5)*.14;',
      p: `vec2 w=q*vec2(.27,.38)+vec2(sin(q.y*.2+uT*.2)*.35,-uT*.14); float e=lace(w,uT*.4),g=V2(q*.12+vec2(uT*.05,-uT*.1)); c=mix(${X(0x0fa2c4)},${X(0x38cdd3)},floor(clamp(g*1.2+h*.5,0.,1.)*4.+.5)/4.);
        float e2=lace(w+vec2(.05,-.11),uT*.4); c*=1.-.17*step(e2,.02+g*.1); f=step(e,.015+g*.1); y+=f*.15;` }] },
  { n: 'Rompientes', d: 'Olas que rompen: frente blanco y empinado, y detrás una estela de espuma que se va abriendo.',
    L: [{ s: [.45, .45], q: .22, c: 0x1aa9c8, h: 'float w=(z-t*2.1+sin(x*.16)*2.2+sin(x*.41+2.)*.6)/10.; float u=w-floor(w); gA=u; gB=floor(w); return smoothstep(.3,.8,u)*(1.-smoothstep(.86,1.,u))*(1.25+sin(x*.3+gB*2.)*.5)+sin(x*.5+z*.3+t*.7)*.12;',
      p: `float a=smoothstep(-.4,.7,sin(q.x*.3+gB*2.)),n=V2(q*vec2(.8,.65)+gB*9.),e=lace(q*vec2(.5,.42)+vec2(gB*3.,-uT*.09),uT*.3); c=ramp(floor(clamp(gA*1.15,0.,1.)*5.+(r-.5)*.4)/5.,${X(0x36c6d0)},${X(0x10a5c6)},${X(0x2dbccf)},${X(0x9cf2e2)});
        c=mix(c,${X(0x36c6d0)},step(.93,gA)); f=step(.76-n*.05,gA)*step(gA,.93)*step(.22,a+n*.25); float tr=smoothstep(.12,.76,gA)*step(gA,.76); f=max(f,step(e,tr*tr*.34*a)*.92);` }] },
  { n: 'Cubitos', d: 'Cubos sueltos con hueco entre ellos. Crecen al pasar la ola y encogen en el valle.',
    L: [{ s: [4, 4], y: -2.2, c: 0x0790b6, h: 'return 0.;', p: '' },
      { s: [.75, .75], c: 0x2bbcd0, down: .8, bev: .1, h: 'float a=sin(z*.6-t*1.3+sin(x*.22+t*.15)*1.3)*.5+.5; return a*1.25+sin(x*.5-t*.6)*.18;',
      p: `float k=clamp(h/1.3,0.,1.); sz=.5+k*.42; c=ramp(floor(k*5.+r*.6)/5.,${X(0x0fa0c2)},${X(0x22b2cc)},${X(0x55d8d6)},${X(0xb4f6e6)}); f=step(1.24,k+V2(q*.5+uT*.15)*.42);` }] },
  { n: 'Microvóxel', d: 'Bloques muy pequeños y oleaje de verdad, con brillos del sol. El más realista y el que más bloques usa.',
    L: [{ s: [.22, .22], q: .07, c: 0x16a3c4, slope: 1.5, h: 'float a=1.-abs(sin(z*.32-t*.62+x*.09+sin(x*.2+t*.2)*.6)); float b=1.-abs(sin(x*.33+z*.42-t*.8+sin(z*.3)*.5)); float d=1.-abs(sin(x*-.62+z*.7-t*1.1)); return a*a*.95+b*b*.5+d*d*.22+sin(x*1.7+z*1.3-t*2.)*.05;',
      p: `float k=clamp(h/1.45,0.,1.); c=ramp(k,${X(0x0596bc)},${X(0x1aaccb)},${X(0x4fd6d6)},${X(0xb0f5e6)}); float n=V2(q*1.3+vec2(uT*.2,-uT*.5)); f=step(1.12,k+n*.42); c+=step(.985,r)*step(.35,k)*step(.55,sin(uT*2.5+r*900.))*.5;` }] },
  { n: 'Recortable', d: 'Cuatro láminas de agua a distinta altura, como cartulina recortada. Pega con los menús del juego.',
    L: [{ s: [.4, .4], y: -2.7, c: 0x0a97bd, down: .4, flat: 1, h: `return ${FIELD};`, p: 'float s=hgt(q.x-.7,q.y-1.); c*=1.-.24*step(-.75,s);' }, layer(-.75, -1.8, 0x1ea7c8, 0x4fc7d8, .8), layer(.1, -.9, 0x45cad2, 0x86e8e0, .8), layer(1.05, 0, 0x98eedd, 0xffffff, .5)] },
  { n: 'Escamas', d: 'Olas en abanico, como en los estampados japoneses. Cada abanico sube y baja por su cuenta.',
    L: [{ s: [.25, .25], q: .1, c: 0x1aa9c8, sh: .6, h: 'float R=3.2; float zz=z-t*.45; float n=floor(zz/1.6); float best=9.; float id=0.; for(int i=0;i<4;i++){ if(best>1.){ float k=n+2.-float(i); float o=mod(k,2.)*R; float cx=floor((x-o)/(2.*R)+.5)*2.*R+o; float dx=x-cx; float dz=zz-k*1.6; float d=sqrt(dx*dx+dz*dz)/R; if(d<1.){ best=d; id=k*1.7+cx*.9; } } } gA=best; return floor(min(best,1.)*5.)*.13+sin(t*1.2+id)*.28;',
      p: `c=gA<.22?${X(0x7fe6dc)}:gA<.42?${X(0x0fa1c3)}:gA<.62?${X(0x4fd0d4)}:gA<.84?${X(0x1ba6c6)}:${X(0x8becdf)}; f=step(.86,gA); c*=.97+r*.06;` }] },
  { n: 'Corrientes', d: 'Tablones de agua que se deslizan en carriles, cada uno a su velocidad. Se nota hacia dónde va el mar.',
    L: [{ s: [1.7, .42], flow: 1, q: .12, c: 0x1fb0cb, bev: .05, h: 'return sin(z*.5+sin(x*.16+t*.3)*1.6-t*.6)*.45+sin(x*.35-t*.9)*.2;',
      p: `float g=V2(q*vec2(.07,.2)+vec2(-uT*.12,0.)),k=clamp(g*1.05+h*.35+(r-.5)*.34,0.,1.); c=ramp(floor(k*6.)/6.,${X(0x0a9abf)},${X(0x1dadca)},${X(0x4ed4d5)},${X(0xa8f3e3)}); f=step(.93,r*.5+g*.9)*step(.1,h); y+=(r-.5)*.12;` }] },
];

const T = { value: 0 }, RIP = { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 9, 0)) }, BOB = { value: new THREE.Vector3(0, 0, 0) };
const LIB = `float gA=0., gB=0.;
  float H(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y); }
  float V2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(H(i),H(i+vec2(1.,0.)),f.x),mix(H(i+vec2(0.,1.)),H(i+1.),f.x),f.y); }
  float lace(vec2 p,float t){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y); float h=H(i+g+40.),k=H(i+g+91.); float d=length(g+.5+.4*vec2(sin(t+h*6.28),cos(t*.8+k*6.28))-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }
  vec3 ramp(float k,vec3 a,vec3 b,vec3 c,vec3 d){ k=clamp(k,0.,1.)*3.; return k<1.?mix(a,b,k):k<2.?mix(b,c,k-1.):mix(c,d,k-2.); }`;
const vert = L => `attribute vec2 cell; uniform vec2 uS; uniform float uT; uniform vec4 uRip[4]; uniform vec3 uBob, uC; varying vec3 vC; varying vec2 vF, vZ; varying vec4 vE; varying float vTop, vDn, vFo, vSide;
  ${LIB}
  float hgt(float x,float z){ float t=uT; ${L.h} }
  float raw(vec2 q){ float h=${L.flat ? '0.' : 'hgt(q.x,q.y)'}; for(int i=0;i<4;i++){ vec4 r=uRip[i]; if(r.w>0.){ float k=length(q-r.xy)-r.z*5.; h+=r.w*cos(k*1.6)*exp(-abs(k)*.8-r.z*2.4); } } return h; }
  float qt(float h){ return ${L.q ? `floor(h/${L.q.toFixed(3)}+.5)*${L.q.toFixed(3)}` : 'h'}; }
  void main(){
    vec2 q=cell*uS, id=cell;
    ${L.flow ? 'float lane=H(vec2(cell.y,3.)), o=uT*(.5+lane*1.5)+lane*9.; q.x+=mod(o,uS.x); id.x-=floor(o/uS.x);' : ''}
    float r=H(id+5.), sz=1., cut=0., f=0.;
    float E=qt(raw(q+vec2(uS.x,0.))), O=qt(raw(q-vec2(uS.x,0.))), S=qt(raw(q+vec2(0.,uS.y))), N=qt(raw(q-vec2(0.,uS.y)));
    float h=raw(q), y=qt(h), y0=y, sha=0.; vE=vec4(E,O,S,N)-y;
    ${L.flat || L.a ? '' : 'vec2 sd=vec2(-.45,-.89); for(int i=1;i<5;i++){ float d=float(i)*.45; sha=max(sha,step(.06,qt(raw(q+sd*d))-y-d*.42)); }'}
    vec2 g=vec2(raw(q+vec2(.4,0.))-raw(q-vec2(.4,0.)),raw(q+vec2(0.,.4))-raw(q-vec2(0.,.4)))/.8;
    float li=dot(normalize(vec3(-g.x,1.,-g.y)*vec3(${(L.slope || 1).toFixed(1)},1.,${(L.slope || 1).toFixed(1)})),normalize(vec3(-.35,.8,-.5)));
    h=hgt(q.x,q.y); vec3 c=uC; { ${L.p} }
    float d=length(q-uBob.xy); if(uBob.z>.5 && ${L.surface ? 'true' : 'false'}){ f=max(f,step(d,.62)); }
    ${L.surface ? 'for(int i=0;i<4;i++){ vec4 p=uRip[i]; if(p.w>0.) f=max(f,step(abs(length(q-p.xy)-p.z*5.),.3)*step(p.z*.8,V2(q*1.4)+.25)*.95); }' : ''}
    c*=.72+li*.34; c*=1.-sha*.17; vC=mix(c,vec3(1.,.992,.955)*(.93+li*.08)*(1.-sha*.12),f); vFo=f;
    vTop=step(.5,normal.y); vF=position.xz+.5; vZ=uS*sz; vSide=abs(normal.x); vDn=-position.y*${(L.down || 3).toFixed(2)};
    if(cut>.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
    gl_Position=projectionMatrix*viewMatrix*vec4(q.x+position.x*uS.x*sz, y+(${(L.y || 0).toFixed(2)})-vDn, q.y+position.z*uS.y*sz, 1.);
  }`;
const frag = L => `varying vec3 vC; varying vec2 vF, vZ; varying vec4 vE; varying float vTop, vDn, vFo, vSide;
  void main(){ vec3 c=vC; vec2 a=vF*vZ, b=vZ-a;
    if(vTop>.5){ float w=${L.bev ? L.bev.toFixed(2) : 'min(.09,vZ.y*.2)'};
      ${L.bev ? 'float lt=max(step(a.x,w),step(a.y,w)), dk=max(step(b.x,w),step(b.y,w)); c*=1.-dk*.1; c+=(vec3(1.)-c)*lt*(1.-dk)*.26;'
      : 'vec4 lo=step(vE,vec4(-.05)),hi=step(vec4(.05),vE),e=step(vec4(b.x,a.x,b.y,a.y),vec4(w)); c+=(vec3(1.)-c)*min(1.,dot(lo,e))*.2; e=step(vec4(b.x,a.x,b.y,a.y),vec4(w*2.)); c*=1.-min(1.,dot(hi,e))*.1;'}
    } else c*=mix(vec3(.66,.8,.88),vec3(.76,.88,.94),vSide)*(1.-min(.3,vDn*.16));
    gl_FragColor=vec4(c, ${L.a ? `max(${L.a},vFo*.85)` : '0.'}); }`;

// un bloque sin tapa inferior; las celdas van del centro hacia fuera para poder dibujar solo el ancho que se ve
const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), P = [], N = [], at = box.attributes;
for (let i = 0; i < 36; i++) if (at.normal.getY(i) > -.5 && at.normal.getZ(i) > -.5) { P.push(at.position.getX(i), at.position.getY(i) > 0 ? 0 : -1, at.position.getZ(i)); N.push(at.normal.getX(i), at.normal.getY(i), at.normal.getZ(i)); }
const Z0 = -47, Z1 = 5, XM = 34;
const JS = { sin: Math.sin, abs: Math.abs, floor: Math.floor, sqrt: Math.sqrt, min: Math.min, mod: (a, b) => a - b * Math.floor(a / b), float: a => a, smoothstep: (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); } };
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 1, .3, 400); scene.add(cam);
for (const v of SEAS) {
  v.g = new THREE.Group(); scene.add(v.g); const top = v.L[v.L.length - 1]; top.surface = 1;
  v.fn = top.flat ? () => 0 : new Function(...Object.keys(JS), 'x', 'z', 't', 'let gA,gB;' + top.h.replace(/\b(float|int) /g, 'let ')).bind(null, ...Object.values(JS));
  v.L.forEach((L, i) => { const [sx, sz] = L.s, nx = Math.ceil(XM / sx) * 2, a = Math.floor(Z0 / sz), nz = Math.ceil(Z1 / sz) - a, c = new Float32Array(nx * nz * 2);
    for (let i = 0, k = 0; i < nx; i++) for (let j = 0; j < nz; j++) { c[k++] = i % 2 ? (i + 1) / 2 : -i / 2; c[k++] = a + j; }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('cell', new THREE.InstancedBufferAttribute(c, 2)); L.count = w => { g.instanceCount = nz * Math.min(nx, Math.ceil(w / sx) * 2 + 3); };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vert(L), fragmentShader: frag(L), uniforms: { uT: T, uRip: RIP, uBob: BOB, uS: { value: new THREE.Vector2(sx, sz) }, uC: { value: new THREE.Color(L.c) } },
      ...(L.a ? { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}) })); m.frustumCulled = false; m.renderOrder = L.a ? .5 : 0; v.g.add(m); });
}
// el mar que tiene ahora el juego, para comparar
U0.uRip.value = RIP.value;
const now = { n: 'El de ahora', d: 'El mar que tiene hoy el juego, para comparar.', g: new THREE.Group(), L: [], fn: (x, z) => waveH(x, z) }; scene.add(now.g); const old = createSea(now.g);

const sun = new THREE.DirectionalLight(0xfff0d0, 1.7), hemi = new THREE.HemisphereLight(0xfffaf0, 0xcfe6dc, 2.31); sun.position.set(-25, 60, 30); scene.add(sun, hemi);
const rod = new THREE.Group(); cam.add(rod); let tip = rod;
for (let i = 0; i < 6; i++) { const g = new THREE.Group(), w = .1 - i * .012, len = [w, w, .56, i % 2 ? 0xfff3d6 : 0xff6b57, 0, 0, -.28]; g.position.z = i ? -.55 : 0; g.rotation.x = -.05 * i / 3; g.add(solid(boxGeo(i ? [len] : [len, [.16, .16, .8, 0x7a4a2a, 0, 0, .1], [.2, .26, .2, 0x3a3a4c, 0, -.18, -.2], [.3, .06, .06, 0xffcf6e, .16, -.18, -.2]]))); tip.add(g); tip = g; }
{ const e = new THREE.Object3D(); e.position.z = -.55; tip.add(e); tip = e; }
const LN = 16, lp = new Float32Array(LN * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff })); line.frustumCulled = false; line.renderOrder = 4; const bob = solid(geo('corcho')); scene.add(line, bob);
const fish = [[1.1, 2.4, -5, 1.5, .5], [1.8, -2.6, -8.5, 2, -.38], [3.6, .8, -12.5, 2.6, .26]].map(([len, x, z, r, w]) => { const m = shadow(len); m.material.uniforms.uA.value = 1; scene.add(m); return { m, x, z, r, w }; });

const canvas = document.getElementById('c'), gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false;
const rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, d: { value: rt.depthTexture }, px: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: 'uniform sampler2D t,d; uniform vec2 px; varying vec2 u; float iz(vec2 o){ float z=texture2D(d,u+o*px).r*2.-1.; return (400.3-z*399.7)/240.; } void main(){ vec4 c=texture2D(t,u); float w=iz(vec2(0.)),l=iz(vec2(1.,0.))+iz(vec2(-1.,0.))+iz(vec2(0.,1.))+iz(vec2(0.,-1.))-4.*w; c.rgb=mix(c.rgb,vec3(.06,.06,.11),smoothstep(.08,.18,-l/w)*step(.5,c.a)*.9); gl_FragColor=vec4(c.rgb,1.); }' });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), ps = new THREE.Scene(), pc = new THREE.Camera(); quad.frustumCulled = false; ps.add(quad);

// pantalla: los diez a la vez o uno en grande
const $ = i => document.getElementById(i), ALL = [...SEAS, now]; let sel = -1, tiles = [];
const nums = [...SEAS.map((_, i) => [i, i + 1]), [10, 'Ahora'], [-1, 'Ver todos']].map(([i, t]) => { const b = document.createElement('button'); b.textContent = t; if (i > 9 || i < 0) b.className = 'w'; b.onclick = () => show(i); $('nums').append(b); return [i, b]; });
const tags = SEAS.map((v, i) => { const b = document.createElement('button'), s = document.createElement('span'); s.textContent = `${i + 1}. ${v.n}`; b.append(s); b.onclick = () => show(i); $('tags').append(b); return b; });
function layout() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio); gl.setPixelRatio(dpr); gl.setSize(w, h, false); let cw = w, ch = h, n = 1;
  if (sel < 0) { let best = 1e9; for (let c = 1; c <= 10; c++) { const r = Math.ceil(10 / c), e = Math.abs(Math.log((w / c) / (h / r) / .75)) + (c * r - 10) * .12; if (e < best) { best = e; n = c; } } cw = w / n; ch = h / Math.ceil(10 / n); }
  tiles = sel < 0 ? SEAS.map((v, i) => [v, i % n * cw, (i / n | 0) * ch]) : [[ALL[sel], 0, 0]];
  const RH = Math.round(Math.min(ch * dpr, sel < 0 ? 420 : ch > cw ? 560 : 420)), RW = Math.round(RH * cw / ch); rt.setSize(RW, RH); post.uniforms.px.value.set(1 / RW, 1 / RH); cam.aspect = cw / ch; cam.fov = cam.aspect < 1 ? 66 : 54; cam.updateProjectionMatrix(); rod.position.set(Math.min(1.3, cam.aspect * 1.05), -1.25, -2.3);
  for (const v of SEAS) for (const L of v.L) L.count(Math.min(XM, Math.tan(cam.fov * Math.PI / 360) * cam.aspect * 41 + 2));
  tiles.w = cw; tiles.h = ch; $('tags').hidden = sel >= 0; $('bar').hidden = sel < 0; if (sel < 0) tags.forEach((b, i) => Object.assign(b.style, { left: tiles[i][1] + 'px', top: tiles[i][2] + 'px', width: cw + 'px', height: ch + 'px' }));
}
function show(i) { sel = i; if (i >= 0) { $('nm').textContent = (i < 10 ? i + 1 + '. ' : '') + ALL[i].n; $('ds').textContent = ALL[i].d; } nums.forEach(([k, b]) => b.setAttribute('aria-pressed', k === i)); history.replaceState(null, '', i < 0 ? '#' : '#' + (i + 1)); layout(); }
addEventListener('resize', layout);
addEventListener('keydown', e => { if (e.key === 'Escape') show(-1); else if (e.key === 'ArrowRight') show((sel + 1) % 11); else if (e.key === 'ArrowLeft') show((sel + 10) % 11); else if (/^\d$/.test(e.key)) show((+e.key + 9) % 10); });

const V = new THREE.Vector3(), ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spot = { x: -1.2, z: -6.5 }; let rn = 0, fly = 1, from = new THREE.Vector3();
canvas.addEventListener('pointerdown', e => { if (sel < 0) return; ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); if (ray.ray.intersectPlane(ground, V)) { spot.x = V.x; spot.z = Math.max(-20, Math.min(-1, V.z)); tip.getWorldPosition(from); fly = 0; } });
function draw(dt) {
  T.value += dt; const t = T.value; W0.t += dt; W0.amp = .42; for (const r of RIP.value) { r.z += dt; if (r.z > 2) r.w = 0; }
  cam.position.set(0, 13 + Math.sin(t * .5) * .12, 3); cam.lookAt(0, 0, -7); rod.rotation.set(.62, .16, 0); cam.updateMatrixWorld(true);
  const was = fly; fly = Math.min(1, fly + dt / .5); if (was < 1 && fly === 1) RIP.value[rn++ % 4].set(spot.x, spot.z, 0, .4); BOB.value.set(spot.x, spot.z, fly === 1 ? 1 : 0); U0.uHull.value[0].set(spot.x, spot.z, fly === 1 ? .15 : -1);
  for (const f of fish) { const a = t * f.w; f.m.position.set(f.x + Math.cos(a) * f.r, -.4, f.z + Math.sin(a) * f.r * .7); f.m.rotation.y = Math.atan2(-Math.sin(a) * f.w, Math.cos(a) * f.w * .7); f.m.material.uniforms.uT.value = t * 6; }
  const vw = tiles.w, vh = tiles.h;
  for (const [v, x, y] of tiles) {
    for (const o of ALL) o.g.visible = o === v; if (v === now) old.update(cam);
    const wy = v.fn(spot.x, spot.z, t) + .1; bob.position.set(from.x + (spot.x - from.x) * fly, fly === 1 ? wy : from.y * (1 - fly) + Math.sin(fly * Math.PI) * 3, from.z + (spot.z - from.z) * fly);
    tip.getWorldPosition(V); for (let i = 0; i < LN; i++) { const k = i / (LN - 1); lp[i * 3] = V.x + (bob.position.x - V.x) * k; lp[i * 3 + 1] = V.y + (bob.position.y + .8 - V.y) * k - Math.sin(k * Math.PI) * 1.3; lp[i * 3 + 2] = V.z + (bob.position.z - V.z) * k; } lg.attributes.position.needsUpdate = true;
    gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); gl.setViewport(x, innerHeight - y - vh, vw, vh); gl.render(ps, pc);
  }
}
const h0 = parseInt(location.hash.slice(1)); show(h0 >= 1 && h0 <= 11 ? h0 - 1 : -1);
let last = performance.now(); requestAnimationFrame(function loop(n) { draw(Math.min(.05, (n - last) / 1000)); last = n; requestAnimationFrame(loop); });
self.mares = { show, draw, gl, T };
