// ICONOS: diez peces en vóxeles gordos, para que se lean a 60 px. Los peces miran a +z; cada bloque mide 1.
import * as THREE from 'three';
import { boxGeo } from './models.js';
THREE.ColorManagement.enabled = false;
const { abs, sin, cos, sqrt, hypot, max, min, round, PI } = Math, INK = 0x1b1830;
const shade = (c, k) => [16, 8, 0].reduce((a, s) => a | min(255, max(0, round((c >> s & 255) * k))) << s, 0), noise = (x, y, z) => { const v = sin(x * 12.99 + y * 78.2 + z * 37.7) * 43758.5; return v - Math.floor(v); };
// solo la cáscara de una forma: f(x, y, z) da el color del bloque o 0
function vox(f, R = 13) { const L = []; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) { const c = f(x, y, z); if (!c) continue;
  if (f(x + 1, y, z) && f(x - 1, y, z) && f(x, y + 1, z) && f(x, y - 1, z) && f(x, y, z + 1) && f(x, y, z - 1)) continue; L.push([1, 1, 1, shade(c, .95 + noise(x, y, z) * .1), x, y, z]); } return L; }
// ojo de frente y ojo de lado
const eyeF = (x, y, z, w, h, look = 0, lid) => { const L = [[w, h, 1.4, 0xffffff, x, y, z], [w * .58, h * .66, .6, INK, x + look, y - h * .06, z + .8], [w * .24, h * .24, .3, 0xffffff, x + look - w * .12, y + h * .14, z + 1.15]]; if (lid) L.push([w + 1, 1.5, 2, lid, x, y + h * .5, z + .3]); return L; };
const eyeS = (x, y, z, s) => [-1, 1].flatMap(k => [[1, s, s, 0xffffff, k * x, y, z], [.6, s * .66, s * .62, INK, k * (x + .5), y, z + s * .1], [.3, s * .26, s * .26, 0xffffff, k * (x + .85), y + s * .16, z + s * .22]]);

function globo({ R = 9, top = 0xffc02e, dark = 0xe8892a, spot = 0xa85a18, belly = 0xfff4d8, tip = 0xfff4d8, eye = 5, lid, look = .5, mouth = 'o', fins = true } = {}) {
  const L = vox((x, y, z) => hypot(x / 1.06, y, z) > R ? 0 : y < -R * .12 + sin(x * .9) * .6 ? belly : y > R * .3 && noise(round(x / 2), round(y / 2), round(z / 2)) > .8 ? spot : y > R * .62 ? dark : top);
  for (let i = 0; i < 46; i++) { const y = 1 - (i + .5) / 23, r = sqrt(1 - y * y), a = i * 2.4, u = [sin(a) * r, y, cos(a) * r]; if (u[2] > .62 && abs(u[1]) < .72) continue; for (const [k, s] of [[1.03, 1.5], [1.13, 1.1], [1.21, .7]]) L.push([s, s, s, k > 1.1 ? tip : u[1] < 0 ? belly : dark, u[0] * R * k * 1.06, u[1] * R * k, u[2] * R * k]); }
  const ez = sqrt(R * R - (R * .47) ** 2 - (R * .24) ** 2); for (const k of [-1, 1]) L.push(...eyeF(k * R * .48, R * .24, ez, eye, eye * 1.1, -k * look, lid));
  const m = -R * .3, z = R * .96;
  if (mouth === 'o') L.push([4.4, 3, 1.4, 0xff8f7d, 0, m, z], [2.4, 1.3, .8, 0x7a2036, 0, m, z + .6]); else if (mouth === 'grr') L.push([6, 2.6, 1.2, 0x7a1630, 0, m - .3, z], ...[-2, 0, 2].map(x => [1.5, 1.1, .8, 0xffffff, x, m + .5, z + .5])); else L.push([3.6, 1, 1.2, 0x9a4a30, 0, m, z], ...[-1, 1].map(k => [1, 1, 1.2, 0x9a4a30, k * 2.2, m + .8, z]));
  for (const k of [-1, 1]) L.push([2.2, 1.4, .8, 0xffa08a, k * R * .72, -R * .16, R * .7]);
  if (fins) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) L.push([1, 5 - i * .8, 1.6, i % 2 ? top : dark, k * (R * 1.08 + i), -.6 + i * .7, 1]);
  return L;
}
// pez de perfil. prof(k): medio alto según el largo (0 cola, 1 morro)
function pez({ l = 9, h = 7, w = .5, col, fin, fin2 = fin, tail = 6, fork = 1, back = 4, ex = 1, eye = 4, ey = 1.4, pow = 1, mouth = 0x9a2f3f }) {
  const H = z => { const k = (z + l) / (2 * l); return k < 0 || k > 1 ? 0 : h * sin(PI * k ** pow) ** .62; }, L = vox((x, y, z) => { const r = H(z); return r > .5 && (x / (r * w)) ** 2 + (y / r) ** 2 <= 1 ? col(y / h, z / l, x, y, z) : 0; });
  for (let i = 0; i <= tail; i++) { const o = 1.4 + i * (.62 + fork * .28), q = fork * max(0, i - tail * .45) * .9; for (let y = -round(o); y <= round(o); y++) if (abs(y) >= q - .5) L.push([1.2, 1, 1, (y + i) % 3 ? fin : fin2, 0, y, -l + .6 - i]); }
  for (let z = -round(l * .55); z <= l * .42; z++) { const k = (z + l * .55) / (l * .97), n = round(back * sin(PI * min(1, k * .85 + .15)) ** .7); for (let j = 0; j < n; j++) L.push([1.2, 1, 1, j === n - 1 ? fin2 : fin, 0, H(z) + j, z]); if (z < 0) for (let j = 0; j < n * .7; j++) L.push([1.2, 1, 1, fin, 0, -H(z) - j, z]); }
  const ez = l * .5, wx = z => H(z) * w; L.push(...eyeS(wx(ez) * sqrt(max(.1, 1 - (ey / H(ez)) ** 2)) * ex, ey, ez, eye));
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) L.push([1, 3.6 - i * .6, 1.2, i % 2 ? fin2 : fin, k * (wx(0) * .92 + i * .55), -1.8 - i * .3, .5 - i]);
  L.push([2.4, 1.2, 1.4, mouth, 0, -1.4, l - .4]); return L;
}
const corona = (y, z, s = 1) => [[6 * s, 2 * s, 6 * s, 0xffa800, 0, y, z], ...[-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => a || b ? [1.5 * s, (a && b ? 3 : 2) * s, 1.5 * s, 0xffd83a, a * 2.25 * s, y + (a && b ? 2.2 : 1.8) * s, z + b * 2.25 * s] : [0.1, .1, .1, 0xffa800, 0, y, z])), ...[-1, 1].flatMap(k => [[.6, 1.3 * s, 1.3 * s, 0xff2f5f, k * 3.1 * s, y, z], [1.3 * s, 1.3 * s, .6, 0x2fb5ff, 0, y, z + k * 3.1 * s]])];

