// FINAL DE PARTIDA, el mismo de Sports Roulette. Una secuencia igual para todos: cartel, recuento, clasificación del último al primero, campeón, lo más destacado y botones.
// Va con el reloj de la sala (room.after: segundos desde que acabó), así que todos ven lo mismo a la vez y quien recarga entra por donde va.
import { ranking, tied, awards, resumen } from './rules.js';
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), az = (a, b) => a + Math.random() * (b - a);
const plural = n => `${n} ${n === 1 ? 'pez' : 'peces'}`;
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const CROWN = '<svg class="mini" viewBox="0 0 11 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="#3d2b1f" d="M0 0h3v2h1V1h1V0h1v1h1v1h1V0h3v8H0z"/><path fill="#ffcf6e" d="M1 1h1v2h2V2h1V1h1v1h1v1h2V1h1v6H1z"/><path fill="#ff6b57" d="M5 4h1v1H5z"/><path fill="#fff" d="M2 4h1v1H2zM8 4h1v1H8z"/></svg>';
const FICHA = '<svg class="ficha" viewBox="0 0 12 13" shape-rendering="crispEdges" aria-hidden="true"><path fill="#2a1c12" d="M3 0h6v1h1v5h1v4h-1v3H2v-3H1V6h1V1h1z"/><path fill="#ffd9b8" d="M3 2h6v4H3z"/><path fill="#7a4526" d="M3 1h6v1H3z"/><path fill="#2a1c12" d="M4 3h1v2H4zM7 3h1v2H7z"/><path fill="var(--c)" d="M2 7h8v2H9v1H3V9H2z"/><path fill="#fff" d="M3 11h2v1H3zM7 11h2v1H7z"/></svg>';
export const wins = n => n > 0 ? `<i class="wins" aria-label="${+n} ${n === 1 ? 'victoria' : 'victorias'}">${CROWN}${+n}</i>` : '';

