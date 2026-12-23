// IMAGEN del podio para mandarla al grupo: se dibuja aparte, en vertical, con los colores del mar de esa ronda.
import { hex, tema } from './mar-temas.js';
const W = 1080, H = 1350, INK = '#3d2b1f', DARK = '#2a1c12';
export async function podiumImage({ L, prizes, sea, url }) {   // L: jugadores en orden, con su puesto
  const first = L.filter(p => p.place === 1), title = !L[0].score ? '¡Nadie ha pescado nada!' : first.length > 1 ? '¡Empate!' : `¡Gana ${first[0].name}!`;   // la ve todo el grupo: nada de «has ganado»
  await Promise.all(['700 80px Fredoka', '800 30px Nunito'].map(f => document.fonts?.load(f).catch(() => {})));
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H; const agua = tema(sea).agua.map(hex);
  const S = 45; for (let y = 0; y < H / S; y++) for (let x = 0; x < W / S; x++) {   // mar de bloques
    const v = Math.sin(y * .55 + Math.sin(x * .3) * 1.2) * .5 + Math.sin(x * .5 + y * .3) * .3 + Math.random() * .35; g.globalAlpha = 1; g.fillStyle = agua[1]; g.fillRect(x * S, y * S, S, S); g.globalAlpha = Math.max(0, Math.min(.75, .3 + v * .4)); g.fillStyle = v > .55 ? agua[3] : agua[2]; g.fillRect(x * S, y * S, S, S); g.globalAlpha = .13; g.fillStyle = '#fff'; g.fillRect(x * S, y * S, S, 4); }
  g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const fit = (t, font, size, max) => { do g.font = `${font.w} ${size}px ${font.f}`; while (g.measureText(t).width > max && (size -= 2) > 14); return size; }, FR = { w: 700, f: 'Fredoka' }, NU = { w: 800, f: 'Nunito' };
  const ink = (t, x, y, fill, lw) => { g.strokeStyle = INK; g.lineWidth = lw; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); };
  const plate = (x, y, w, h, c, r = 10) => { g.fillStyle = 'rgba(30,20,10,.3)'; g.beginPath(); g.roundRect(x + 6, y + 8, w, h, r); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const crown = (x, y, s) => { const M = ['O..OOO..O', 'OYOOYOOYO', 'OYYYYYYYO', 'OYWYRYWYO', 'OYYYYYYYO', 'OOOOOOOOO'], C = { O: INK, Y: '#ffcf6e', W: '#fff', R: '#ff6b57' }; M.forEach((r, j) => [...r].forEach((c, i) => { if (C[c]) { g.fillStyle = C[c]; g.fillRect(x + (i - 4.5) * s, y + j * s, s + .5, s + .5); } })); };
  fit('Pique', FR, 74); ink('Pique', W / 2, 92, '#fff', 20); fit(title, FR, 96, W - 90); ink(title, W / 2, 206, '#ffcf6e', 24);

  const rest = L.slice(3), rows = Math.ceil(rest.length / 2), py = prizes.length ? Math.ceil(prizes.length / 2) * 104 : 0, base = H - 84 - py - rows * 62 - 22, P = L.slice(0, 3), order = P.length === 3 ? [P[1], P[0], P[2]] : P, bw = P.length === 3 ? 300 : 380, gap = 24, x0 = (W - order.length * bw - (order.length - 1) * gap) / 2, room = base - 420;
  order.forEach((p, i) => { const h = Math.max(244, room * (p.place === 1 ? 1 : p.place === 2 ? .76 : .58)), x = x0 + i * (bw + gap), y = base - h, m = x + bw / 2; plate(x, y, bw, h, p.color, 12); g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(x, y + 6, bw, 14);
    g.fillStyle = DARK; fit(p.place + 'º', FR, 42); g.fillText(p.place + 'º', m, y + 66); fit('' + p.score, FR, 116); g.fillText(p.score, m, y + 172); fit(p.peces, NU, 34); g.fillText(p.peces, m, y + 216);
    fit(p.name, FR, 54, bw - 10); ink(p.name, m, y - 24, '#fff', 14); if (p.place === 1 && p.score) crown(m, y - 156, 13); });
  g.textAlign = 'left'; rest.forEach((p, i) => { const x = 60 + (i % 2) * 490, y = base + 22 + (i / 2 | 0) * 62; plate(x, y, 470, 50, p.color, 6); g.fillStyle = DARK; fit(p.place + 'º', FR, 28); g.fillText(p.place + 'º', x + 16, y + 35); fit(p.name, NU, 32, 290); g.fillText(p.name, x + 76, y + 36); g.textAlign = 'right'; fit('' + p.score, FR, 36); g.fillText(p.score, x + 452, y + 37); g.textAlign = 'left'; });
  prizes.forEach((a, i) => { const x = 60 + (i % 2) * 490, y = H - 84 - py + (i / 2 | 0) * 104 + 10; plate(x, y, 470, 86, '#fffdf7', 6); g.fillStyle = a.color; g.fillRect(x, y, 14, 86); g.fillStyle = '#c2512f'; fit(a.t, FR, 30, 420); g.fillText(a.t, x + 34, y + 37); g.fillStyle = INK; const s = `${a.name}: ${a.s}`; fit(s, NU, 28, 420); g.fillText(s, x + 34, y + 70); });
  g.textAlign = 'center'; fit(url, FR, 34); ink(url, W / 2, H - 30, '#fff', 10);
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('sin imagen')), 'image/png'));
}
// 'shared' | 'saved' | 'cancel'. file ya preparado: los móviles solo dejan compartir justo después del toque
export async function shareImage(blob, text, url) {
  const file = new File([blob], 'pique-podio.png', { type: 'image/png' }), data = { files: [file], text: `${text} ${url}` };
  if (navigator.canShare?.(data)) { try { await navigator.share(data); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved';
}
