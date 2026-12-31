// SALA: quién es anfitrión, quién está y qué se manda. Mismo reparto que en El Caballero: el anfitrión tiene la sala y difunde
// STATE; los demás le mandan lo que hacen. Si el anfitrión calla, el siguiente conectado sigue con la última copia (term sube).
import { RoomNetwork, loadMqtt } from './network.js';
import * as R from './rules.js';
import { V } from './version.js';
const Q = new URLSearchParams(location.search), rid = n => Array.from({ length: n }, () => (Math.random() * 36 | 0).toString(36)).join('');
const store = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const KEY = 'pique.' + (Q.get('name') || '');   // en el simulador cada móvil lleva su nombre
const LOOK = KEY + '.look', leeLook = () => { try { return JSON.parse(localStorage.getItem(LOOK)) || {}; } catch { return {}; } };   // tu personaje se recuerda para otras salas
const me = store(KEY + '.me') || { id: 'p' + rid(11), s: rid(24) }; store(KEY + '.me', me);

const net = new RoomNetwork(), keys = new Map(), seen = new Map(), bots = new Map();
export const S = { id: me.id, room: null, code: '', host: false, ok: false, net: false, name: '', hostId: null, look: leeLook() };
let cb = {}, heard = 0, joinAt = 0, tries = 0, last = 0, beat = 0, made = 0, dirty = false, told = 0;
export const init = c => { cb = c; setTimeout(() => loadMqtt().catch(() => {}), 1500); setInterval(loop, 100); };
export const mine = () => S.room?.players.find(p => p.id === S.id);

const push = () => { dirty = false; told = performance.now(); S.room.rev++; net.broadcast({ type: 'STATE', v: V, room: S.room }); beat = performance.now(); save(); cb.state?.(S.room); };
const save = () => store(KEY + '.ses', { code: S.code, name: S.name, host: S.host, room: S.host ? S.room : null });
function open() {
  net.connect({ roomCode: S.code, clientId: S.id, secret: me.s, isHost: S.host, onMessage, onStatus: st => { S.net = st === 'connected'; if (S.net) { if (S.host) push(); else ask(); } cb.net?.(st); } });
}
const ask = () => { joinAt = performance.now(); net.sendToHost({ type: 'JOIN', v: V, name: S.name, look: S.look }); };

export function create(name, code) {
  Object.assign(S, { name: R.cleanName(name), code: code || R.newCode(), host: true, ok: true, hostId: S.id, room: R.newRoom() });
  keys.clear(); seen.clear(); bots.clear(); made = performance.now(); R.join(S.room, S.id, S.name, false, S.look); open(); push();
}
export function enter(name, code, back = null) {   // back: copia de la sala, si el anfitrión era yo y he recargado
  Object.assign(S, { name: R.cleanName(name), code, host: false, ok: false, hostId: null, room: back }); heard = performance.now(); tries = 0; open(); save();
}
export function resume() { const s = store(KEY + '.ses'); if (!s || !/^[A-Z0-9]{5}$/.test(s.code)) return false; if (s.room) s.room.usa ||= [...R.DEFECTO]; enter(s.name, s.code, s.host && R.sane(s.room) ? s.room : null); return s; }
export function quit() { net.disconnect(); store(KEY + '.ses', null); Object.assign(S, { room: null, host: false, ok: false, code: '', hostId: null }); }