const tiburon = () => { const g = 0x5f7fa6, G = 0x466489, w = 0xf4f8fc, L = vox((x, y, z) => { const r = z > 0 ? 9 * sqrt(max(0, 1 - (z / 11) ** 2)) : 9; if (z < -8 || hypot(x / 1.05, y) > r) return 0; const m = z > 1 && hypot(x / 6.4, (y + 3.2) / 4.2) < 1; return m && z > 2 ? 0 : m || z > 0 && hypot(x / 6.4, (y + 3.2) / 4.2) < 1 ? 0x7a1630 : y < 0 ? w : y > 6 ? G : g; });
  for (let i = -2; i <= 2; i++) { L.push([1.9, 2.4, 1.2, 0xffffff, i * 2.2, .2 - abs(i) * .55, 8.6 - abs(i) * .9], [1, 1.2, 1, 0xffffff, i * 2.2, -1.5 - abs(i) * .55, 8.6 - abs(i) * .9]); L.push([1.7, 2, 1.2, 0xffffff, i * 2, -6.2 + abs(i) * .6, 7.4 - abs(i) * .7]); }
  L.push([6, 2, 3, 0xf0607a, 0, -5.4, 3.6]);
  for (const k of [-1, 1]) { L.push(...eyeF(k * 4.9, 3.8, 7.9, 3.8, 4, -k * .4, G)); for (let i = 0; i < 6; i++) L.push([1.2, 1.4, 5 - i * .6, i % 2 ? g : G, k * (9.6 + i), -2 - i * .9, -1]); }
  for (let i = 0; i < 7; i++) L.push([1.6, 1, 7 - i, i % 2 ? g : G, 0, 9.2 + i, -1 - i * .4]); L.push([1, .8, .6, 0x2c4263, -1.6, 2.6, 10.4], [1, .8, .6, 0x2c4263, 1.6, 2.6, 10.4]); return L; };