// host(): ¿soy el anfitrión? · otra, sal: qué hacen los botones · sure: pide el segundo toque · postal: la imagen para compartir
export function createFinal({ A, me, host, otra, sal, sure, buzz, postal, comparte, say }) {
  const F = $('v-end'); let v = null;
  const place = (L, p) => 1 + L.filter(q => q.score > p.score).length;
  const titulo = g => g.length > 1 ? `Empate: ${g.map(p => p.name).join(' y ')}` : g[0].id === me() ? '¡Has ganado!' : `¡Gana ${g[0].name}!`;
  function guion(L, g, datos, cuentas) {
    const q = [], $$ = s => [...F.querySelectorAll(s)]; let t = 0;
    const en = (dt, f) => { t += dt; q.push([t, f]); }, ve = (id, si) => $(id).hidden = !si, rueda = (top, ya) => $('fRueda').scrollTo({ top, behavior: ya || quieto ? 'auto' : 'smooth' });
    // mueve solo la lista, lo justo para que se vea (arriba = la pone la primera)
    const baja = (el, arriba, ya) => { const R = $('fRueda'), a = R.getBoundingClientRect(), b = el.getBoundingClientRect(); if (arriba || b.top < a.top + 14) rueda(R.scrollTop + b.top - a.top - (arriba ? 0 : 14), ya); else if (b.bottom > a.bottom - 24) rueda(R.scrollTop + b.bottom - a.bottom + 24, ya); };
    en(0, vivo => { if (vivo) { A.finBaja(total * 1000); A.fin('fin'); buzz([200, 100, 200]); } });
    en(2.7, () => { ve('fFin', false); ve('fCta', true); });
    $$('.fNum').forEach((el, i) => en(i ? .55 : .35, vivo => { el.classList.add('ya'); if (vivo) { A.fin('cuenta', { rate: 1 + i * .09 }); sube(el.querySelector('b'), cuentas[i][0]); } }));
    // clasificación, del último al primero: el pelotón va rápido y los tres primeros, despacio
    en(2.3, () => { ve('fCta', false); ve('fClas', true); baja($$('.sitio').at(-1), false, true); });
    const pel = Math.max(0, L.length - (g.length ? 3 : 0)), paso = pel ? Math.max(.24, Math.min(.5, 2.4 / pel)) : 0; let hechos = 0;
    for (let i = L.length - 1; i >= g.length; i--) {
      const lento = g.length && i < 3, k = hechos++;
      en(k ? lento ? 1.15 : paso : .8, vivo => { const s = $$('.sitio')[i]; s.classList.add('ya', lento ? 'top' : k % 2 ? 'izq' : 'der'); baja(s); if (vivo) { A.fin('puesto', { rate: 2 ** (Math.min(k, 9) / 12) }); if (lento) buzz(40); } });
    }
    if (g.length) {
      en(1.1, vivo => { $$('.sitio').slice(0, g.length).forEach(s => s.classList.add('duda')); rueda(0); $('fTit').textContent = g.length > 1 ? 'Y en lo más alto…' : 'Y gana…'; if (vivo) A.fin('redoble'); });
      en(1.75, vivo => {
        $$('.sitio').slice(0, g.length).forEach(s => { s.classList.remove('duda'); s.classList.add('ya', 'campeon'); }); $('fTit').textContent = titulo(g); $('fTit').classList.add('gana'); F.classList.add('fiesta');
        if (vivo) { A.fin('campeon'); buzz(g.some(p => p.id === me()) ? [80, 50, 80, 50, 80, 50, 400] : 200); confeti(g); }
      });
      en(3.8, () => {});
    } else { en(.9, vivo => { $('fTit').textContent = '¡Nadie ha pescado nada!'; if (vivo) A.fin('igual'); }); en(1.6, () => {}); }
    if (datos.length) {
      en(0, () => { ve('fExtra', true); baja($('fExtra'), true); });
      $$('.dato').forEach((el, i) => en(i ? 1.05 : .55, vivo => { el.classList.add('ya'); baja(el); if (vivo) A.fin('dato', { rate: 2 ** ([0, 2, 4, 7, 9][i] / 12) }); }));
    }
    en(datos.length ? 1.9 : 0, vivo => { v.pie = true; pie(); rueda(0); F.classList.add('done'); if (vivo) A.fin('open'); });
    const total = t; return q;
  }
  function sube(el, n) { if (quieto || !n) return; const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / 700); el.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; f(); }
  function confeti(g) {
    if (quieto) return; const d = document.createElement('div'), col = [...g.map(p => p.color), '#ffcf6e', '#fff4dc', '#9fd38f']; d.className = 'confeti'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = Array.from({ length: 80 }, (_, i) => `<i style="left:${az(-2, 100)}%;background:${col[i % col.length]};--x:${az(-70, 70)}px;--g:${az(360, 1100)}deg;animation-delay:${i < 45 ? az(0, .5) : az(.8, 2.2)}s;animation-duration:${az(1.9, 3.2)}s"></i>`).join('');
    F.append(d); setTimeout(() => d.remove(), 5600);
  }
  function pie() {   // también cuando cambia el anfitrión
    if (!v?.pie) return; const h = `${host() ? '<button class="btn gold big" id="f-otra">Otra partida</button>' : '<p>El anfitrión puede empezar otra.</p>'}<div class="fDos"><button class="btn olive" id="f-foto">Compartir</button><button class="btn warm" id="f-sal">Salir de la sala</button></div>`; $('fPie').hidden = false;
    if (v.h === h) return; v.h = h; $('fPie').innerHTML = h; if ($('f-otra')) $('f-otra').onclick = otra; sure($('f-sal'), sal);
    v.foto ||= postal(v.datos).catch(() => null);   // se dibuja ya: al tocar tiene que estar lista
    $('f-foto').onclick = async () => { const f = await v?.foto; if (!f) return say('No se ha podido crear la imagen'); try { if (await comparte(f) === 'saved') say('Imagen guardada'); } catch { say('No se ha podido crear la imagen'); } };
  }
  const fila = (L, p, g) => `<div class="fila ${p.id === me() ? 'yo' : ''}" style="--c:${p.color}">${g.includes(p) ? FICHA : ''}<span class="pos">${place(L, p)}</span><span class="nom"><b>${esc(p.name)}</b><small>${plural(p.n)}${wins(p.wins)}</small></span><span class="pts">${p.score}</span></div>`;
  function empieza(room) {
    para(); const L = ranking(room), g = tied(room), cuentas = resumen(room);
    const datos = awards(room).map(a => ({ t: a.t, n: L.find(p => p.id === a.id).name, d: a.s }));
    v = { room, t0: performance.now() - (room.after || 0) * 1000, i: 0, pie: false, h: '' };
    v.datos = { L: L.map(p => ({ ...p, place: place(L, p), peces: plural(p.n) })), prizes: awards(room).map(a => { const p = L.find(q => q.id === a.id); return { ...a, name: p.name, color: p.color }; }) };
    F.className = 'view' + (L.length > 6 ? ' muchos' : '');
    F.innerHTML = `<div class="fEsc" id="fFin"><b>¡Se acabó!</b></div>
      <div class="fEsc" id="fCta" hidden><h2>Así ha ido</h2><div class="fNums">${cuentas.map(([n, a, b]) => `<div class="fNum"><b>${n}</b><span>${esc(n === 1 ? a : b)}</span></div>`).join('')}</div></div>
      <div id="fClas" hidden><div class="fCaja"><div id="fRueda"><h2 id="fTit" aria-live="polite">Clasificación</h2>${L.map(p => `<div class="sitio ${g.includes(p) ? 'oro' : ''}" data-n="${place(L, p)}">${fila(L, p, g)}</div>`).join('')}
      ${datos.length ? `<div id="fExtra" hidden><h2>Lo más destacado</h2>${datos.map(d => `<div class="dato"><span><small>${esc(d.t)}</small><b>${esc(d.n)}</b></span><em>${esc(d.d)}</em></div>`).join('')}</div>` : ''}</div><div id="fBar" aria-hidden="true" hidden><i></i></div></div><div id="fPie" hidden></div></div>`;
    $('fRueda').onscroll = barra; alto.disconnect(); alto.observe($('fRueda'));
    v.q = guion(L, g, datos, cuentas); v.reloj = setInterval(paso, 50); paso();
  }
  const alto = new ResizeObserver(() => barra());
  function barra() {   // dónde va y cuánto se ve de la lista
    const R = $('fRueda'), B = $('fBar'); if (!R || !B) return; const h = R.clientHeight, s = R.scrollHeight; B.hidden = s <= h + 1; if (B.hidden) return;
    const a = B.clientHeight, t = Math.max(36, a * h / s); B.firstChild.style.height = `${t}px`; B.firstChild.style.transform = `translateY(${(a - t) * Math.min(1, Math.max(0, R.scrollTop / (s - h)))}px)`;
  }
  function paso() {
    const t = (performance.now() - v.t0) / 1000;
    while (v && v.i < v.q.length && v.q[v.i][0] <= t) { const [cuando, f] = v.q[v.i++], vivo = t - cuando < .8; f(vivo); if (!vivo) F.querySelectorAll('.ya, .ya .fila, #fTit').forEach(e => e.classList.add('tarde')); }   // quien llega tarde lo ve ya puesto
    barra(); if (v && v.i >= v.q.length) clearInterval(v.reloj);
  }
  function para() { if (v) clearInterval(v.reloj); v = null; F.className = 'view'; F.innerHTML = ''; }
  return { empieza, para, pie, adelanta(s) { if (v) { v.t0 -= s * 1000; paso(); } } };   // adelanta: para las pruebas
}