// lo que hace este jugador
export const act = {
  land: k => send({ type: 'CATCH', k }), attack: to => send({ type: 'ATTACK', to }), pass: to => send({ type: 'PASS', to }), snap: () => send({ type: 'SNAP' }), miss: () => send({ type: 'MISS' }), gull: (n, ok) => send({ type: 'GULL', n, ok }), react: e => send({ type: 'REACT', e }), taps: (ev, n) => send({ type: 'TAPS', ev, n }),
  start: () => { if (S.host && R.start(S.room)) { bots.clear(); push(); } }, lobby: () => { if (S.host) { S.room.phase = 'lobby'; push(); } },
  finish: () => { if (S.host && R.finish(S.room)) push(); },
  name: n => { S.name = R.cleanName(n); const p = mine(); if (!p) return; p.name = S.name; if (S.host) return push(); ask(); save(); cb.state?.(S.room); },   // otro JOIN: el anfitrión cambia el nombre a quien ya está dentro
  look: a => { const p = mine(); if (!p || S.room.phase !== 'lobby') return; Object.assign(S.look, a); try { localStorage.setItem(LOOK, JSON.stringify(S.look)); } catch {} R.viste(S.room, p, a); if (S.host) return push(); ask(); cb.state?.(S.room); },   // igual, pero con tu personaje
  bot: () => { if (S.host && R.addBot(S.room)) push(); }, kick: id => { if (S.host && id !== S.id) { R.leave(S.room, id); push(); } },
  set: (k, v) => { if (S.host) { S.room[k] = v; push(); } },
};
const fx = f => { net.broadcast({ type: 'FX', fx: f }); cb.fx?.(f); };
const send = m => S.host ? serve({ ...m, from: S.id }) : net.sendToHost(m);