const abisal = () => { const a = 0x6a45b8, b = 0x4c2f92, m = (x, y) => abs(x) < 7.2 && y < -.6 + x * x * .03 && y > -5.8 + x * x * .06, L = vox((x, y, z) => { if (hypot(x / 1.1, y / .95, z) > 9) return 0; return m(x, y) && z > 3 ? (z > 5 ? 0 : 0x1a0d33) : noise(round(x / 2), round(y / 2), round(z / 2)) > .82 ? 0x8a63dc : y > 3 ? a : b; });
  for (let i = -3; i <= 3; i++) L.push([1.1, i % 2 ? 3 : 2, 1, 0xf6f1ff, i * 1.95, -1.6 + i * i * .1, 8 - i * i * .22], [1.1, i % 2 ? 1.9 : 3, 1, 0xf6f1ff, i * 1.95 + .4, -5 + i * i * .16, 7.4 - i * i * .22]);
  for (const k of [-1, 1]) { L.push(...eyeF(k * 4.4, 3.4, 7.2, 3.6, 3.6, -k * .5)); for (let i = 0; i < 4; i++) L.push([1, 5 - i, 1.6, i % 2 ? 0x8a63dc : a, k * (10.2 + i), -1 + i * .7, 0]); }
  for (const [x, y, z] of [[0, 9, 2], [0, 10, 3], [0, 11, 4], [.3, 11.8, 5], [1, 12.2, 6], [1.8, 12, 7]]) L.push([1.1, 1.3, 1.3, 0x8a63dc, x, y, z]); return L; };

const SEA = [0x1c86c9, 0x2b9ad8, 0x49b3e6], face = { yaw: .22, pitch: .06 };
export const ICONS = [
  { n: 'Pez globo', d: 'El del juego, entero y de frente', m: () => globo(), bg: [0x16a0c4, 0x25b4d2, 0x55cfe0], v: 27, ...face },
  { n: 'Carota de globo', d: 'La cara llena todo el icono', m: () => globo({ R: 10, eye: 5.4, look: .6, fins: false, belly: 0xffe3b0, tip: 0xffe3b0 }), bg: [0xffa51e, 0xffb52e, 0xffc84f], v: 19.2, yaw: 0, pitch: 0, y: -.4 },
  { n: 'Globo a punto de explotar', d: 'Rojo, enfadado y apretando los dientes', m: () => globo({ top: 0xff5a42, dark: 0xd93434, spot: 0x9c1f34, belly: 0xffd9b8, tip: 0xfff0d0, eye: 5, lid: 0x9c1f34, mouth: 'grr' }), bg: [0xffb01f, 0xffc233, 0xffdb63], v: 25.5, yaw: -.18, pitch: .04 },
  { n: 'Globo asomado', d: 'Medio fuera del agua, vigilando', m: () => globo({ R: 10, eye: 6, look: 1, top: 0xffcf3a, dark: 0xf09a2c }), bg: [0xff8f6b, 0xffa27c, 0xffbd96], v: 28, yaw: .12, pitch: .08, y: -.6, water: -2.6 },
  { n: 'Pez payaso', d: 'Naranja a rayas, muy reconocible', m: () => pez({ l: 10, h: 7.2, w: .58, tail: 4, fork: 0, back: 3, eye: 4.4, fin: 0xff7a1f, fin2: 0x2a2030, col: (f, z, x, y, Z) => [5, -1, -7].includes(Z) || [4, -2, -8].includes(Z) ? 0xffffff : [6, 3, 0, -3, -6].includes(Z) ? 0x2a2030 : f > .55 ? 0xf2631a : 0xff8226 }), bg: [0x0fa3a3, 0x1cb8b2, 0x4fd2c6], v: 25, yaw: 1.02, pitch: .1, x: 1.2 },
  { n: 'Pez abisal', d: 'Nocturno, con su farolillo encendido', m: abisal, bg: [0x101a4a, 0x18255f, 0x2a3c86], v: 30, ...face, y: -2.6, glow: [2.6, 11, 8.4], ring: [2, 6] },
  { n: 'Pez de oro', d: 'El premio gordo del juego, con corona', m: () => [...pez({ l: 8, h: 6.8, w: .7, tail: 8, fork: .55, back: 2, eye: 4.6, fin: 0xffe98a, fin2: 0xffc400, mouth: 0xd9601a, col: (f, z, x, y, Z) => f < -.5 ? 0xfff3b8 : (x + y + Z) % 4 === 0 ? 0xfff0a0 : f > .5 ? 0xffb000 : 0xffcb1f }), ...corona(8, 2.4)], bg: [0xb5264f, 0xcb3360, 0xe4527a], v: 27.5, yaw: .9, pitch: .1, x: 2, y: -1.2 },
  { n: 'Tiburón', d: 'De cara y con la boca abierta', m: tiburon, bg: [0xff6b4a, 0xff7e5c, 0xff9d7c], v: 31, yaw: .16, pitch: .02, y: -3 },
  { n: 'Pez cirujano', d: 'Azul intenso con cola amarilla', m: () => pez({ l: 10, h: 7, w: .46, tail: 5, fork: .7, back: 2, eye: 4.2, ey: 1.8, fin: 0xffd12e, fin2: 0xffb400, mouth: 0x16235a, col: (f, z, x, y, Z) => z > .62 ? 0x2f7bff : hypot((Z + 2) / 6.4, (y - 2.2) / 3.2) < 1 && hypot((Z + 1.4) / 3, (y - 1.4) / 1.3) > 1 ? 0x141a44 : f < -.6 ? 0x5fa2ff : 0x2468f2 }), bg: [0xff9fb8, 0xffb0c5, 0xffc9d7], v: 25, yaw: 1.05, pitch: .1, x: 1.4 },
  { n: 'Dorada rosa', d: 'La del juego, redonda y a rayas', m: () => pez({ l: 9, h: 8.6, w: .42, tail: 5, fork: .8, back: 3, eye: 4.6, ey: 1.6, fin: 0xd63f7c, fin2: 0xff9cc0, col: (f, z, x, y, Z) => [3, -1, -5].includes(Z) && f > -.6 ? 0xffffff : f < -.62 ? 0xffe3ec : f > .62 ? 0xe04a86 : 0xff6fa0 }), bg: [0x5a3fc0, 0x6b50d2, 0x8a72e6], v: 27.5, yaw: 1.2, pitch: .1, x: 1.4 },
];

