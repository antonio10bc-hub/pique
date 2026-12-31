// LA MANO que enseña el gesto, la de Sports Roulette. Sale la primera vez que te toca hacer algo, y otra vez si te toca y no haces nada; con «ya», siempre.
// frame(gesto): qué hay que hacer ahora, { k: 'toca' | 'manten' | 'desliza' | 'suelta', id, x, y, dx, dy, fijo?, ya?, t? }, o null. ya: sale en cuanto toca, aunque ya se sepa, y vuelve a los ya segundos sin tocar · t: letrero junto al dedo. hecho(id): ya ha salido bien
const MANO = ['....nn......', '...nwwn.....', '...nwwn.....', '...nwwn.....', '...nwwnnn...', '...nwwnwwnn.', '.nnnwwnwwnwn', 'nwwnwwwwwwwn', 'nwwwwwwwwwwn', '.nwwwwwwwwwn', '..nwwwwwwwwn', '..nwwwwwwwn.', '...nwwwwwwn.', '...nrrrrrrn.', '...nnnnnnnn.'], COL = { n: '#2a1c12', w: '#ffffff', r: '#ff6b57' };
const DURA = { desliza: 1.5, toca: .9, suelta: 1.1, manten: 2.3 }, LADO = 74;
const dibujo = `<svg viewBox="0 0 12 15" shape-rendering="crispEdges" aria-hidden="true">${MANO.map((r, y) => [...r].map((c, x) => c === '.' ? '' : `<path fill="${COL[c]}" d="M${x} ${y}h1.02v1.02h-1.02z"/>`).join('')).join('')}</svg>`;
const suave = u => u * u * (3 - 2 * u), tramo = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
// clave: dónde se apunta lo aprendido · veces: cuántas hay que acertar antes de quitarla (una si no se dice) · espera: segundos parado hasta que vuelve (0: no vuelve)
export function createMano({ clave, veces = {}, espera = {} }) {
  let sabe = new Set(); try { sabe = new Set(JSON.parse(localStorage.getItem(clave)) || []); } catch {}
  const va = {}, e = document.createElement('div'); e.className = 'sr-mano'; e.innerHTML = `<i></i><u></u>${dibujo}<b></b>`; const [ras, aro, dedo, rot] = e.children; let t = 0, ult = 0, desde = 0, abajo = false, k0 = '', ve = 0;
  return { e, get visible() { return ve > .5; },
    empieza() { ult = desde = performance.now() / 1000; abajo = false; k0 = ''; ve = 0; e.style.opacity = 0; },
    toca(baja) { ult = performance.now() / 1000; abajo = baja; },
    hecho(c) { if (sabe.has(c) || (va[c] = (va[c] || 0) + 1) < (veces[c] || 1)) return; sabe.add(c); try { localStorage.setItem(clave, JSON.stringify([...sabe])); } catch {} },
    frame(g, dt) {
      const n = performance.now() / 1000, c = g ? g.id : ''; if (c !== k0) { k0 = c; t = 0; desde = n; }
      const quiero = !!g && (g.k === 'suelta' || !abajo) && (g.ya !== undefined ? g.k === 'suelta' || ult <= desde || n - ult > g.ya : !sabe.has(c) || espera[c] !== 0 && n - Math.max(ult, desde) > (espera[c] || 4)); if (g && rot.textContent !== (g.t || '')) rot.textContent = g.t || ''; if (!quiero && ve < .02) { if (e.style.opacity !== '0') e.style.opacity = 0; t = 0; return false; }
      ve += ((quiero ? 1 : 0) - ve) * Math.min(1, dt * (quiero ? 9 : 16)); e.style.opacity = ve.toFixed(2); if (!g) return quiero; t += dt; const p = t / DURA[g.k] % 1;
      const sube = g.k === 'suelta', toca = sube || g.k === 'toca', a = sube ? 0 : toca ? .3 : .16, b = sube ? .4 : toca ? .55 : .86, m = suave(tramo(p, a + .08, b - (g.k === 'manten' ? .22 : .08))), en = p >= a && p < b, dx = toca ? 0 : g.dx || 0, dy = toca ? 0 : g.dy || 0, y0 = g.fijo ? g.y : Math.min(g.y, innerHeight - 160 - Math.max(0, dy)), x = g.x + dx * m, y = y0 + dy * m, alza = en ? 0 : Math.min(1, Math.min(Math.abs(p - a), Math.abs(p - b)) * 7) * (sube ? 2.4 : 1), L = Math.hypot(dx, dy) * m;
      dedo.style.transform = `translate(${x - LADO * .41}px,${y - 4 + alza * 16}px) scale(${en ? .9 : 1})`; const o = p > b ? tramo(p, b, b + .16) : en ? .35 : 0; aro.style.transform = `translate(${x}px,${y}px) scale(${en ? .8 : .8 + o * 1.3})`; aro.style.opacity = en ? 1 : p > b ? 1 - o : 0;
      rot.style.transform = `translate(${Math.max(95, Math.min(innerWidth - 95, x))}px,${y - 74}px) translateX(-50%)`; ras.style.transform = `translate(${g.x}px,${y0}px) rotate(${Math.atan2(dy, dx)}rad) scaleX(${(L / 100).toFixed(3)})`; ras.style.opacity = L > 4 && p < b + .1 ? .85 : 0; return quiero;
    } };
}
