// PIQUE: une salas, pesca, sabotajes y pantallas.
import { createScene } from './scene.js';
import { createFishing } from './fishing.js';
import { createSabotage } from './sabotage.js';
import * as Room from './room.js';
import * as R from './rules.js';
import { createEvents } from './events.js';
import { guide, choose, PASS, note, streak, HELP, STAGE, WHAT, MANO } from './texts.js';
import { cara, DICE, HACE } from './caras.js';
import { V } from './version.js';
import { A } from './audio.js';
import { createFinal, wins } from './final.js';
import { podiumImage, shareImage } from './compartir.js';
import { createHelp } from './ayuda.js';
import { createEditor } from './editor.js';
import { createMano } from './mano.js';
import { cab, marca, rico } from './cabeza.js';
const $ = i => document.getElementById(i), S = Room.S, Q = new URLSearchParams(location.search), body = document.body;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), say = (() => { let t; return m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(t); t = setTimeout(() => $('toast').classList.remove('on'), 3200); }; })();
const buzz = p => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(p); };
const pop = (big, sub = '', x = innerWidth / 2, y = innerHeight * .34) => { const d = document.createElement('div'); d.innerHTML = `${rico(big)}<small>${rico(sub)}</small>`; d.style.left = Math.max(90, Math.min(innerWidth - 90, x)) + 'px'; d.style.top = y + 'px'; for (const o of [...$('pop').children]) if (!o.classList.contains('face') && Math.abs(parseFloat(o.style.top) - y) < 90) o.remove(); $('pop').append(d); setTimeout(() => d.remove(), 1200); };

const sc = createScene($('c'));
let ammo = null, view = 'home', phase = '', secs = -1;
const fish = createFishing(sc, {
  cast: () => A.cast(), plop: () => A.plop(), bite: () => { A.bite(); buzz(60); }, hook: () => { A.hook(); }, early: () => pop('¡Antes de tiempo!', 'espera a que se hunda'), miss: () => { Room.act.miss(); A.miss(); pop('Se ha ido', 'toca en cuanto se hunda'); }, holding: () => !!ammo, aside: () => ev.duel || !!ev.globo, pull: p => p && A.strain(), mood: () => S.room ? R.mood(S.room, S.id) : {}, snap: () => { Room.act.snap(); A.snap(); pop('¡Se ha roto el sedal!', 'suelta cuando tire'); },
  land(k) { const c = R.CATCH[k], y = innerHeight * (innerHeight < 480 ? .5 : .14), pts = R.worth(S.room, S.id, k), run = (Room.mine()?.run || 0) + 1; Room.act.land(k); sab.landed(); if (c.sab) { ammo = k; A.sab(); pop('¡' + c.name + '!', '¡para fastidiar a otro!', undefined, y); drawAmmo(); } else { c.all ? A.sab() : A.land(c.pts); pop(c.pts ? '+' + pts : '¡' + c.name + '!', c.all || c.name + (R.bonus(run) ? `, racha de ${run}` : ''), undefined, y); } },
});
const sab = createSabotage(sc, { fishing: fish, A, gull: (n, ok) => Room.act.gull(n, ok), score: () => Room.mine()?.score || 0, saved: (t, s) => { A.ring(); pop(t, s); } });
const ev = createEvents(sc, { S, A, fishing: fish, sab, send: Room.act.taps, pop });
const fin = createFinal({ A, me: () => S.id, host: () => S.host, otra: () => { A.hook(); Room.act.lobby(); }, sal: () => quit(), sure: (b, f) => sure(b, f), buzz, say,
  postal: d => podiumImage({ ...d, mar: sc.photo(), url: location.host }), comparte: img => shareImage(img, '¡Mira cómo ha quedado la pesca en Pique!', location.origin) });