let gl; const mat = () => new THREE.MeshLambertMaterial({ vertexColors: true });
export function render(o, S = 1024) {
  if (!gl) { gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; }
  gl.setPixelRatio(1); gl.setSize(S, S, false);
  const sc = new THREE.Scene(), D = 70, cam = new THREE.PerspectiveCamera(2 * Math.atan(o.v / 2 / D) * 180 / PI, 1, 5, 200); cam.position.set(0, 0, D);
  const sun = new THREE.DirectionalLight(0xfff4e0, 2); sun.position.set(-22, 38, 46); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .7; sun.shadow.bias = -.0006; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 });
  sc.add(sun, sun.target, new THREE.HemisphereLight(0xffffff, 0xd3d8f0, 2.5));
  // pez con contorno de tinta: los mismos bloques, algo mayores y vistos por dentro
  const L = o.m(), fish = new THREE.Group(), body = new THREE.Mesh(boxGeo(L), mat()), t = o.v * .05, ink = new THREE.Mesh(boxGeo(L.map(b => [b[0] + t, b[1] + t, b[2] + t, INK, ...b.slice(4)])), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
  body.castShadow = body.receiveShadow = true; fish.add(body, ink); fish.rotation.set(o.pitch, o.yaw, 0); fish.position.set(o.x || 0, o.y || 0, 0); sc.add(fish); fish.updateMatrixWorld(); ink.position.copy(fish.worldToLocal(new THREE.Vector3(o.x || 0, o.y || 0, -3.2)));   // hacia atrás: así solo se marca la silueta y no cada escalón
  if (o.glow) { const [x, y, z] = o.glow; fish.add(new THREE.Mesh(boxGeo([[3.2, 3.2, 3.2, 0xffe95c, x, y, z], [1.6, 1.6, .4, 0xffffff, x - .3, y + .3, z + 1.7]]), new THREE.MeshBasicMaterial({ vertexColors: true }))); const p = new THREE.PointLight(0xffdf70, 380, 40); p.position.set(x, y, z + 4); fish.add(p); }
  // fondo: agua en bloques, con ondas que salen del pez
  const B = [], q = o.v / 13, [cx, cy] = o.ring || [0, 0]; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const x = i * q * 1.12, y = j * q * 1.12, w = sin(hypot(x - cx, y - cy) / o.v * 17 + noise(i, j, 3) * .9); B.push([q * 1.15, q * 1.15, 6, shade(o.bg[w > .45 ? 2 : w > -.35 ? 1 : 0], .98 + noise(i, j, 1) * .04), x, y, -17 + w * .7]); }
  const back = new THREE.Mesh(boxGeo(B), mat()); back.receiveShadow = true; sc.add(back);
  if (o.water !== undefined) { const W = [], n = o.v / 12; for (let i = -7; i <= 7; i++) { const h = round(sin(i * .85 + .6) * 1.1) * n * .5; for (let j = 0; j < 9; j++) W.push([n, n, 4, j ? shade([0x1177b8, 0x1b8fd0, 0x2fa8e4][sin(j * 1.25 - i * .3 + 1) > .4 ? 2 : j < 4 ? 1 : 0], .98 + noise(i, j, 5) * .05) : 0xf4fdff, i * n, o.water + h - j * n, 13]); }   // ola por delante, con la cresta de espuma
    const s = new THREE.Mesh(boxGeo(W), mat()); s.receiveShadow = true; sc.add(s); }
  gl.render(sc, cam); const u = gl.domElement.toDataURL('image/png'); sc.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); sun.shadow.map?.dispose(); return u;
}
