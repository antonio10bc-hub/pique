// IMAGEN del podio para mandarla al grupo: la misma hoja de cuaderno que se ve en la partida, con el mar de esa ronda arriba.
import { lienzoDe } from './cabeza.js';
const W = 1080, H = 1350, INK = '#3d2b1f', DARK = '#2a1c12', RED = '#c2512f', TOP = 236;
export async function podiumImage({ L, prizes, mar, url }) {   // L: jugadores en orden, con su puesto; mar: el lienzo del juego, recién pintado
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
  { const w = mar.width, h = Math.min(mar.height, w * TOP / W); g.fillStyle = '#2b79a3'; g.fillRect(0, 0, W, TOP); g.drawImage(mar, 0, (mar.height - h) * .85, w, h, 0, 0, W, TOP); }   // antes de cualquier espera: el lienzo se borra después
  const first = L.filter(p => p.place === 1), title = !L[0].score ? '¡Nadie ha pescado nada!' : first.length > 1 ? '¡Empate!' : `¡Gana ${first[0].name}!`;   // la ve todo el grupo: nada de «has ganado»
  await Promise.all(['700 80px Fredoka', '800 30px Nunito', '400 40px "Gochi Hand"'].map(f => document.fonts?.load(f).catch(() => {})));
  g.textAlign = 'center'; g.lineJoin = 'round';
  const FR = [700, 'Fredoka'], NU = [800, 'Nunito'], GO = [400, '"Gochi Hand"'];
  const fit = (t, [w, f], size, max = 1e4) => { do g.font = `${w} ${size}px ${f}`; while (g.measureText(t).width > max && (size -= 2) > 14); return g.measureText(t).width; };
  const text = (t, x, y, font, size, fill, max) => { fit(t, font, size, max); g.fillStyle = fill; g.fillText(t, x, y); };
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const tilt = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); f(); g.restore(); };
  const logo = (t, y, size, fill, lw) => { fit(t, FR, size, W - 90); g.strokeStyle = '#4a2d18'; g.lineWidth = lw; for (const d of [9, 0]) g.strokeText(t, W / 2, y + d); g.fillStyle = fill; g.fillText(t, W / 2, y); };
  const plate = (x, y, w, h, c) => { box(x + 4, y + 6, w, h, 'rgba(90,60,30,.35)'); box(x, y, w, h, c); };
  const crown = (x, y, s) => { const M = ['OOO..O..OOO', 'OYOOOYOOOYO', 'OYYOYYYOYYO', 'OYYYYYYYYYO', 'OYWYYRYYWYO', 'OYYYYYYYYYO', 'OOOOOOOOOOO'], C = { O: INK, Y: '#ffcf6e', W: '#fff', R: '#ff6b57' }; M.forEach((r, j) => [...r].forEach((c, i) => { if (C[c]) box(x + (i - 5.5) * s, y + j * s, s + .5, s + .5, C[c]); })); };
  logo('Pique', 78, 62, '#fff', 16); logo(title, 180, 92, '#ffcf6e', 22);
  // hoja de cuaderno y cartulina con celo
  box(0, TOP, W, H - TOP, '#fbf6ea'); for (let y = TOP + 50; y < H; y += 50) box(0, y, W, 2, 'rgba(120,160,200,.26)');
  const pr = Math.ceil(prizes.length / 2), py = H - 74 - pr * 118, cy = TOP + 44, ch = py - 30 - cy, cx = 46, cw = W - 92;
  box(cx + 14, cy + 18, cw, ch, '#dcc6a0'); box(cx + 7, cy + 9, cw, ch, '#ece0c8'); box(cx, cy, cw, ch, '#fffdf7'); tilt(cx + 130, cy, -.08, () => box(-95, -22, 190, 44, 'rgba(255,226,140,.85)'));
  const P = L.slice(0, 3), order = P.length === 3 ? [P[1], P[0], P[2]] : P, gap = 20, bw = 294, lid = 84, base = cy + ch - 28, x0 = (W - order.length * bw - (order.length - 1) * gap) / 2, room = base - cy - 250;
  order.forEach((p, i) => {
    const h = Math.max(270, room * (p.place === 1 ? 1 : p.place === 2 ? .76 : .58)), x = x0 + i * (bw + gap), y = base - h, m = x + bw / 2;
    box(x, y, bw, h, DARK); box(x + 6, y + 6, bw - 12, h - 12, p.color); g.save(); g.beginPath(); g.rect(x + 6, y + 6, bw - 12, h - 12); g.clip();
    for (let a = y + lid + 48; a < base; a += 48) box(x, a, bw, 5, 'rgba(255,255,255,.16)'); for (let a = x + 54; a < x + bw; a += 48) box(a, y, 5, h, 'rgba(255,255,255,.13)');
    box(x, y, bw, lid, ['#ffc93c', '#d3dce4', '#dd9458'][p.place - 1]); box(x, y + 6, bw, 11, 'rgba(255,255,255,.55)'); box(x, y + lid, bw, 6, DARK); box(x + bw - 26, y, 26, h, 'rgba(50,25,10,.18)'); g.restore();
    text(p.place, m, y + 64, FR, 54, DARK); text(p.score, m, y + lid + 104, FR, 104, DARK); text(p.peces, m, y + lid + 144, NU, 30, DARK);
    tilt(m, y - 52, i % 2 ? -.03 : .03, () => { const w = fit(p.name, FR, 50, bw - 44) + 40; box(-w / 2 + 5, -30, w, 72, 'rgba(90,60,30,.35)'); box(-w / 2, -36, w, 72, p.color); g.fillStyle = DARK; g.fillText(p.name, 0, 16); });
    const cb = lienzoDe(p), an = p.place === 1 ? 150 : 124; if (cb) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cb, m - an / 2, y - 88 - an, an, an); g.imageSmoothingEnabled = false; }
  });
  g.textAlign = 'center';
  prizes.forEach((a, i) => { const x = cx + (prizes.length % 2 && i === prizes.length - 1 ? 250 : (i % 2) * 500), y = py + (i / 2 | 0) * 118 + 14; plate(x, y, 488, 94, '#fff6c9'); tilt(x + 244, y, -.05, () => box(-46, -11, 92, 22, 'rgba(170,215,240,.9)')); text(a.t, x + 244, y + 48, GO, 42, RED, 450); text(`${a.name} · ${a.s}`, x + 244, y + 79, NU, 28, INK, 450); });
  g.textAlign = 'center'; text(url, W / 2, H - 24, FR, 32, INK);
  return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('sin imagen')), 'image/png'));
}
// 'shared' | 'saved' | 'cancel'. file ya preparado: los móviles solo dejan compartir justo después del toque
export async function shareImage(blob, text, url) {
  const file = new File([blob], 'pique-podio.png', { type: 'image/png' }), data = { files: [file], text: `${text} ${url}` };
  if (navigator.canShare?.(data)) { try { await navigator.share(data); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved';
}