const feed = (t, bad) => { const li = document.createElement('li'); li.innerHTML = rico(t); if (bad) li.className = 'mine'; $('feed').prepend(li); while ($('feed').children.length > 3) $('feed').lastChild.remove(); setTimeout(() => li.remove(), 4200); };
const de = id => { const p = S.room?.players.find(q => q.id === id); return p ? marca(p) : 'Alguien'; };   // un nombre con su cabeza, para rico()
let panel = '';
function fire(to) { if (ev.globo) return Room.act.pass(to); if (!ammo) return; const c = R.CATCH[ammo]; Room.act.attack(to); A.cast(); pop('¡Enviado!', `${c.you} ${de(to)}`); ammo = null; drawAmmo(); }
function drawAmmo() {   // a quién: el sabotaje que has pescado o, si lo tienes encima, el pez globo. Solo se rehace si cambia, para no comerse un toque
  const g = ev.globo, on = !!S.room && !ev.duel && !ev.chest && (g || ammo), { all: L, free } = on ? R.targets(S.room, S.id) : { all: [], free: [] }, busy = p => g ? R.isBusy(S.room, p.id) : !free.includes(p), tx = on && (g ? PASS : choose(ammo)), key = on ? [g ? g.id : ammo, ...L.map(p => p.id + p.score + busy(p))].join() : ''; if (key === panel) return; panel = key;
  $('ammo').hidden = !on; if (!on) return; $('ammo').classList.toggle('hot', !!g); $('ammo').classList.toggle('many', L.length > 6); $('ammo-t').textContent = tx.t; $('ammo-s').textContent = tx.s;
  $('ammo-l').innerHTML = L.map(p => `<button class="btn who" data-to="${esc(p.id)}" style="--c:${p.color}" ${busy(p) ? 'disabled' : ''}><i>${cab(p)}</i><span>${esc(p.name)}</span>${!g && busy(p) ? '<em>A salvo</em>' : `<b>${p.score}</b>`}</button>`).join('');
}
// caritas: al recibir un sabotaje puedes contestar una vez, durante unos segundos
let reply = 0; const answer = id => { if (!S.room.players.some(p => p.id === id)) return; $('caras-t').innerHTML = `Contesta a ${rico(de(id))}`; reply = 7; };
$('caras-l').innerHTML = DICE.map((t, i) => `<button data-e="${i}" aria-label="${t}">${cara(i)}</button>`).join('');
$('caras-l').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b && reply > 0) { reply = 0; A.hook(); Room.act.react(+b.dataset.e); } });
$('ammo-l').addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) fire(b.dataset.to); });