function serve(m) {   // solo anfitrión
  const r = S.room;
  if (m.type === 'JOIN') { if (m.v !== V && m.from !== S.id) cb.old?.(); if (!R.join(r, m.from, m.name, false, m.look)) return net.sendToClient(m.from, { type: 'FULL' }); push(); }
  else if (m.type === 'CATCH') { if (R.land(r, m.from, m.k, performance.now())) push(); }
  else if (m.type === 'ATTACK') { const f = R.attack(r, m.from, m.to); if (f) { fx(f); push(); botReact(m.from, m.to); } }
  else if (m.type === 'GULL') { const f = R.gullDone(r, m.from, m.n, m.ok); if (f) { fx(f); push(); } }
  else if (m.type === 'REACT') { const f = R.react(r, m.from, m.e); if (f) { fx(f); dirty = true; } }
  else if (m.type === 'MISS') { if (R.lose(r, m.from)) push(); }
  else if (m.type === 'PASS') { if (R.pass(r, m.from, m.to)) push(); }
  else if (m.type === 'TAPS') { if (R.taps(r, m.from, m.ev, m.n)) dirty = true; }   // van muchos: se cuentan todos juntos en loop
  else if (m.type === 'SNAP') { R.lose(r, m.from); if (R.snapped(r, m.from)) push(); }
  else if (m.type === 'LEAVE') { R.leave(r, m.from); push(); }
}
function botReact(from, to) {   // los bots a veces contestan a quien les fastidia, si es una persona
  const f = S.room.players.find(p => p.id === from), t = S.room.players.find(p => p.id === to); if (!t?.bot || !f || f.bot || Math.random() > .45) return;
  setTimeout(() => { if (S.host && S.room) serve({ type: 'REACT', from: to, e: Math.random() * R.CARAS.length | 0 }); }, 900 + Math.random() * 1200);
}
function onMessage(m) {
  if (!m || typeof m !== 'object' || m.from === S.id || typeof m.from !== 'string' || !/^p[a-z0-9]{11}$/.test(m.from)) return; const now = performance.now();
  if (m.type === 'STATE') {
    if (m.v !== V) cb.old?.(); const r = m.room; if (!R.sane(r)) return;
    if (S.host) {   // dos anfitriones: manda el relevo más reciente
      if (now - made < 8000 && S.room.players.length === 1 && S.room.term === 1) { S.code = R.newCode(); made = now; open(); return push(); }   // código ya cogido
      if (r.term < S.room.term || r.term === S.room.term && m.from > S.id) return push();
      S.host = false; net.setHostRole(false); ask();
    } else if (S.hostId && m.from !== S.hostId && (r.term < S.room.term || !S.room.players.some(p => p.id === m.from))) return;
    if (S.room && m.from === S.hostId && r.term === S.room.term && r.rev < S.room.rev) return;   // llega por dos servidores: descarta lo viejo
    heard = now; S.hostId = m.from; const inside = r.players.some(p => p.id === S.id); if (S.ok && !inside && S.room?.players.some(p => p.id === S.id)) { quit(); return cb.out?.('Te han sacado de la sala'); }
    S.room = r; if (inside && !S.ok) S.ok = true; save(); if (S.ok) cb.state?.(r); return;
  }
  if (S.host) {
    const known = keys.get(m.from), p = S.room.players.find(q => q.id === m.from);
    if (m.type === 'DROPPED') { if (p) seen.set(m.from, now - 5000); return; }   // aviso del servidor: si sigue vivo, su latido lo desmiente
    if (known ? known !== m.s : typeof m.s !== 'string' || m.s.length < 16) return; keys.set(m.from, m.s); seen.set(m.from, now);
    if (p && !p.on) { p.on = true; push(); } if (!p && m.type !== 'JOIN') return; serve(m);
  } else if (m.from === S.hostId) {
    if (m.type === 'BEAT') { heard = now; if (S.room && Number.isFinite(m.left) && Math.abs(m.left - S.room.left) > .4) S.room.left = m.left; }
    else if (m.type === 'FX' && (Object.hasOwn(R.CATCH, m.fx?.k) || R.CARAS[m.fx?.react])) cb.fx?.(m.fx);
    else if (m.type === 'FULL') { quit(); cb.out?.('La sala está llena'); }
    else if (m.type === 'HOST_CLOSED') { S.room.players = S.room.players.filter(p => p.id !== m.from); heard = now - 6000; }
  } else if (m.type === 'FULL' && !S.ok) { quit(); cb.out?.('La sala está llena'); }
}
function loop() {
  const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now; const r = S.room; if (!S.code) return;
  if (S.host) {
    let ch = R.tick(r, dt);
    for (const p of r.players) if (!p.bot && p.id !== S.id && p.on && now - (seen.get(p.id) ?? (seen.set(p.id, now), now)) > 9000) { p.on = false; ch = true; }
    if (r.phase === 'play' && !R.worldOf(r)) for (const p of r.players) if (p.bot) { const at = bots.get(p.id) ?? (bots.set(p.id, now + 2500 + Math.random() * 3000), 1e12); if (now > at) { const t = R.botTurn(r, p); bots.set(p.id, now + t.wait * 1000); serve(t.k ? { type: 'CATCH', from: p.id, k: t.k } : { type: 'ATTACK', from: p.id, to: t.to }); } }
    const ev = R.tickEvents(r, dt); if (ev.ch) dirty = true; for (const f of ev.out) { ch = true; fx(f); }
    if (ch || dirty && now - told > 180) push(); else if (now - beat > 2000) { beat = now; net.broadcast({ type: 'BEAT', left: r.left }); }
  } else {
    if (r && (r.phase === 'play' || r.phase === 'count')) { const w = R.worldOf(r); if (!w) { r.left = Math.max(0, r.left - dt); for (const p of r.players) if (p.safe > 0) p.safe -= dt; if (r.reto) r.reto.left -= dt; } for (const e of r.evs) e.left -= dt; }
    if (S.net && !S.ok && now - joinAt > 1800) { ask(); if (++tries % 4 === 0) net.switchBroker(); if (tries === 4) cb.slow?.(); }
    else if (S.ok && now - beat > 3000) { beat = now; net.sendToHost({ type: 'HERE' }); }
    if (r && now - heard > (S.ok ? 7000 : 4500)) {   // el anfitrión no contesta: relevo por orden
      const on = r.players.filter(p => p.on && !p.bot && p.id !== S.hostId), i = on.findIndex(p => p.id === S.id);
      if (i >= 0 && now - heard > (S.ok ? 7000 : 4500) + i * 2500) {
        if (S.hostId && S.hostId !== S.id) { const h = r.players.find(p => p.id === S.hostId); if (h) h.on = false; }
        r.term++; S.host = S.ok = true; S.hostId = S.id; keys.clear(); seen.clear(); bots.clear(); net.setHostRole(true); push(); cb.note?.('Ahora llevas tú la sala');
      }
    }
  }
}
