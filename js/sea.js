// EL MAR: mar abierto en dos capas de bloques. Abajo, el agua honda; encima, una superficie translúcida con el oleaje.
// Las siluetas se dibujan entre las dos, así que se ven de verdad bajo el agua. Los bloques están fijos en el mundo porque la cámara no viaja.
// waveH (JS) y wave (GLSL) son la misma fórmula: si cambias una, cambia la otra o el corcho flotará donde no hay agua.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;   // antes de crear los colores, o salen mucho más oscuros
const { sin } = Math, C = c => ({ value: new THREE.Color(c) });
export const W = { t: 0, amp: .45 };   // tiempo y oleaje
export const waveH = (x, z, t = W.t) => (sin(z * .42 - t * .95 + x * .12 + sin(x * .06 + t * .13) * 1.1) * .62 + sin(x * .3 + z * .22 + t * .7) * .3 + sin(x * -.55 + z * .6 - t * 1.25) * .16) * W.amp;

export const U = {
  uTime: { value: 0 }, uAmp: { value: 1 }, uStorm: { value: 0 }, uFrost: { value: 0 },   // uFrost: 0 agua, 1 todo helado
  uHole: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 0)) },        // agujeros abiertos a golpes en el hielo: x, z, radio
  uAbyss: C(0x1573ae), uDeep: C(0x2089c2), uMid: C(0x40acdc), uLight: C(0x9adff0), uFoam: C(0xfffaf0),
  uHull: { value: [new THREE.Vector3(0, 0, -1)] },                                      // el corcho: x, z, radio
  uRip: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 9, 0)) },      // ondas de las caídas: x, z, edad, fuerza
};

const LIB = `attribute vec2 cell; uniform float uS, uTime, uAmp, uStorm, uFrost; uniform vec3 uHole[8]; uniform vec4 uRip[4]; uniform vec3 uHull[1], uAbyss, uDeep, uMid, uLight, uFoam;
  varying vec3 vC; varying vec2 vF; varying vec4 vE; varying float vTop, vA, vDn;
  float H(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
  float V2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(H(i), H(i + vec2(1., 0.)), f.x), mix(H(i + vec2(0., 1.)), H(i + 1.), f.x), f.y); }
  float lace(vec2 p, float t){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); float d = length(g + .5 + .4 * vec2(sin(t + H(i + g + 40.) * 6.28), cos(t * .8 + H(i + g + 91.) * 6.28)) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }`;
const END = down => `vTop = step(.5, normal.y); vF = position.xz + .5; vDn = -position.y; gl_Position = projectionMatrix * viewMatrix * vec4(q.x + position.x * uS, y + position.y * ${down}, q.y + position.z * uS, 1.); }`;
// agua honda: manchas grandes a varios niveles, con la luz del sol colándose
const DEEP = LIB + `
  float bed(vec2 q){ return floor((V2(q * .1 + vec2(uTime * .035, -uTime * .02)) * .75 + V2(q * .27 - uTime * .03) * .25) * 7.) ; }
  void main(){ vec2 q = (cell + .5) * uS; float b = bed(q), y = b * .3 - 4.2, k = clamp((b - 1.) / 4., 0., 1.); vA = 0.;
    vE = vec4(bed(q + vec2(uS, 0.)), bed(q - vec2(uS, 0.)), bed(q + vec2(0., uS)), bed(q - vec2(0., uS))) - b;
    vec3 c = k < .5 ? mix(uAbyss, uDeep, k * 2.) : mix(uDeep, uMid, k * 2. - 1.); c *= .985 + H(cell) * .03;
    c = mix(c, uLight, step(lace(q * .24, uTime * .5), .06) * (.2 + k * .2) * (1. - uStorm)); vC = c; ${END('1.5')}`;
