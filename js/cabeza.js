// LA CABEZA de cada jugador, para que vaya con su nombre allá donde salga. Es la misma de Sports Roulette (mismas listas y mismas cajas), pero pintada
// por código en un lienzo normal, cara a cara y con su propia profundidad: no necesita 3D ni gráfica. Se dibuja una vez por aspecto y queda como regla de estilo.
import { PIELES, aspecto } from './aspecto.js';
import { pelo, gorro } from './gorros.js';
const L = 128, M = 5, TINTA = '#2a1c12', hechas = new Map(), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), hex = c => parseInt(c.slice(1), 16);
const lienzo = (w, h = w) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }, plano = k => k.getContext('2d', { willReadFrequently: true });
export const GIRO = .5, BAJA = .137;   // de tres cuartos y un poco desde arriba
export const cabeza = (c, { pi, pe, so }) => [[.74, .66, .66, hex(PIELES[pi]), 0, .36, 0], ...pelo(pe, so, c), ...gorro(so, c), [.12, .18, .05, 0x2a1c12, -.17, .36, .33], [.12, .18, .05, 0x2a1c12, .17, .36, .33], [.05, .06, .06, 0xffffff, -.15, .41, .335], [.05, .06, .06, 0xffffff, .19, .41, .335], [.2, .06, .05, 0xa8452f, 0, .16, .33]];
const oscuro = (c, k) => [16, 8, 0].reduce((a, s) => a | Math.round((c >> s & 255) * k) << s, 0);
// el muñeco entero, mirando a +z. paso: por dónde va al andar (radianes); sin él, quieto
export function cuerpo(color, a, paso = null) {
  const c = hex(color), piel = hex(PIELES[a.pi]), osc = oscuro(c, .72), w = paso === null ? 0 : Math.sin(paso), y = Math.abs(w) * .07, en = (B, x, h, z) => B.map(q => [q[0], q[1], q[2], q[3], q[4] + x, q[5] + h, q[6] + z]);
  const pierna = s => en([[.24, .3, .26, piel, 0, -.15, 0], [.27, .14, .4, 0xffffff, 0, -.37, .05], [.28, .05, .41, osc, 0, -.44, .05]], s * .17, .46 + Math.max(0, w * s) * .12, w * s * .17), brazo = s => en([[.2, .22, .24, c, 0, -.06, 0], [.17, .3, .19, piel, 0, -.3, -w * s * .08]], s * .45, 1.02 + y, -w * s * .06);
  return [...pierna(-1), ...pierna(1), ...en([[.68, .5, .42, c, 0, .43, 0], [.7, .18, .44, osc, 0, .1, 0], [.7, .07, .44, 0xffffff, 0, .3, 0]], 0, .42 + y, 0), ...brazo(-1), ...brazo(1), ...en(cabeza(c, a), 0, 1.1 + y, 0)];
}
const vista = (g, b) => { const ct = Math.cos(g), st = Math.sin(g), cp = Math.cos(b), sp = Math.sin(b); return { ct, st, p: (x, y, z) => { const X = x * ct + z * st, Z = z * ct - x * st; return [X, y * cp - Z * sp, y * sp + Z * cp]; } }; };
// lo que ocupa un grupo de cajas visto así: [izquierda, abajo, derecha, arriba]
export function borde(B, giro = GIRO, baja = BAJA) { const v = vista(giro, baja), r = [9, 9, -9, -9]; for (const [w, h, d, , x, y, z] of B) for (let i = 0; i < 8; i++) { const [X, Y] = v.p(x + w * ((i & 1) - .5), y + h * ((i >> 1 & 1) - .5), z + d * ((i >> 2) - .5)); if (X < r[0]) r[0] = X; if (Y < r[1]) r[1] = Y; if (X > r[2]) r[2] = X; if (Y > r[3]) r[3] = Y; } return r; }
// pinta cajas en una imagen de W × H. k: píxeles por unidad; ox, oy: dónde cae el origen. La luz y el canto claro del papel son los del 3D
export function pinta(B, W, H, k, ox, oy, giro = GIRO, baja = BAJA) {
  const v = vista(giro, baja), im = new ImageData(W, H), px = im.data, zb = new Float32Array(W * H).fill(-1e9);
  for (const [w, h, d, col, x, y, z] of B) {
    const m = [w, h, d], r = .98 * (col >> 16 & 255), g = .98 * (col >> 8 & 255), b = .98 * (col & 255), gr = r * .3 + g * .59 + b * .11, t = (q, a) => Math.min(255, Math.max(0, gr + (q - gr) * 1.12)) * .91 + a * .09, C = [t(r, 255), t(g, 233), t(b, 196)];
    for (let q = 0; q < 3; q++) {
      const eje = [0, 0, 0]; eje[q] = 1; const nz = v.p(...eje)[2]; if (Math.abs(nz) < .002) continue; const s = Math.sign(nz), i = (q + 1) % 3, j = (q + 2) % 3, n = [eje[0] * s * v.ct + eje[2] * s * v.st, eje[1] * s, eje[2] * s * v.ct - eje[0] * s * v.st];
      const sol = Math.max(0, n[0] * -.333 + n[1] * .667 + n[2] * .667) * .414, u = n[1] * .5 + .5, luz = [sol + .8435, sol * .94 + .8435 * (.886 + .114 * u), sol * .81 + .8435 * (.784 + .216 * u)];
      const P = [x, y, z]; P[q] += s * m[q] / 2; P[i] -= m[i] / 2; P[j] -= m[j] / 2; const U = [0, 0, 0], V = [0, 0, 0]; U[i] = m[i]; V[j] = m[j]; const p = v.p(...P), a = v.p(...U), e = v.p(...V), x0 = ox + p[0] * k, y0 = oy - p[1] * k, ax = a[0] * k, ay = -a[1] * k, bx = e[0] * k, by = -e[1] * k, det = ax * by - ay * bx; if (Math.abs(det) < .01) continue;
      const canto = Math.min(m[i], m[j]) > .3, f = C.map((q, o) => q * luz[o]), l = [266, 214, 146].map((q, o) => q * luz[o]), X0 = Math.max(0, Math.floor(x0 + Math.min(0, ax, bx, ax + bx))), X1 = Math.min(W - 1, Math.ceil(x0 + Math.max(0, ax, bx, ax + bx))), Y0 = Math.max(0, Math.floor(y0 + Math.min(0, ay, by, ay + by))), Y1 = Math.min(H - 1, Math.ceil(y0 + Math.max(0, ay, by, ay + by)));
      for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) {
        const dx = X + .5 - x0, dy = Y + .5 - y0, A = (dx * by - dy * bx) / det, E = (ax * dy - ay * dx) / det; if (A < 0 || A > 1 || E < 0 || E > 1) continue; const zz = p[2] + A * a[2] + E * e[2], o = Y * W + X; if (zz <= zb[o]) continue; zb[o] = zz;
        const c = canto && Math.min(A * m[i], (1 - A) * m[i], E * m[j], (1 - E) * m[j]) < .017 ? l : f; px[o * 4] = c[0]; px[o * 4 + 1] = c[1]; px[o * 4 + 2] = c[2]; px[o * 4 + 3] = 255;
      }
    }
  }
  return im;
}
// un dibujo suelto en el lienzo k, entero y centrado; se pinta al doble y se reduce, para que no salgan dientes
export function encaja(k, B, mg = 4) { const W = k.width * 2, H = k.height * 2, b = borde(B), e = Math.min((W - mg * 4) / (b[2] - b[0]), (H - mg * 4) / (b[3] - b[1])), t = lienzo(W, H), g = plano(k); plano(t).putImageData(pinta(B, W, H, e, W / 2 - (b[0] + b[2]) / 2 * e, H / 2 + (b[1] + b[3]) / 2 * e), 0, 0); g.clearRect(0, 0, k.width, k.height); g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, k.width, k.height); }
function dibuja(p, a) {
  const B = cabeza(hex(p.color), a), b = borde(B), e = (L - 2 * M) / Math.max(b[2] - b[0], b[3] - b[1]) * 2, t = lienzo(L * 2); plano(t).putImageData(pinta(B, L * 2, L * 2, e, L - (b[0] + b[2]) / 2 * e, 2 * (L - M) + b[1] * e), 0, 0);   // justa, con la barbilla abajo
  // borde oscuro alrededor, para que se lea sobre cualquier color
  const s = lienzo(L), sg = plano(s), k = lienzo(L), g = plano(k); sg.imageSmoothingQuality = 'high'; sg.drawImage(t, 0, 0, L, L); g.drawImage(s, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = TINTA; sg.fillRect(0, 0, L, L); g.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 16; i++) g.drawImage(s, Math.cos(i * Math.PI / 8) * (M - 1), Math.sin(i * Math.PI / 8) * (M - 1)); return k;
}
let hoja = null; const clave = p => {
  const a = aspecto(p), k = `${p.color.slice(1)}-${a.pi}-${a.pe}-${a.so}`; if (hechas.has(k)) return k;
  const c = dibuja(p, a); if (!hoja) { const e = document.createElement('style'); document.head.append(e); hoja = e.sheet; } hoja.insertRule(`.k-${k}{background-image:url(${c.toDataURL()})}`, hoja.cssRules.length); hechas.set(k, c); return k;
};
const etiqueta = (k, c = '') => `<cara-yo class="k-${k} ${c}" aria-hidden="true"></cara-yo>`, pega = (h, n) => n.replace(/^(&#\d+;|.)/u, `<quien-es>${h}$1</quien-es>`);   // la cabeza no se separa de la primera letra al cambiar de línea
export const cab = (p, clase) => etiqueta(clave(p), clase);                       // HTML: solo la cabeza
export const conCab = p => pega(cab(p), esc(p.name));                           // HTML: cabeza y nombre
export const marca = p => `\u0001${clave(p)}\u0002${p.name}`;                   // texto: hay que sacarlo con rico()
export const rico = t => esc(t).replace(/\u0001([\da-f]{6}-\d+-\d+-\d+)\u0002(&#\d+;|.)/gu, (_, k, c) => pega(etiqueta(k), c));
export const lienzoDe = p => hechas.get(clave(p));                              // para la postal
