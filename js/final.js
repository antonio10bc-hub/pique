// FIN DE PARTIDA en cada pantalla: fuera cañas → recuento (todos suben a la vez y el que gana se para el último) → podio.
// Va con el reloj del juego (frame), no con temporizadores: si se empieza otra ronda a medias, basta con stop().
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), $ = i => document.getElementById(i);
const CROWN = '<svg class="crown" viewBox="0 0 11 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="#3d2b1f" d="M0 0h3v2h1V1h1V0h1v1h1v1h1V0h3v8H0z"/><path fill="#ffcf6e" d="M1 1h1v2h2V2h1V1h1v1h1v1h2V1h1v6H1z"/><path fill="#ff6b57" d="M5 4h1v1H5z"/><path fill="#fff" d="M2 4h1v1H2zM8 4h1v1H8z"/></svg>';
const STOP = 2.1, TICKS = 3, REST = .7, RISE = .65;   // segundos: cartel, recuento como mucho, suspense y entre escalón y escalón
const plural = n => `${n} ${n === 1 ? 'pez' : 'peces'}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export function createFinal(sc, A, rank) {
  const box = $('v-end'); let stage = '', t = 0, L = [], me = '', shown = -1, len = 0, up = 0, party = 0, rows = [], clock = 0;
  const top = () => L[0]?.score || 0, place = p => 1 + L.filter(q => q.score > p.score).length;
  const to = s => { stage = box.dataset.s = s; t = 0; };
  function count() {   // en el orden de la sala, para no chivar quién gana
    to('count'); shown = -1; len = top() ? Math.min(TICKS, .8 + top() * .13) : .4; $('win').textContent = 'Recuento';
    $('tally').innerHTML = [...L].sort((a, b) => a.at - b.at).map(p => `<li class="${p.id === me ? 'me' : ''}" style="--c:${p.color}"><i></i><span>${esc(p.name)}</span><b>0</b></li>`).join('');
    rows = [...L].sort((a, b) => a.at - b.at).map((p, i) => ({ p, el: $('tally').children[i], n: 0 }));
  }
  function podium(now) {
    to('podium'); up = 0; party = 0; const first = L.filter(p => p.score === top()), P = L.slice(0, 3), order = P.length === 3 ? [P[1], P[0], P[2]] : P;
    $('win').textContent = !top() ? '¡Nadie ha pescado nada!' : first.length > 1 ? '¡Empate!' : first[0].id === me ? '¡Has ganado!' : `¡Gana ${first[0].name}!`;
    $('podium').innerHTML = order.map(p => { const n = place(p); return `<li class="p${n} ${p.id === me ? 'me' : ''}" data-n="${P.indexOf(p)}" style="--c:${p.color}">${n === 1 && top() ? CROWN : ''}<span>${esc(p.name)}</span><div><em>${n}º</em><b>${p.score}</b><small>${plural(p.n)}</small></div></li>`; }).join('');
    $('rest').innerHTML = L.slice(3).map(p => `<li class="${p.id === me ? 'me' : ''}" style="--c:${p.color}"><em>${place(p)}º</em><span>${esc(p.name)}</span><b>${p.score}</b></li>`).join('');
    if (now) { t = 99; box.classList.add('now'); }
  }
  const last = () => Math.min(3, L.length);
  return {
    get stage() { return stage; }, get lifting() { return stage === 'stop'; },
    play(room, id, live) {   // live: acaba de terminar delante de mí; si no (he recargado), directamente el podio
      L = rank(room).map(p => ({ id: p.id, name: p.name, color: p.color, score: p.score, n: p.n, at: room.players.indexOf(p) })); me = id; box.classList.remove('now', 'done');
      if (live) { to('stop'); $('win').innerHTML = '¡Se acabó<br>el tiempo!'; A.whistle(); } else podium(true);
    },
    stop() { stage = box.dataset.s = ''; sc.lift = 0; box.classList.remove('now', 'done'); },
    skip() { if (stage === 'count' && t > .8) podium(false); },   // con margen: puede venir de tocar sin parar
    frame() {   // reloj propio: el del juego se frena en móviles lentos y el final duraría más en unos que en otros
      const now = performance.now(), dt = Math.min(1.2, (now - clock) / 1000); clock = now;
      if (!stage) return; t += dt;
      if (stage === 'stop') { sc.lift = Math.min(1, Math.max(0, t - .15) / .7); if (t > STOP) count(); return; }
      sc.lift = 0;
      if (stage === 'count') {
        const k = Math.min(1, Math.max(0, t - .5) / len), v = Math.round(top() * k); if (v !== shown) { if (v > 0) A.tally(k); shown = v; }
        for (const r of rows) { const n = Math.min(r.p.score, v); r.el.style.setProperty('--k', top() ? Math.min(r.p.score, top() * k) / top() : 0); if (n !== r.n) r.el.lastChild.textContent = r.n = n; if (k === 1 || (v > r.p.score)) r.el.classList.toggle('out', r.p.score < top()); }
        if (t > .5 + len + REST) podium(false); return;
      }
      const n = Math.min(last(), 1 + Math.floor(t / RISE));   // suben del último al primero
      while (up < n) { const el = $('podium').querySelector(`[data-n="${last() - 1 - up}"]`); el?.classList.add('up'); up++; if (t < 90) up === last() ? A.end() : A.step(up); if (up === last()) { box.classList.add('done'); party = 6; } }
      if (party > 0 && top()) { const was = party; party -= dt; const w = L[0].score === top() ? L.filter(p => p.score === top()) : [L[0]];   // confeti vóxel desde el mar
        if (was === 6 || Math.floor(was * 3) !== Math.floor(party * 3)) for (let i = 0; i < 3; i++) sc.splash((Math.random() * 2 - 1) * sc.halfW * .8, .5, -2 - Math.random() * 10, 9, 9, i ? rgb(w[Math.random() * w.length | 0].color) : [1, .82, .35], .34); }
    },
  };
}