// superficie: más clara y opaca en la cresta y a lo lejos; en el valle deja ver el fondo
const TOP = LIB + `
  // hielo: avanza desde el centro con el borde roto; cada placa queda a su altura y entre placas hay grietas
  float ice(vec2 q){ if (uFrost <= 0.) return 0.; float n = V2(q * .5) * .55 + H(floor(q)) * .12, k = step(length(q - vec2(0., -7.)) * .05 + n, uFrost * 2.7); for (int i = 0; i < 8; i++) if (uHole[i].z > 0.) k *= step(uHole[i].z * (.65 + V2(q * 1.1 + 7.) * .7), length(q - uHole[i].xy)); return k; }
  float wave(vec2 q){ float x = q.x, z = q.y, t = uTime, h = (sin(z*.42 - t*.95 + x*.12 + sin(x*.06 + t*.13)*1.1)*.62 + sin(x*.3 + z*.22 + t*.7)*.3 + sin(x*-.55 + z*.6 - t*1.25)*.16) * uAmp;
    for (int i = 0; i < 4; i++) { vec4 r = uRip[i]; if (r.w > 0.) { float k = length(q - r.xy) - r.z * 6.; h += r.w * cos(k * 1.5) * exp(-abs(k) * .7 - r.z * 2.2); } } if (ice(q) > .5) h = h * .12 + .2 + floor(V2(q * .3 + 20.) * 4.) * .14 - step(lace(q * .2, 1.), .05) * .28; return h; }
  float st(vec2 q){ return floor(wave(q) / .14 + .5) * .14; }
  void main(){ vec2 q = (cell + .5) * uS; float h = wave(q), y = st(q), r = H(cell + 5.);
    vE = vec4(st(q + vec2(uS, 0.)), st(q - vec2(uS, 0.)), st(q + vec2(0., uS)), st(q - vec2(0., uS))) - y;
    float k = clamp(h / uAmp * .5 + .5, 0., 1.), sl = clamp((wave(q - vec2(.2, .5)) - wave(q + vec2(.2, .5))) / uAmp * .8, -1., 1.);   // sl: cara que mira al sol o a la sombra
    float far = smoothstep(6., 36., -q.y), chop = V2(q * vec2(.5, 1.5) + vec2(uTime * .25, -uTime * .6));
    k = floor(clamp(k + (chop - .5) * .3 - sl * .22, 0., 1.) * 6. + .5) / 6.;
    vec3 c = mix(uDeep, mix(uMid, uLight, k), .35 + k * .65); vA = .06 + k * .36 + far * .26 + uStorm * .25;
    float g = V2(q * .09 + vec2(uTime * .05, -uTime * .07)), f = step(1.3 - uStorm * .3, h / uAmp * .62 + g * .45 + chop * .42);   // borreguitos: pocos, y muchos con temporal
    float d = length(q - uHull[0].xy); if (uHull[0].z > 0.) f = max(f, step(d, .6));
    for (int i = 0; i < 4; i++) { vec4 p = uRip[i]; if (p.w > 0.) f = max(f, step(abs(length(q - p.xy) - p.z * 6.), .4) * step(p.z * .9, V2(q * 1.3) + .15) * min(1., p.w * 2.)); }
    vC = mix(c, uFoam, f); vA = max(min(vA, .9), f * .9);
    if (ice(q) > .5) { float e = lace(q * .2, 1.), e2 = lace(q * .55 + 3., 2.), sn = V2(q * .45 + 11.); vec3 i = mix(vec3(.56, .82, .92), vec3(.74, .92, .97), floor(V2(q * .3 + 20.) * 4.) / 3.); i = mix(i, vec3(.95, .99, 1.), step(.56, sn)); i = mix(i, vec3(.42, .72, .87), step(e2, .035) * .45); i = mix(i, vec3(.2, .5, .7), step(e, .05) * .85);
      float rim = 1. - min(min(ice(q + vec2(uS, 0.)), ice(q - vec2(uS, 0.))), min(ice(q + vec2(0., uS)), ice(q - vec2(0., uS)))); i = mix(i, vec3(1.), rim * .8); i += step(.985, H(cell + 31.)) * step(.6, sin(uTime * 3. + r * 60.)) * .4; vC = i; vA = .84 + step(.56, sn) * .1; } ${END('.6')}`;
const FRAG = `uniform float uS; uniform vec3 uLight, uFoam; varying vec3 vC; varying vec2 vF; varying vec4 vE; varying float vTop, vA, vDn;
  void main(){ vec3 c = vC; float a = vA;
    if (vTop > .5) { vec4 e = vec4(1. - vF.x, vF.x, 1. - vF.y, vF.y), lo = step(vE, vec4(-.05)), hi = step(vec4(.05), vE); float l = min(1., dot(lo, step(e, vec4(.13)))), s = min(1., dot(hi, step(e, vec4(.3)))) * (1. - l);
      if (a > 0.) { c = mix(c, mix(uLight, uFoam, .5), l * .62); a = min(1., a + l * .12); } else c = mix(c, uLight, l * .22); c *= 1. - s * .1; }
    else { float v = vDn * 4.4, o = abs(fract(vF.x * 1.5) * 2. - 1.), w = 1. - smoothstep(.12, .24, abs(v - .25 - .5 * o)); c *= .8 - vDn * .15; if (v < 1.1) { c = mix(c, uLight, w * .34); c = mix(c, uLight, step(v, .12) * .5); } }   // costado ondulado, del color del agua
    if (vTop > .5) { float ed = min(min(vF.x, 1. - vF.x), min(vF.y, 1. - vF.y)); c = mix(c * .95, c, smoothstep(.02, .06, ed)); }   // junta entre bloques, muy suave
    gl_FragColor = vec4(c, a); }`;   // en la capa honda alfa 0: el contorno de tinta no toca el agua

const Z0 = -54, Z1 = 7, XM = 60;
export function createSea(scene) {
  const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed().attributes, P = [], N = [];   // solo las caras que ve la cámara: tapa, frente y lados
  for (let i = 0; i < 36; i++) if (box.normal.getY(i) > -.5 && box.normal.getZ(i) > -.5) { P.push(box.position.getX(i), box.position.getY(i) > 0 ? 0 : -1, box.position.getZ(i)); N.push(box.normal.getX(i), box.normal.getY(i), box.normal.getZ(i)); }
  const layer = (s, vertexShader, more) => {   // columnas del centro hacia fuera: con instanceCount se pinta solo el ancho que cabe
    const nx = XM / s * 2, a = Math.floor(Z0 / s), nz = Math.ceil(Z1 / s) - a, c = new Float32Array(nx * nz * 2), g = new THREE.InstancedBufferGeometry();
    for (let i = 0, k = 0; i < nx; i++) for (let j = 0; j < nz; j++) { c[k++] = i % 2 ? -(i + 1) / 2 : i / 2; c[k++] = a + j; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('cell', new THREE.InstancedBufferAttribute(c, 2));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader: FRAG, uniforms: { ...U, uS: { value: s } }, ...more })); m.frustumCulled = false; scene.add(m);
    return w => { g.instanceCount = nz * Math.min(nx, Math.ceil(w / s) * 2); };
  };
  const ls = [layer(.6, DEEP), layer(.5, TOP, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })];
  return { update(cam) { U.uTime.value = W.t; U.uAmp.value = W.amp; const w = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * 40 + 6; for (const f of ls) f(w); } };
}