// ---------- pantallas ----------
let count = 0, boardKey = '';
const waiting = t => { editor.cierra(false); listKey = $('list').innerHTML = $('durs').innerHTML = ''; $('sab-b').disabled = true; $('count').textContent = '…'; $('bot').hidden = true; $('start').disabled = true; $('start').textContent = t; count = 0; };
function show(v) { view = v; body.dataset.v = v; refresh(); despierta(); }
// PANTALLA ENCENDIDA mientras estás en una sala. El sistema la suelta al salir de la página: al volver se pide otra vez
let vela = null, pide = false;
async function despierta() {
  if (view === 'home') { vela?.release().catch(() => {}); vela = null; return; } if (vela || pide || document.hidden || !navigator.wakeLock) return; pide = true;
  try { const w = await navigator.wakeLock.request('screen'); w.addEventListener('release', () => { if (vela === w) vela = null; }); vela = w; if (view === 'home') despierta(); } catch {} pide = false;   // sin batería o sin permiso: se queda como siempre
}
const chips = (el, list, val, key, txt = x => x) => el.innerHTML = list.map(x => `<button class="chip ${x === val ? 'on' : ''}" data-k="${key}" data-x="${x}" ${S.host ? '' : 'disabled'}>${txt(x)}</button>`).join('');
const LAPIZ = '<svg class="lapiz" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>';
// jugadores: tocando tu fila cambias tu personaje. Hasta que lo abres una vez, un aviso te lo dice
const VISTO = 'pique.personaje'; let visto = false; try { visto = !!localStorage.getItem(VISTO); } catch {}
const row = p => { const n = `${cab(p)}<span>${esc(p.name)}</span>`, yo = p.id === S.id; return `<li class="player-row ${yo ? 'yo' : ''} ${yo && !visto ? 'nuevo' : ''} ${p.on || p.bot ? '' : 'off'}" style="--c:${p.color}">${yo ? `<button class="yo-b" aria-label="Cambiar tu personaje, ${esc(p.name)}">${n}${LAPIZ}</button>${visto ? '' : '<b class="pista" aria-hidden="true">¡Toca y cámbiate!</b>'}` : n}${wins(p.wins)}${p.id === S.hostId ? '<em class="tag">Anfitrión</em>' : p.bot ? '<em class="tag">Bot</em>' : p.on ? '' : '<em class="tag">Sin red</em>'}${S.host && !yo ? `<button class="rm" data-rm="${esc(p.id)}" aria-label="Quitar a ${esc(p.name)}">✕</button>` : ''}</li>`; };
let listKey = ''; const drawList = r => { const h = r.players.map(row).join(''); if (h !== listKey) $('list').innerHTML = listKey = h; };   // si no cambia nada no se toca, para no cortar un toque
const editor = createEditor($('pj'), {
  COLORS: R.COLORS, mine: Room.mine, room: () => S.room, look: Room.act.look, snd: k => k === 'abre' ? A.hook() : A.tick(), onClose: () => setTimeout(refresh, 400),
  name: v => { const n = R.cleanName(v); $('name').value = n; try { localStorage.setItem('pique.name', n); } catch {} Room.act.name(n); },
});
const edit = () => { if (phase !== 'lobby' || !Room.mine()) return; visto = true; try { localStorage.setItem(VISTO, 1); } catch {} drawList(S.room); editor.abre(); };
// SABOTAJES de la sala: una barra con la foto de cada uno (apagados, casi transparentes). Al abrirla se elige cuántos salen y cuáles. Los ve cualquiera y los cambia el anfitrión
const foto = k => `<img data-foto="${k}" alt="">`, SOLOS = R.ELEGIBLES.filter(k => R.CATCH[k].sab), TODOS = R.ELEGIBLES.filter(k => R.CATCH[k].all);
const sabRow = k => `<button class="sab" data-usa="${k}">${foto(k)}<span><b>${R.CATCH[k].name}</b><small>${WHAT[k]}</small></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="si" d="M4 13l5.5 5.5L20 6"/><path class="no" d="M6 6l12 12M18 6L6 18"/></svg></button>`;
$('sab-b').innerHTML = R.ELEGIBLES.map(k => `<i data-usa="${k}">${foto(k)}</i>`).join('') + LAPIZ;
$('s-list').innerHTML = `<h3>A quien elijas</h3>${SOLOS.map(sabRow).join('')}<h3>Para toda la sala</h3>${TODOS.map(sabRow).join('')}`;
$('sabs').innerHTML = Object.keys(R.SABF).map(x => `<button class="chip" data-x="${x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('');
let fotos = false; function ponFotos() { if (fotos) return; fotos = true; try { const F = sc.fotos(R.ELEGIBLES); for (const i of document.querySelectorAll('[data-foto]')) i.src = F[i.dataset.foto]; } catch (e) { console.warn('Sin fotos:', e); } }
function drawSabs(r) {
  ponFotos(); $('sab-b').disabled = false; $('sab-b').classList.toggle('ve', !S.host); $('sab-b').setAttribute('aria-label', `${S.host ? 'Cambiar' : 'Ver'} los sabotajes: ${r.sab}, ${r.usa.length} de ${R.ELEGIBLES.length} activados`);
  for (const e of document.querySelectorAll('[data-usa]')) { const on = r.usa.includes(e.dataset.usa); e.classList.toggle('off', !on); if (e.matches('button')) { e.setAttribute('aria-pressed', on); e.disabled = !S.host; } }
  for (const b of $('sabs').children) { const on = b.dataset.x === r.sab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = !S.host; } $('s-nota').hidden = S.host;
}
function sabo(on) { $('sabo').hidden = !on; if (on) { $('s-list').parentElement.scrollTop = 0; $('s-x').focus({ preventScroll: true }); } }
$('sab-b').onclick = () => { A.tick(); sabo(true); }; $('s-x').onclick = () => { sabo(false); $('sab-b').focus(); }; $('sabo').onclick = e => { if (e.target === $('sabo')) sabo(false); }; addEventListener('keydown', e => { if (e.key === 'Escape') sabo(false); });
$('sabs').onclick = e => { const b = e.target.closest('[data-x]'); if (b && S.host) { A.tick(); Room.act.set('sab', b.dataset.x); } };
$('s-list').onclick = e => { const k = e.target.closest('[data-usa]')?.dataset.usa; if (!k || !S.host) return; A.tick(); Room.act.set('usa', R.ELEGIBLES.filter(x => S.room.usa.includes(x) !== (x === k))); };
function render(r) {
  const me = Room.mine(), seated = r.players.filter(p => p.on || p.bot);
  if (r.phase !== phase) { const was = phase; phase = r.phase; onPhase(was); }
  if (r.phase === 'lobby') {
    $('code').textContent = S.code; $('count').textContent = r.players.length;
    drawList(r); editor.pinta();
    chips($('durs'), R.DURS, r.dur, 'dur', x => x + ' s'); drawSabs(r);
    $('bot').hidden = !S.host || r.players.length >= R.MAX; const few = seated.length < R.MIN; $('start').disabled = !S.host || few; $('start').textContent = !S.host ? 'Espera al anfitrión' : few ? 'Falta otro jugador' : '¡A jugar!';
    if (r.players.length > count) $('list').scrollTop = 1e4; count = r.players.length;   // que se vea al que acaba de entrar
  }
  if (me) sc.rod(me.color); sc.sea(r.sea);
  const bh = R.ranking(r).filter((p, i, L) => L.length <= 10 || i < 8 || p.id === S.id).map(p => `<li class="${p.id === S.id ? 'me' : ''} ${p.on || p.bot ? '' : 'off'}" style="--c:${p.color}">${cab(p)}<span>${esc(p.name)}</span>${wins(p.wins)}<b>${p.score}</b></li>`).join(''); if (bh !== boardKey) $('board').innerHTML = boardKey = bh;
  drawGame();
  if (r.phase === 'end') fin.pie();
}
function onPhase(was) {
  if (phase !== 'play') body.dataset.mode = ''; reply = 0; game(false); if (phase !== 'lobby') { editor.cierra(); sabo(false); } mano.empieza();
  if (phase !== 'end') fin.para();
  if (phase === 'lobby') { show('lobby'); fish.clear(); sab.clear(); ev.clear(); ammo = null; drawAmmo(); }
  if (phase === 'count' || phase === 'play') { settings(false); help.close(); show('play'); secs = -1; if (phase === 'count' || was !== 'count') { sab.clear(); ev.clear(); ammo = null; drawAmmo(); fish.begin(S.room.sab, S.room.players.length, S.room.usa); if (phase === 'play') pop('¡A pescar!'); $('mode').textContent = ''; mode = ''; } }
  if (phase === 'end') { const live = was === 'play' && view === 'play', b = sc.bob.position; if (live && sc.lineTo) sc.splash(b.x, .4, b.z, 16, 5);   // fuera cañas: lo que hubiera a medias se pierde
    settings(false); ev.clear(); sab.clear(); fish.clear(); ammo = null; drawAmmo(); $('pop').innerHTML = $('feed').innerHTML = ''; show('end'); fin.empieza(S.room); }
  A.play(phase); if (phase === 'play' && was === 'count') A.count(0);
}
Room.init({
  state: render, note: say, out: m => { phase = ''; goHome(); say(m); }, slow: () => say('El anfitrión no contesta. ¿Está bien el código?'),
  old: () => update(true),
  net: st => { $('net').textContent = st === 'connected' ? '' : 'Conectando…'; },
  fx(f) {
    const n = de;
    if (f.react !== undefined) { if (f.to === S.id) { A.face(f.react); const d = document.createElement('div'); d.className = 'face'; d.innerHTML = `${cara(f.react)}<small>${rico(n(f.from))} ${HACE[f.react]}</small>`; d.style.cssText = `left:${innerWidth / 2}px;top:${innerHeight * .46}px`; $('pop').append(d); setTimeout(() => d.remove(), 1900); } return; }
    const c = R.CATCH[f.k], P = c.prize;
    if (f.grab) { const me = f.to === S.id, my = f.from === S.id; feed(f.saved ? me ? `Espantas la gaviota de ${n(f.from)}` : `${n(f.to)} espanta ${my ? 'tu gaviota' : `la gaviota de ${n(f.from)}`}` : f.got ? `La gaviota ${me ? 'te' : 'le'} roba ${f.got}${me ? '' : ` a ${n(f.to)}`}` : 'La gaviota vuelve sin nada', me && !f.saved);
      if (me) f.saved ? pop('¡Fuera!', 'no te ha robado nada') : pop(f.got ? '−' + f.got : '¡Uf!', f.got ? '¡te ha robado!' : 'no tenías puntos que robar'); else if (my && f.got) pop('+' + f.got, 'tu gaviota ha robado', undefined, innerHeight * .2); return; }
    if (f.end) { ev.end(f); const w = f.win === S.id ? 'Tú' : n(f.win), me = f.win === S.id; feed({
      anzuelo: f.win ? f.lose === S.id ? `${w} te gana el tirón` : `${w} ${me ? 'le ganas' : 'le gana'} el tirón a ${n(f.lose)}` : 'El tirón acaba en empate', globo: f.lose === S.id ? `Te ha explotado el pez globo (−${f.got})` : `¡PUM! Le explota a ${n(f.lose)} (−${f.got})`,
      botella: f.win ? `${w} ${me ? 'cumples' : 'cumple'} el reto (+${P})` : 'Nadie ha cumplido el reto', cofre: f.win ? `${w} ${me ? 'abres' : 'abre'} el cofre (+${P})` : 'El cofre se hunde' }[f.k], f.lose === S.id); return; }
    feed(f.to === S.id ? `${n(f.from)} ${c.verb}` : f.from === S.id ? `Tú ${c.you} ${n(f.to)}` : `${n(f.from)} ${c.sab} ${n(f.to)}`, f.to === S.id);
    if (f.to === S.id) { if (!c.ev) sab.hit(f.k, f.n); answer(f.from); pop('¡' + c.name + '!', `${n(f.from)} ${c.verb}`); buzz([80, 40, 80]); }
  },
});
// VERSIÓN: si hay otra más nueva publicada, se recarga solo (nunca en plena ronda) y vuelve a su sala. Si el viejo es el otro, se avisa.
let stale = false, asking = false, asked = -1e4;
async function update(odd) {
  if (stale || asking || performance.now() - asked < 8000) return; asking = true; asked = performance.now();
  try { const t = await (await fetch('./js/version.js', { cache: 'no-store' })).text(), n = /'(\w+)'/.exec(t)?.[1]; if (n && n !== V && sessionStorage.getItem('pique.upd') !== n) { stale = n; refresh(); } else if (odd && !S.host && !S.ok) say('El anfitrión tiene una versión antigua: que recargue la página'); } catch {} asking = false;
}
function refresh() { if (stale && (view === 'home' ? !$('name').matches(':focus') : view === 'lobby' && !editor.abierto && $('sabo').hidden)) { sessionStorage.setItem('pique.upd', stale); stale = false; location.reload(); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { update(); despierta(); } }); $('name').addEventListener('blur', () => setTimeout(refresh, 400));
function goHome() { editor.cierra(false); sabo(false); settings(false); game(false); fin.para(); ev.clear(); fish.clear(); sab.clear(); ammo = null; drawAmmo(); show('home'); sc.sea('dia'); A.play(''); }

// ---------- botones ----------
const nameOf = () => { const n = R.cleanName($('name').value); try { localStorage.setItem('pique.name', n); } catch {} return n; };
let invite = ''; const invited = c => { invite = c; $('v-home').classList.toggle('inv', !!c); $('name-t').textContent = c ? `Te invitan a la sala ${c}. Escribe tu nombre` : 'Escribe tu nombre'; $('create').textContent = c ? 'Entrar en la sala' : 'Crear sala'; $('own').hidden = !c; };   // con un enlace de sala, el botón grande es entrar
$('own').onclick = () => { $('incode').value = ''; invited(''); };
$('create').onclick = () => { if (invite) return $('join').requestSubmit();  A.start(); A.hook(); phase = ''; Room.create(nameOf()); };
$('join').onsubmit = e => { e.preventDefault(); A.start(); const c = R.cleanCode($('incode').value); if (c.length !== 5) return say('El código tiene 5 letras o números'); phase = ''; $('code').textContent = c; waiting('Buscando la sala…'); show('lobby'); Room.enter(nameOf(), c); };
$('incode').oninput = e => { e.target.value = R.cleanCode(e.target.value); };
$('start').onclick = () => { A.hook(); Room.act.start(); }; $('bot').onclick = () => { A.plop(); Room.act.bot(); };
$('v-lobby').addEventListener('click', e => { const c = e.target.closest('.chip[data-k]'), rm = e.target.closest('[data-rm]'); if (c) { A.tick(); Room.act.set(c.dataset.k, c.dataset.k === 'dur' ? +c.dataset.x : c.dataset.x); } if (rm) Room.act.kick(rm.dataset.rm); const yo = e.target.closest('.yo'); if (yo) edit(); });
const quit = () => { Room.quit(); phase = ''; goHome(); };
for (const b of document.querySelectorAll('[data-quit]')) b.onclick = quit;
const link = () => { const u = new URL(location.pathname, location.origin); u.searchParams.set('sala', S.code); return u.href; };
$('mesa').onclick = $('share').onclick = async () => { const text = `¡Ven a pescar a Pique! Sala ${S.code}`; try { if (navigator.share) return await navigator.share({ title: 'Pique', text, url: link() }); await navigator.clipboard.writeText(link()); say('Enlace copiado'); } catch (e) { if (e?.name !== 'AbortError') say(link()); } };
const sndText = () => { for (const k of ['mus', 'snd']) { $(k).checked = A[k]; $('game').querySelector(`[data-snd=${k}]`).checked = A[k]; } }, mute = () => { A.start(); A.toggle(); sndText(); say(A.on ? 'Con música y sonidos' : 'Todo en silencio'); }; sndText();
for (const k of ['mus', 'snd']) for (const c of [$(k), $('game').querySelector(`[data-snd=${k}]`)]) c.onchange = e => { A.start(); A.set(k, e.target.checked); sndText(); if (k === 'snd') A.plop(); };   // al activar los sonidos suena uno de muestra
function settings(on) { $('settings').hidden = !on; $('leave').hidden = view !== 'lobby'; if (on) $('set-x').focus(); }
$('b-set').onclick = () => settings(true); $('set-x').onclick = () => { settings(false); $('b-set').focus(); }; $('settings').onclick = e => { if (e.target === $('settings')) settings(false); }; addEventListener('keydown', e => { if (e.key === 'Escape') settings(false); });
// ajustes en plena partida, como en Maleza: sonido, jugadores, invitar y salir. La partida sigue detrás
let gKey = '', qrOf = ''; const sure = (b, f) => { const t = b.textContent; let q; b.onclick = () => { clearTimeout(q); const off = () => { b.classList.remove('sure'); b.textContent = t; }; if (b.classList.contains('sure')) { off(); return f(); } b.classList.add('sure'); b.textContent = '¿Seguro? Toca otra vez'; q = setTimeout(off, 3500); }; };
function game(on) { if (on === !$('game').hidden) return; $('game').hidden = !on; gKey = ''; if (!on) return; fish.release(); $('game').querySelector('.game-in').scrollTop = 0; $('g-end').hidden = !S.host; $('g-code').textContent = S.code; $('g-copy').textContent = 'Copiar enlace'; drawGame(); drawQr(); $('g-x').focus({ preventScroll: true }); }
function drawGame() {
  if ($('game').hidden || !S.room) return; $('g-end').hidden = !S.host;
  const h = S.room.players.map(p => `<li class="${p.id === S.id ? 'me' : ''} ${p.on || p.bot ? '' : 'off'}" style="--c:${p.color}">${cab(p)}<span><b>${esc(p.name)}${p.id === S.id ? ' (tú)' : ''}</b><small>${p.id === S.hostId ? 'Anfitrión' : p.bot ? 'Bot' : p.on ? 'Jugando' : 'Sin red'}</small></span>${S.host && p.id !== S.id ? `<button class="btn warm" data-out="${esc(p.id)}" aria-label="Sacar a ${esc(p.name)}">Sacar</button>` : ''}</li>`).join('');
  if (h !== gKey) $('g-list').innerHTML = gKey = h;
}
function drawQr() {
  if (qrOf === S.code) return; if (!window.qrcode) { if (drawQr.asked) return; drawQr.asked = true; const s = document.createElement('script'); s.src = 'vendor/qrcode-2.0.4.js'; s.onload = drawQr; s.onerror = () => { drawQr.asked = false; s.remove(); }; document.head.append(s); return; }
  if (!S.code) return; const q = window.qrcode(0, 'M'); q.addData(link()); q.make(); $('g-qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); qrOf = S.code;
}
$('b-game').onclick = () => { A.tick(); game(true); }; $('g-x').onclick = () => game(false); $('game').onclick = e => { if (e.target === $('game')) game(false); }; addEventListener('keydown', e => { if (e.key === 'Escape') game(false); });
$('g-list').onclick = e => { const b = e.target.closest('[data-out]'); if (!b) return; if (b.classList.contains('sure')) return Room.act.kick(b.dataset.out); b.classList.add('sure'); b.textContent = '¿Seguro?'; setTimeout(() => { b.classList.remove('sure'); b.textContent = 'Sacar'; }, 3000); };
$('g-copy').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('g-copy').textContent = 'Enlace copiado'; } catch { say(link()); } };
sure($('g-end'), () => Room.act.finish()); sure($('g-quit'), quit);
const help = createHelp($('info'), HELP, { onOpen: () => A.hook(), onStep: () => A.tick() }); $('b-info').onclick = () => { A.start(); help.open(); };
{ const l = $('sobremesa'), s = l.firstElementChild, t = s.textContent; let q; const off = () => { delete l.dataset.armed; s.textContent = t; };   // sale del juego: pide un segundo toque, como en Cubilete y El Caballero
  l.onclick = e => { clearTimeout(q); if (l.dataset.armed) { q = setTimeout(off, 300); return; } e.preventDefault(); l.dataset.armed = 1; s.textContent = '¿Salir? Toca otra vez'; q = setTimeout(off, 3500); }; }
addEventListener('storage', e => { if (e.key === 'pique.snd' || e.key === 'pique.mus') { A.sync(); sndText(); } });   // el silencio vale para todas las ventanas abiertas
addEventListener('pointerdown', () => A.start()); document.addEventListener('visibilitychange', () => A.hold(document.hidden));

// ---------- mano ----------
// la mano que enseña el gesto: sale siempre que haya algo que hacer y no lo estés haciendo. Si lo que toca es esperar (el pez viene o está tirando), no sale: tocar sería un error
const mano = createMano({ clave: 'pique.gestos' }); $('v-play').append(mano.e);
let gesto = null, presa = null;
function queHacer() {
  if (phase !== 'play' || !$('game').hidden) return null; const w = innerWidth, h = innerHeight, gest = (k, id, p, ya = .9) => ({ k, id, x: Math.max(40, Math.min(w - 40, p[0])), y: p[1], ya, t: MANO[id] }), toca = (id, p) => gest('toca', id, p);
  const boton = (id, q) => { const b = document.querySelector(q)?.getBoundingClientRect(); return b?.width ? { ...toca(id, [b.x + b.width * .6, b.y + b.height * .35]), fijo: true } : null; };
  if (ev.duel) return toca('duelo', [w / 2, h * .5]); if (ev.chest) return ev.chest === 'end' ? null : toca('cofre', ev.target || [w / 2, h * .55]);
  const quien = () => boton(ev.globo ? 'globo' : 'manda', '#ammo-l [data-to]:not(:disabled)'), g = ev.globo && quien(); if (g) return g;
  if (sab.stop) return sab.now === 'hielo' ? toca('hielo', [w / 2, h * .5]) : sab.broke ? toca('cana', [w / 2, h * .55]) : null;
  const libre = !['bite', 'fight'].includes(fish.st), d = libre && sab.target; if (d && sab.now === 'gaviota') return toca('gaviota', d); if (ammo) return quien(); if (d && !fish.coming) return toca(sab.now, d);
  const b = sc.bob.position, en = () => sc.toScreen(b.x, b.y, b.z);
  if (fish.st === 'bite') return gest('manten', 'pica', en(), .3); if (fish.st === 'fight') { const p = h < 480 ? [w * .22, h * .4] : en(); return !fish.pull ? gest('manten', 'recoge', p, .3) : fish.hold ? gest('suelta', 'suelta', p, 0) : null; }
  if (fish.st === 'wait' && !fish.coming && !$('caras').hidden) return boton('caras', '#caras-l button');
  if (fish.st !== 'idle') return null; if (!fish.F.includes(presa) || presa.s !== 'swim') presa = fish.F.find(f => f.s === 'swim' && f.al > .5 && f.life > 2); if (!presa) return toca('lanza', [w / 2, h * .5]);
  return toca('lanza', sc.toScreen(presa.x + Math.sin(presa.a) * 1.6, 0, presa.z + Math.cos(presa.a) * 1.6));
}
const press = (x, y) => { mano.toca(true); if (phase !== 'play' || ev.press(x, y)) return; if (sab.stop) { if (sab.now === 'hielo') fish.release(); sab.tap(x, y); return; } if (!sab.tap(x, y)) fish.down(x, y); };
$('c').addEventListener('pointerdown', e => { e.preventDefault(); press(e.clientX, e.clientY); }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { fish.release(); mano.toca(false); }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input')) mute();   // M: silencio total, menos al escribir
  if (e.code === 'Space' && view === 'play' && !e.repeat && $('game').hidden) { e.preventDefault(); press(innerWidth / 2, innerHeight * .5); } }); addEventListener('keyup', e => { if (e.code === 'Space') { fish.release(); mano.toca(false); } });

let hudKey = '', evKey = ''; const bar = (el, k) => { el.style.transform = `scaleX(${k})`; };
function hud() { const e = ev.info, q = ev.reto; const c = ev.chest, open = c && c !== 'end'; $('chest').hidden = !open; if (open) { if ($('ch-n').textContent !== '' + c.left) $('ch-n').textContent = c.left; $('ch-l').textContent = c.left === 1 ? 'toque para abrirlo' : 'toques para abrirlo'; $('ch-s').textContent = `Se hunde en ${c.time} s`; bar($('ch-b'), c.k); $('chest').classList.toggle('last', c.left <= 10); }
  $('ev').hidden = !e; $('reto').hidden = !q || !!c; if (e) { if (evKey !== e.t) $('ev-t').innerHTML = rico(evKey = e.t); $('ev-b').parentNode.hidden = !e.k; bar($('ev-b'), e.k); $('ev-b').style.background = e.c; $('ev-r').style.background = e.b || 'transparent'; } if (q) { if (hudKey !== q.t) $('reto-t').textContent = hudKey = q.t; bar($('reto-b'), q.k); } }
let hintKey = '', mode = '', tam = '';
let last = performance.now(), T = 0;
function frame(dt) {
  T += dt; sc.menu += ((view === 'play' ? 0 : 1) - sc.menu) * Math.min(1, dt * 5); const r = S.room;
  if (view === 'play' && r) {
    ev.sync(); if (!ev.duel && !ev.chest) sab.step(dt); if (phase === 'play' && !ev.chest) sab.now === 'hielo' && !ev.duel ? fish.show(dt, T) : fish.step(dt, T); if (ammo && !R.ranking(r).some(p => p.id !== S.id && (p.on || p.bot))) ammo = null; ev.frame(dt, T); drawAmmo(); hud();
    const s = Math.ceil(r.left); if (s !== secs) { secs = s; $('time').textContent = phase === 'count' ? '' : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('time').classList.toggle('hurry', phase === 'play' && s <= 10); if (phase === 'count') { $('big').textContent = s > 3 ? '' : s; if (s <= 3) A.count(s); } else { $('big').textContent = ''; if (s <= 10 && phase === 'play') A.hurry(s); } }
    const md = R.stage(r); if (md !== mode) { const was = mode; mode = md; $('mode').textContent = STAGE[md] || ''; body.dataset.mode = md; if (md === 'fiebre') { A.fever(); buzz([60, 40, 60, 40, 120]); pop('PUNTOS DOBLES', 'y muchos más peces'); } else if (was === 'calma' && phase === 'play' && r.usa.some(k => R.CATCH[k].sab)) pop('¡Ojo!', 'ya hay sabotajes en el agua'); }
    const st = fish.st, now = ev.duel || ev.chest ? null : sab.now, [t, sub, cls = ''] = guide({ phase, sea: R.MARES[r.sea], chest: ev.chest, sab: now, cut: sab.broke, duel: ev.duel, held: !!ammo, globo: !!ev.globo, st, pull: fish.pull, hold: fish.hold, coming: fish.coming, fish: fish.F.length, shown: fish.shown });
    if (t + sub + cls !== hintKey) { hintKey = t + sub + cls; $('hint').textContent = t; $('hint').className = cls; $('sub').textContent = sub; }
    const nt = now && !(sab.broke && now !== 'cangrejo') ? note(now, sab.hits) : ''; $('fx-t').hidden = !nt; if ($('fx-t').textContent !== nt) $('fx-t').textContent = nt; $('fx').hidden = !nt;
    const rn = phase === 'play' && !ev.chest ? streak(Room.mine()?.run || 0) : ''; if ($('racha').textContent !== rn) { $('racha').textContent = rn; $('racha').hidden = !rn; }
    reply -= dt; $('caras').hidden = !(reply > 0) || phase !== 'play' || ev.duel || !!ev.chest; $('fx').firstElementChild.style.transform = `scaleX(${sab.k})`; $('fight').hidden = st !== 'fight' || sab.stop || !!ev.chest; if (st === 'fight') { $('prog').style.transform = `scaleX(${fish.prog})`; $('ten').style.transform = `scaleX(${fish.ten})`; }
  }
  mano.frame(gesto = queHacer(), dt); if (sc.lite !== body.classList.contains('lite')) body.classList.toggle('lite', sc.lite);
  if (view !== 'end' && !editor.abierto || tam !== innerWidth + 'x' + innerHeight) { tam = innerWidth + 'x' + innerHeight; sc.frame(dt, T); }   // con el editor abierto, o tapado por el final, el mar no se pinta
  A.frame(fish.st === 'fight' ? .35 + fish.ten * .65 : 0, sc.storm, sc.cold);
}
function loop(n) { requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000); last = n; if (dt > 0) frame(dt); }
requestAnimationFrame(loop);
self.pique = { S, A, sc, fish, sab, ev, fin, frame, press, act: Room.act };   // para pruebas desde la consola

// ---------- arranque: enlace de sala, volver tras recargar y simulador ----------
try { $('name').value = Q.get('name') || localStorage.getItem('pique.name') || ''; } catch {}
const came = R.cleanCode(Q.get('sala')); if (came) { $('incode').value = came; if (came.length === 5) invited(came); }
sc.sea('dia'); show('home');
if (Q.get('crear')) Room.create(Q.get('name') || 'Ana', R.cleanCode(Q.get('crear')));
else if (Q.get('auto') && came) $('join').requestSubmit();
else { const s = Room.resume(); if (s) { $('code').textContent = s.code; waiting('Volviendo a la sala…'); show('lobby'); } }
