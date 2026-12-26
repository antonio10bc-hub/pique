// Figuras voxel: todo son listas de cajas [ancho, alto, fondo, color, x, y, z, giroY] fundidas en una sola geometría.
import * as THREE from 'three';
const BX = new THREE.BoxGeometry(1, 1, 1), BP = BX.attributes.position, BN = BX.attributes.normal, BI = BX.index.array;
export function boxGeo(L) {
  const p = [], n = [], c = [], ix = [], LA = [], SA = [], NA = [];
  L.forEach(([w, h, d, col, x, y, z, ry = 0], k) => { const cs = Math.cos(ry), sn = Math.sin(ry);
    for (let v = 0; v < 24; v++) { const a = BP.getX(v) * w, b = BP.getZ(v) * d, nx = BN.getX(v), nz = BN.getZ(v);
      p.push(x + a * cs + b * sn, y + BP.getY(v) * h, z - a * sn + b * cs); n.push(nx * cs + nz * sn, BN.getY(v), nz * cs - nx * sn); c.push((col >> 16 & 255) / 255, (col >> 8 & 255) / 255, (col & 255) / 255); LA.push((BP.getX(v) + .5) * w, (BP.getY(v) + .5) * h, (BP.getZ(v) + .5) * d); SA.push(w, h, d); NA.push(nx, BN.getY(v), nz); }
    for (const i of BI) ix.push(k * 24 + i); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(LA, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(SA, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(NA, 3)); g.setIndex(ix); return g;
}
// cartón: cada caja es cartulina, con fibra de papel y el canto claro donde se dobla. En los cubos pequeños el canto casi no se marca, para que no parezca una rejilla
export const toon = new THREE.MeshLambertMaterial({ vertexColors: true });
toon.onBeforeCompile = sh => {
  sh.vertexShader = 'attribute vec3 aL, aS, aN; varying vec3 vL, vS, vN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = aL; vS = aS; vN = aN;');
  sh.fragmentShader = 'varying vec3 vL, vS, vN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 q = vL, S = vS, n = abs(vN), m = min(q, S - q) + 99. * n, R = S + 99. * n; float e = min(m.x, min(m.y, m.z)), lado = min(R.x, min(R.y, R.z)), an = min(.035, lado * .2);
      float g = fract(sin(dot(floor(q * vec3(40., 14., 40.)), vec3(12.9, 78.2, 37.7))) * 437.5); vec3 c = diffuseColor.rgb * (.95 + .07 * g);
      c = mix(c, vec3(1., .95, .82), (1. - smoothstep(an * .6, an, e)) * mix(.1, .55, smoothstep(.1, .3, lado))); diffuseColor.rgb = c; }`);
};
toon.customProgramCacheKey = () => 'carton-papel';
export const solid = (geo, mat = toon) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; return m; };

// SILUETA: la misma para todo, solo cambia el largo. Una sola capa de cuadros, para que la sombra salga lisa; se dibuja sobre el agua y bajo la caña
const SV = 'uniform float uT, uL; void main(){ vec3 p = position; float k = .5 - p.z / uL; p.x += sin(uT - k * 3.2) * k * k * uL * .13; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }';
export const SIL = { value: new THREE.Color(0x031c38) };   // color de las siluetas, el mismo para todas: cambia con el mar
export function shadow(len) {
  const s = .15, P = []; for (let z = -len / 2 + s / 2; z < len / 2; z += s) { const k = z / len + .5, w = len * (k < .2 ? .15 - k * .55 : .19 * Math.sqrt(Math.max(0, 1 - ((k - .62) / .42) ** 2)) + (k > .52 && k < .64 ? .07 : 0)), n = Math.max(1, Math.round(w / s)); for (let i = -n; i < n; i++) { const a = i * s, b = a + s, c = z - s / 2, d = z + s / 2; P.push(a, 0, c, a, 0, d, b, 0, d, a, 0, c, b, 0, d, b, 0, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uL: { value: len }, uA: { value: 0 }, uC: SIL }, vertexShader: SV, fragmentShader: 'uniform float uA; uniform vec3 uC; void main(){ gl_FragColor = vec4(uC, uA * .8); }', depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  m.renderOrder = 1; m.frustumCulled = false; return m;
}

// cuerpo redondo en vóxeles: prof = [z, radio, y]; solo la cáscara. col(f, z, r): f de -1 (tripa) a 1 (lomo)
function hull(prof, s, col, sx = 1) {
  const at = z => { for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], b = prof[i]; if (z <= b[0]) { const k = Math.max(0, (z - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } } return [0, 0]; };
  const z0 = prof[0][0], z1 = prof[prof.length - 1][0], inn = (x, y, z) => { if (z < z0 || z > z1) return false; const [r, c] = at(z); return (x / sx) ** 2 + (y - c) ** 2 <= r * r; }, out = [];
  for (let z = z0 + s / 2; z < z1; z += s) { const [r, c] = at(z), m = Math.ceil(r / s) + 1; for (let i = -m; i < m; i++) for (let j = -m; j < m; j++) { const x = (i + .5) * s, y = c + (j + .5) * s; if (!inn(x, y, z)) continue;
    if ([[s, 0, 0], [-s, 0, 0], [0, s, 0], [0, -s, 0], [0, 0, s], [0, 0, -s]].every(o => inn(x + o[0], y + o[1], z + o[2]))) continue; out.push([s, s, s, col((y - c) / r, z, i + j), x, y, z]); } }
  return out;
}

// PECES: el morro mira a +z. o: { len, r, s: tamaño del vóxel, col(f, z de 0 cola a 1 morro, par), fin, tail, fork, back: alto del lomo }
function fishy({ len, r, s, col, fin, tail = fin, fork = 1, back = 1, eye = 1, prof }) {
  const L = hull((prof || [[0, .2], [.12, .3], [.35, .82], [.58, 1], [.8, .8], [.92, .5], [1, .14]]).map(([z, k]) => [(z - .5) * len, r * k, 0]), s, (f, z, p) => col(f, z / len + .5, p), .56);
  const H = r * .92 * fork, n = Math.round(H / s), z0 = -len * .5;   // cola ahorquillada, por filas
  for (let i = -n; i <= n; i++) { const a = Math.abs(i) / n, zf = z0 + len * (.1 - .13 * a), zb = z0 - len * (.09 + .13 * a * a * fork); L.push([s * .7, s, zf - zb, a > .72 || i === 0 ? tail : fin, 0, i * s, (zf + zb) / 2]); }
  const m = Math.round(len * .42 / s); for (let i = 0; i < m; i++) { const k = i / (m - 1), h = r * .55 * back * Math.sin(Math.PI * Math.min(1, .18 + (1 - k) * .95)) * (.5 + k * .7); L.push([s * .6, h, s, i % 2 ? fin : tail, 0, r * (.62 + .36 * Math.sin(k * 2.2)) + h * .3, (-.27 + k * .37) * len]); }   // aleta del lomo
  for (let i = 0; i < 3; i++) L.push([s * .6, r * (.42 - i * .1), s, fin, 0, -r * .8, (-.16 - i * .04) * len]);
  for (const k of [-1, 1]) { const x = r * .5, e = r * .36 * eye, z = len * .31; L.push([s, e * 1.25, e * 1.25, 0xffffff, k * x * .86, r * .2, z], [s, e * .8, e * .8, 0x161b2c, k * (x * .86 + s * .18), r * .2, z + e * .12], [s, e * .3, e * .3, 0xffffff, k * (x * .86 + s * .34), r * .2 + e * .24, z + e * .3]);
    for (let i = 0; i < 3; i++) L.push([s * .7, s * 1.1, r * (.5 - i * .1), i % 2 ? tail : fin, k * (r * .56 + i * s * .55), -r * .22 - i * s * .8, len * (.08 - i * .025)]); }
  return L;
}
// junta geometrías ya hechas, cada una en su sitio
function merge(...L) { const P = [], N = [], C = [], I = []; for (const [g, x, y, z] of L) { const b = P.length / 3, p = g.attributes.position; for (let i = 0; i < p.count; i++) P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); for (const i of g.index.array) I.push(b + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); for (const k of ['aL', 'aS', 'aN']) g.setAttribute(k, new THREE.Float32BufferAttribute(L.flatMap(([q]) => [...q.attributes[k].array]), 3)); g.setIndex(I); return g; }
const spots = (z, a, b, n) => z > a && z < b && Math.floor(z * n) % 2 === 0;
const claw = [[.3, .26, .5, 0xe8432f, .12, 0, .2], [.46, .34, .46, 0xff5a42, .18, 0, .6], [.4, .1, .4, 0xff8f73, .18, .19, .6], [.18, .26, .5, 0xff5a42, .34, 0, 1], [.14, .2, .2, 0xffe3d4, .3, 0, 1.28]], finger = [[.16, .24, .46, 0xe8432f, .02, 0, 1], [.13, .2, .18, 0xffe3d4, .06, 0, 1.26]];
const shell = () => { const L = hull([[-.55, .3, 0], [-.35, .62, 0], [0, .8, 0], [.35, .68, 0], [.55, .4, 0]], .13, (f, z, p) => f < -.15 ? 0xffc9b0 : f > .55 && p % 5 === 0 ? 0xffb199 : f > .3 ? 0xff6a50 : 0xf04a36, 1.22).map(b => { b[1] *= .72; b[5] *= .7; return b; });
  for (const s of [-1, 1]) { L.push([.13, .42, .13, 0xf04a36, s * .3, .66, .4], [.32, .32, .3, 0xffffff, s * .3, .94, .42], [.18, .2, .1, 0x161b2c, s * .27, .94, .57], [.07, .07, .04, 0xffffff, s * .24, 1, .63]);
    for (let i = 0; i < 3; i++) L.push([.42, .15, .15, 0xe8432f, s * 1.02, -.08, .12 - i * .3, -s * i * .22], [.14, .42, .14, 0xc93424, s * 1.24, -.28, .1 - i * .36], [.1, .16, .1, 0x8f2218, s * 1.26, -.53, .1 - i * .36]); }
  L.push([.26, .06, .05, 0x7a1f18, 0, .02, .66]); return L; };
export const BOATS = [[0xff5f4d, 0xffd45e], [0x3f8fe0, 0xff6b57], [0xffc53d, 0x3f8fe0], [0x45bd8d, 0xffffff]];
const mezcla = (c, k) => [16, 8, 0].reduce((s, v) => s | Math.min(255, (c >> v & 255) * k) << v, 0);
const boat = ([a, b]) => { const L = [];   // casco en tres alturas que se afila hacia proa
  for (let i = 0; i < 9; i++) { const z = -1.05 + i * .26, w = i < 5 ? 1.05 : [.95, .74, .46, .18][i - 5]; L.push([w * .72, .2, .26, 0x7c3b2c, 0, -.28, z], [w * .9, .22, .26, a, 0, -.08, z], [w, .16, .26, 0xffffff, 0, .1, z]); if (i < 8) L.push([Math.max(.1, w - .22), .04, .26, 0xd9a066, 0, .19, z]); }
  L.push([.7, .5, .5, 0xfff6e4, 0, .44, -.68], [.84, .1, .64, b, 0, .73, -.68], [.6, .06, .46, mezcla(b, .84), 0, .8, -.68], [.46, .2, .03, 0x5fc4e8, 0, .52, -.42], [.03, .2, .05, 0xfff6e4, 0, .52, -.41], [.72, .2, .28, 0x5fc4e8, 0, .52, -.68], [.22, .3, .22, a, 0, .96, -.78], [.24, .08, .24, 0xfff6e4, 0, 1.03, -.78], [.26, .08, .26, 0x2c3350, 0, 1.15, -.78]);
  for (const k of [-1, 1]) { L.push([.06, .06, 1.2, b, k * .5, .24, .02], [.07, .24, .24, 0xffffff, k * .54, .02, -.1], [.09, .1, .1, a, k * .54, .02, -.1]); for (let i = 0; i < 4; i++) L.push([.05, .1, .1, 0x8a5a36, k * .52, -.06, -.8 + i * .42]); }
  L.push([.26, .16, .2, 0x8a5a36, -.26, .28, .52], [.22, .06, .16, 0x9fdcf0, -.26, .38, .52], [.06, .1, .06, a, 0, .24, .98]); return L; };
// PESCADOR del barco: cabezón, con cara, gorro del color del barco, chubasquero y su caña. Mira a +z
const PIELES = [0xffd9b8, 0xc98a5a, 0xf0b98d, 0x8a5a3c], PELOS = [0x7a4526, 0x3a2418, 0xe8b84a, 0x3d3552];
const marinero = (i, a, b, y, z) => { const p = PIELES[i % 4], h = PELOS[i % 4], o = 0x2a1c12, L = [
  [.36, .26, .24, 0xffd23f, 0, .13, 0], [.37, .05, .25, 0xfff6e0, 0, .2, 0], [.05, .2, .02, 0xe0a92c, 0, .13, .125], [.2, .06, .22, a, 0, .28, .01],   // chubasquero, franja, cierre y pañuelo
  [.44, .38, .38, p, 0, .49, 0], [.47, .2, .3, h, 0, .53, -.06], [.44, .3, .06, h, 0, .48, -.2],
  [.5, .08, .46, b, 0, .69, .01], [.4, .12, .36, b, 0, .78, 0], [.42, .05, .38, 0xfff6e0, 0, .74, 0], [.1, .08, .1, a, 0, .87, 0], [.3, .04, .12, a, 0, .67, .26],   // gorro con vuelta, borla y visera
  [.07, .11, .03, o, -.1, .5, .195], [.07, .11, .03, o, .1, .5, .195], [.03, .04, .02, 0xffffff, -.088, .53, .215], [.03, .04, .02, 0xffffff, .112, .53, .215], [.06, .05, .05, p, 0, .44, .21], [.12, .03, .03, 0xa8452f, 0, .37, .195], [.07, .04, .02, 0xff9c86, -.16, .42, .193], [.07, .04, .02, 0xff9c86, .16, .42, .193]];
  if (i % 2) L.push([.26, .1, .06, h, 0, .34, .185], [.1, .03, .03, 0xa8452f, 0, .37, .21]);   // barba
  for (const k of [-1, 1]) L.push([.05, .09, .08, p, k * .24, .47, .02], [.1, .1, .22, 0xffd23f, k * .22, .2, .1], [.09, .09, .08, p, k * .2, .2, .24]);
  for (let j = 0; j < 6; j++) L.push([.035, .1, .13, j % 2 ? 0xfff6e0 : 0xe8503f, .24 + j * .035, .2 + j * .06, .3 + j * .1]);
  const k = 1.22; return L.map(([w, H, d, c, x, yy, zz]) => [w * k, H * k, d * k, c, x * k, y + yy * k, z + zz * k]); };
const cloud = () => { const L = [], P = [[-.7, .1, .42], [-.2, .35, .58], [.38, .28, .5], [.82, .02, .36], [.1, 0, .5]], s = .16;
  for (let x = -1.2; x <= 1.3; x += s) for (let y = -.4; y <= 1; y += s) for (let z = -.5; z <= .5; z += s) { const f = q => P.some(([a, b, r]) => (q[0] - a) ** 2 + (q[1] - b) ** 2 + (q[2] * 1.15) ** 2 < r * r && q[1] > -.26); if (!f([x, y, z]) || [[s, 0, 0], [-s, 0, 0], [0, s, 0], [0, -s, 0], [0, 0, s], [0, 0, -s]].every(o => f([x + o[0], y + o[1], z + o[2]]))) continue; L.push([s, s, s, y > .5 ? 0xb9b4ee : y > .18 ? 0x8f86d8 : y > -.08 ? 0x6c62bd : 0x4d4593, x, y, z]); }
  for (const [x, y, w] of [[.12, -.38, .3], [.02, -.54, .3], [-.08, -.7, .42], [.1, -.7, .3], [.04, -.86, .24], [-.04, -1.02, .2], [-.1, -1.16, .12]]) L.push([w, .17, .2, 0xffdf4a, x, y, .1]);
  for (const [x, y] of [[-.62, -.5], [-.42, -.86], [.52, -.52], [.74, -.84]]) L.push([.1, .24, .1, 0x7fd0f2, x, y, 0], [.06, .1, .06, 0xc9efff, x, y + .15, 0]); return L; };
const wing = [[.62, .12, .66, 0xd5dee8, .3, 0, 0], [.6, .1, .56, 0xc3cfdc, .88, .03, -.06], [.5, .09, .44, 0xaebccb, 1.4, .06, -.14], [.4, .08, .32, 0x39435a, 1.82, .08, -.22], [.12, .07, .14, 0xffffff, 1.88, .09, -.3], [1.6, .06, .14, 0xffffff, .8, 0, -.36]];
const bird = () => { const L = hull([[-.7, .1, .05], [-.4, .24, .02], [0, .33, 0], [.35, .28, .06], [.55, .24, .2], [.8, .23, .24], [.95, .12, .22]], .1, f => f > .8 ? 0xe6edf4 : 0xffffff, .95);
  L.push([.34, .07, .4, 0xffffff, 0, .06, -.82], [.44, .06, .12, 0x39435a, 0, .06, -1.02], [.15, .13, .34, 0xffa726, 0, .2, 1.08], [.11, .16, .1, 0xff7a1f, 0, .15, 1.24]); for (const s of [-1, 1]) L.push([.05, .11, .11, 0x161b2c, s * .21, .3, .8], [.09, .06, .3, 0xffa726, s * .13, -.3, -.3]); return L; };
const GEO = {
  // los peces se distinguen por forma, tamaño y color: aguja plateada, payaso a bandas, disco rosa, salmón, loro de colores, torpedo azul, luna redonda, espada y oro con corona
  sardina: () => boxGeo(fishy({ len: 1.9, r: .25, s: .075, fin: 0xa9c4d4, tail: 0x7fa3b8, back: .7, fork: 1.15, eye: 1.5, prof: [[0, .3], [.1, .4], [.35, .85], [.6, 1], [.82, .85], [.94, .5], [1, .2]], col: (f, z, p) => f > .45 ? 0x2fa39b : f > .1 ? (spots(z, .25, .78, 15) ? 0x1f6f73 : 0x8fe0d2) : p % 3 ? 0xe9f2f6 : 0xffffff })),
  dorada: () => boxGeo(fishy({ len: 1.75, r: .8, s: .125, fin: 0xd63f7c, tail: 0xff8fb6, back: 1.15, fork: .75, eye: .85, prof: [[0, .16], [.1, .24], [.26, .72], [.46, 1], [.64, .98], [.8, .72], [.92, .4], [1, .14]], col: (f, z, p) => z > .93 ? 0xffd9e4 : [.3, .46, .62].some(a => Math.abs(z - a) < .045) && f > -.55 ? 0xffffff : f < -.6 ? 0xffe3ec : f > .6 ? 0xd63f7c : p % 4 ? 0xff6fa0 : 0xff86b0 })),
  atun: () => boxGeo([...fishy({ len: 3.1, r: .68, s: .14, fin: 0x16235a, tail: 0x24357a, fork: 1.75, back: .9, eye: .7, prof: [[0, .24], [.1, .27], [.28, .62], [.52, 1], [.76, .88], [.92, .52], [1, .16]], col: (f, z, p) => f > .3 ? 0x16235a : f > .1 ? 0x2c479c : f > -.06 ? 0x5f8fe0 : p % 6 ? 0xdfe8f3 : 0xf6fafd }), ...[...Array(6)].flatMap((_, i) => [1, -1].map(k => [.1, .18, .11, 0xffd23f, 0, k * (.2 + i * .085), -1.32 + i * .17])),
    ...[-1, 1].flatMap(k => [0, 1, 2, 3].map(i => [.1, .12, .26, 0x16235a, k * (.42 + i * .05), -.12 - i * .1, .3 - i * .22]))]),
  dorado: () => boxGeo([...fishy({ len: 1.35, r: .62, s: .105, fin: 0xfff3a0, tail: 0xffd400, fork: .6, back: 1.5, eye: 1.05, col: (f, z, p) => z > .93 ? 0xfff6c2 : f > .62 ? 0xffb800 : f < -.55 ? 0xfffbe0 : p % 4 === 0 ? 0xffffff : p % 2 ? 0xffc21a : 0xffd640 }),
    ...[1, -1].flatMap(k => [...Array(9)].map((_, i) => [.09, .2 + i * .055, .115, i === 8 ? 0xffffff : i % 3 === 2 ? 0xfff3a0 : i % 2 ? 0xffe44d : 0xffbe00, 0, k * (.09 + i * .075), -.7 - i * .11])),   // cola de velo, en dos abanicos
    [.6, .16, .6, 0xffa800, 0, .76, .2], [.62, .05, .62, 0xffffff, 0, .69, .2], ...[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => [.14, a && b ? .3 : .2, .14, 0xffdb2e, a * .23, a && b ? .98 : .93, .2 + b * .23]), ...[-1, 1].flatMap(k => [[.07, .13, .13, 0xff2f5f, k * .31, .77, .2], [.13, .13, .07, 0x2fb5ff, 0, .77, .2 + k * .31]])]),
  payaso: () => boxGeo(fishy({ len: 1.5, r: .5, s: .095, fin: 0xff7a1a, tail: 0x2a1c12, back: .9, fork: .5, eye: 1.15, prof: [[0, .3], [.1, .38], [.3, .8], [.52, 1], [.76, .92], [.92, .6], [1, .22]], col: (f, z) => [.2, .47, .73].some(a => Math.abs(z - a) < .05) ? 0xffffff : [.2, .47, .73].some(a => Math.abs(z - a) < .095) ? 0x2a1c12 : f > .6 ? 0xf26410 : f < -.6 ? 0xffa24a : 0xff7a1a })),
  salmon: () => boxGeo([...fishy({ len: 2.3, r: .5, s: .105, fin: 0x5f7d6a, tail: 0x7f9c86, back: .75, fork: .8, eye: .9, prof: [[0, .34], [.1, .36], [.3, .72], [.55, 1], [.78, .84], [.93, .48], [1, .16]], col: (f, z, p) => z > .84 ? (f > -.1 ? 0x5f7d6a : 0xd9e2d2) : f > .5 ? (p % 5 === 0 ? 0x2c3f36 : 0x5f7d6a) : f > .2 ? (p % 7 === 0 ? 0x2c3f36 : 0xf08a6e) : f > -.5 ? 0xf2694f : 0xffd8c6 }), [.12, .12, .3, 0x3d5548, 0, -.13, 1.16], [.1, .16, .1, 0x3d5548, 0, -.06, 1.3]]),
  loro: () => boxGeo([...fishy({ len: 1.8, r: .66, s: .115, fin: 0xff5fa8, tail: 0xffd23f, back: .85, fork: .45, eye: 1, prof: [[0, .3], [.12, .36], [.32, .84], [.55, 1], [.78, .92], [.92, .66], [1, .34]], col: (f, z, p) => z > .8 ? (f > .1 ? 0x8a5be0 : 0xffa23f) : Math.abs(f) < .16 ? 0xffd23f : p % 4 === 0 ? 0x17a58f : f > .5 ? 0x2f7fe0 : f < -.5 ? 0x7fe8c4 : 0x25cbb0 }), [.24, .2, .16, 0xfff6dc, 0, .06, .94], [.2, .14, .14, 0xe8dcc0, 0, -.12, .9]]),
  luna: () => boxGeo([...hull([[-.95, .5, 0], [-.8, .85, 0], [-.4, 1.12, 0], [0, 1.2, 0], [.4, 1.08, 0], [.75, .78, 0], [1, .42, 0], [1.1, .2, 0]], .15, (f, z, p) => z < -.72 ? 0x5d6b9c : p % 6 === 0 ? 0xe9edff : f > .45 ? 0x7f8fc4 : f < -.45 ? 0xdfe5fb : 0xa9b6e2, .42),
    ...[1, -1].flatMap(k => [...Array(8)].map((_, i) => [.14, .17, .62 - i * .055, i % 2 ? 0x7f8fc4 : 0x5d6b9c, 0, k * (1.12 + i * .16), -.42 - i * .045])), ...[...Array(9)].map((_, i) => [.14, .17, .26 + (i % 2) * .1, i % 2 ? 0x7f8fc4 : 0x5d6b9c, 0, (i - 4) * .17, -1.06]),
    ...[-1, 1].flatMap(k => [[.12, .4, .4, 0xffffff, k * .36, .25, .55], [.1, .26, .26, 0x161b2c, k * .42, .25, .6], [.06, .1, .1, 0xffffff, k * .47, .33, .66], [.14, .3, .34, 0x5d6b9c, k * .52, -.12, .1]]), [.2, .16, .12, 0xf2a0a8, 0, -.08, 1.12]]),
  espada: () => boxGeo([...fishy({ len: 2.7, r: .5, s: .12, fin: 0x2b3f73, tail: 0x3b5597, fork: 1.9, back: .5, eye: .95, prof: [[0, .26], [.1, .3], [.3, .7], [.58, 1], [.78, .84], [.92, .5], [1, .22]], col: (f, z, p) => f > .25 ? 0x2b3f73 : f > 0 ? 0x4b6cb8 : p % 5 ? 0xd6dfec : 0xf6fafd }),
    ...[...Array(11)].map((_, i) => [.13 - i * .006, .12 - i * .006, .16, i % 2 ? 0xc7d3e0 : 0x8fa0b5, 0, .02, 1.4 + i * .15]), ...[...Array(6)].map((_, i) => [.09, .85 - i * .13, .13, i % 2 ? 0x3b5597 : 0x2b3f73, 0, .62 - i * .06, .5 - i * .13])]),
  rayos: () => { const L = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { const a = i * Math.PI / 6, r = .8 + j * .13, w = .1 + j * (i % 2 ? .035 : .02); if (i % 2 || j < 6) for (let q = -w; q <= w; q += .12) L.push([.05, .15, .15, i % 2 ? 0xfffbe2 : 0xfff0b0, 0, Math.sin(a) * r + Math.cos(a) * q, Math.cos(a) * r - Math.sin(a) * q]); } return boxGeo(L); },
  anzuelo: () => { const L = [], c = 0xc7d3e0, d = 0x8fa0b5; for (let i = 0; i < 7; i++) L.push([.2, .2, .2, i % 2 ? c : 0xe6eef6, 0, 1 - i * .19, .3]); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; L.push([.2, .22, .22, i % 2 ? d : c, 0, -.3 - Math.sin(a) * .42, -.12 + Math.cos(a) * .42]); }
    L.push([.18, .3, .2, c, 0, -.12, -.54], [.16, .16, .2, 0xffffff, 0, .06, -.5], [.14, .14, .2, d, 0, -.06, -.36], [.14, .34, .14, d, 0, 1.28, .3], [.14, .14, .4, d, 0, 1.42, .3]);
    for (const [k, col] of [[0, 0xff5f4d], [1, 0x3f8fe0]]) for (let i = 0; i < 7; i++) { const a = i / 6 * 5.6 + k * 2; L.push([.13, .13, .13, i % 2 ? col : 0xffffff, Math.sin(a) * .26, .5 + i * .09 - k * .14, .3 + Math.cos(a) * .26]); } return boxGeo(L); },
  globo: () => { const L = hull([[-.95, .1, 0], [-.85, .45, 0], [-.6, .74, 0], [-.25, .94, 0], [.1, .98, 0], [.45, .87, 0], [.75, .6, 0], [.9, .3, 0]], .14, (f, z, p) => f < -.1 ? 0xfff6dc : p % 7 === 0 ? 0x9a6a1e : f > .55 ? 0xe09a2a : 0xffc24a);
    for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 17, r = Math.sqrt(1 - y * y), a = i * 2.4; if (Math.cos(a) * r > .72) continue; L.push([.1, .1, .1, 0xfff6dc, Math.sin(a) * r * 1.02, y * 1.02, Math.cos(a) * r * 1.02 - .04], [.07, .07, .07, 0x9a6a1e, Math.sin(a) * r * 1.13, y * 1.13, Math.cos(a) * r * 1.13 - .04]); }
    for (const k of [-1, 1]) { L.push([.34, .36, .16, 0xffffff, k * .42, .3, .72], [.18, .2, .08, 0x161b2c, k * .38, .3, .82], [.07, .07, .05, 0xffffff, k * .33, .36, .87]); for (let i = 0; i < 3; i++) L.push([.14, .36 - i * .08, .12, i % 2 ? 0xffc24a : 0xe0762a, k * (1 + i * .13), -.05 + i * .05, 0]); }
    L.push([.34, .2, .14, 0xff8a7a, 0, -.12, .92], [.18, .07, .06, 0x7a2a2a, 0, -.12, 1]); return boxGeo(L); },
  botella: () => { const g = 0x4fc48a, G = 0x2f9a68, h = 0xb5f2d2, L = [[.5, .12, .5, G, 0, -.8, 0], [.24, .34, .24, g, 0, .74, 0], [.34, .1, .34, h, 0, .92, 0], [.2, .24, .2, 0xc98a4e, 0, 1.06, 0], [.44, .14, .44, g, 0, .5, 0], [.34, .82, .34, 0xfff1cf, 0, -.16, 0], [.37, .13, .37, 0xe8432f, 0, -.16, 0], [.14, .14, .06, 0xff8a5c, 0, -.16, .2], [.2, .06, .2, 0xe6cfa2, 0, .28, 0]];
    for (const a of [-1, 1]) for (const b of [-1, 1]) L.push([.1, 1.16, .1, a > 0 && b > 0 ? h : g, a * .28, -.16, b * .28]); for (const y of [-.7, .4]) for (const k of [-1, 1]) L.push([.62, .1, .08, y > 0 ? h : g, 0, y, k * .3], [.08, .1, .62, y > 0 ? h : g, k * .3, y, 0]); return boxGeo(L); },
  cofre0: () => { const w = 0xa8642f, W = 0x8a4d22, y = 0xffc93c, L = [[1.6, .1, 1, 0x5e3215, 0, -.5, 0]]; for (let i = 0; i < 3; i++) for (const k of [-1, 1]) L.push([1.6, .22, .1, i % 2 ? W : w, 0, -.36 + i * .23, k * .46], [.1, .22, .86, i % 2 ? w : W, k * .75, -.36 + i * .23, 0]);
    for (const a of [-1, 1]) { L.push([.18, .74, 1.06, y, a * .5, -.14, 0]); for (const b of [-1, 1]) L.push([.2, .78, .2, y, a * .74, -.14, b * .44]); } for (let x = -.6; x <= .6; x += .2) for (let z = -.3; z <= .3; z += .2) L.push([.19, .12, .19, (x * 5 + z * 5 | 0) % 2 ? 0xffe25e : 0xffb81f, x, .14 + Math.abs(Math.sin(x * 9 + z * 7)) * .12, z]); L.push([.14, .14, .14, 0xff3f6b, -.24, .32, .1], [.14, .14, .14, 0x3fc4ff, .24, .3, -.08]); return boxGeo(L); },
  tapa: () => { const L = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI, z = .5 + Math.cos(a) * .46, y = Math.sin(a) * .4; L.push([1.6, .17, .22, i % 2 ? 0x8a4d22 : 0xa8642f, 0, y, z]); for (const k of [-.5, .5, -.76, .76]) L.push([Math.abs(k) > .6 ? .12 : .18, .2, .24, 0xffc93c, k, y + .03, z]); } for (const k of [-1, 1]) L.push([.08, .3, .7, 0x8a4d22, k * .74, .14, .5]); L.push([.3, .34, .12, 0xffe25e, 0, -.02, 1.02], [.1, .14, .06, 0x3a2412, 0, -.04, 1.09]); return boxGeo(L); },   // gira por la bisagra, en z = 0
  cofre: () => merge([geo('cofre0'), 0, 0, 0], [geo('tapa'), 0, .24, -.5]),
  hielo: () => boxGeo([[1.3, .3, 1.1, 0x5cb6de, 0, -.52, 0], [1.16, .34, .98, 0x7fd0ee, 0, -.22, 0], [.52, .9, .5, 0x9fe2f7, -.24, .3, .06], [.42, .6, .42, 0xc2f0fc, -.24, 1, .06], [.24, .3, .24, 0xffffff, -.24, 1.4, .06], [.42, .62, .44, 0x86d5f1, .3, .2, -.12, .4], [.3, .4, .3, 0xb4eafa, .3, .66, -.12, .4], [.16, .2, .16, 0xffffff, .3, .94, -.12, .4], [.34, .4, .34, 0xa9e6f9, .22, .12, .36, .7], [.2, .22, .2, 0xeefcff, .22, .42, .36, .7], [.3, .34, .3, 0x90daf3, -.52, .06, -.24, .3], [.14, .5, .03, 0xe9fbff, -.36, .34, .32], [.06, .24, .03, 0xe9fbff, -.18, .5, .32], [.5, .1, .42, 0xffffff, .34, -.02, .22], [.4, .1, .36, 0xffffff, -.42, -.02, .32], [.16, .26, .1, 0xc2f0fc, -.4, -.72, .4], [.12, .2, .1, 0xc2f0fc, .3, -.72, .42]]),
  caparazon: () => boxGeo(shell()), pinza: () => boxGeo(claw), dedo: () => boxGeo(finger),
  cangrejo: () => boxGeo([...shell(), ...[-1, 1].flatMap(s => [...claw, ...finger].map(([w, h, d, c, x, y, z]) => [w, d, h, c, s * (.72 + x), .05 + z * .85, .45 + y]))]),   // de frente y con las pinzas en alto
  barco: () => merge([geo('barco0'), 0, 0, 0], [geo('pescador0'), 0, .2, .12]), ...Object.fromEntries(BOATS.map((c, i) => ['barco' + i, () => boxGeo(boat(c))])), ...Object.fromEntries(BOATS.map(([a, b], i) => ['pescador' + i, () => boxGeo(marinero(i, a, b, 0, 0))])),
  temporal: () => boxGeo(cloud()),
  gaviota0: () => boxGeo(bird()), ala: () => boxGeo(wing), gaviota: () => boxGeo([...bird(), ...[-1, 1].flatMap(s => wing.map(([w, h, d, c, x, y, z]) => [w, h, d, c, s * (.2 + x), .16 + y + x * .1, .1 + z]))]),
  corcho: () => boxGeo([[.44, .14, .44, 0xffffff, 0, -.3, 0], [.66, .24, .66, 0xffffff, 0, -.12, 0], [.7, .1, .7, 0x2c3350, 0, .04, 0], [.66, .24, .66, 0xff3b30, 0, .2, 0], [.44, .14, .44, 0xff3b30, 0, .38, 0], [.16, .06, .3, 0xffa79c, -.2, .33, 0], [.1, .42, .1, 0xffcf3d, 0, .64, 0], [.14, .12, .14, 0xff3b30, 0, .9, 0]]),
};
const cache = {}; export const geo = k => cache[k] ||= GEO[k]();
