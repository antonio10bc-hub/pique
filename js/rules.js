// REGLAS: sin DOM ni red. El anfitrión aplica todo esto; los demás solo le cuentan lo que han pescado.
// Para añadir un pez o un sabotaje: una línea aquí, su figura en models.js y, si es sabotaje, su efecto en sabotage.js.
// En el agua solo se ve una silueta. SIZE manda en todo lo que se nota antes de sacarla, para que nada delate qué es:
// len: largo · need: segundos recogiendo · pull: fuerza con que tira · win: segundos para reaccionar · sp: velocidad
import { ponAspecto, sanoAspecto } from './aspecto.js';
export const SIZE = { 1: { len: 1.1, need: .5, pull: 0, win: 1.1, sp: 1.3 }, 2: { len: 1.8, need: 1, pull: .8, win: .95, sp: 1.2 }, 3: { len: 2.6, need: 1.6, pull: 1.1, win: .85, sp: 1.1 }, 4: { len: 3.6, need: 2.4, pull: 1.35, win: .75, sp: 1 } };
export const CATCH = {   // pts: puntos · w: cuántos hay · sizes: siluetas que puede tener · t: tamaño para los retos (el pez de oro vale para cualquiera)
  sardina: { name: 'Sardina', pts: 1, w: 24, sizes: [1], t: 1, kg: [.1, .3] },
  payaso: { name: 'Pez payaso', pts: 2, w: 9, sizes: [1], t: 1, kg: [.1, .2] },
  dorada: { name: 'Dorada', pts: 2, w: 13, sizes: [2], t: 2, kg: [1, 4] },
  salmon: { name: 'Salmón', pts: 3, w: 7, sizes: [2], t: 2, kg: [3, 12] },
  loro: { name: 'Pez loro', pts: 3, w: 5, sizes: [2], t: 2, kg: [2, 9] },
  atun: { name: 'Atún', pts: 4, w: 7, sizes: [3, 4], t: 3, kg: [40, 180] },
  luna: { name: 'Pez luna', pts: 5, w: 2, sizes: [4], t: 3, kg: [90, 300] },
  espada: { name: 'Pez espada', pts: 6, w: 3, sizes: [3, 4], t: 3, kg: [60, 280] },
  dorado: { name: 'Pez de oro', pts: 10, w: 3, sizes: [1, 2], kg: [4, 9] },
  // sabotajes: al pescarlos eliges a quién. Los que llevan duel o pass abren además un juego entre dos (ver EVENTOS)
  hielo: { name: 'Hielo', sab: 'congela el mar a', you: 'congelas el mar a', verb: 'te ha congelado el mar', w: 5, secs: 5 },
  cangrejo: { name: 'Cangrejo', sab: 'rompe la caña a', you: 'rompes la caña a', verb: 'te ha roto la caña', w: 5, secs: 7.5 },
  barco: { name: 'Barquito', sab: 'manda una flota a', you: 'mandas una flota a', verb: 'te ha mandado una flota', w: 5, secs: 8 },
  temporal: { name: 'Temporal', sab: 'manda un temporal a', you: 'mandas un temporal a', verb: 'te ha mandado un temporal', w: 4, secs: 9 },
  gaviota: { name: 'Gaviota', sab: 'manda una gaviota a', you: 'mandas una gaviota a', verb: 'te ha mandado una gaviota', w: 4, secs: 5.2, steal: 3 },
  anzuelo: { name: 'Anzuelo cruzado', sab: 'cruza el anzuelo con', you: 'cruzas el anzuelo con', verb: 'ha cruzado su anzuelo contigo', w: 5, ev: true, secs: 7, win: 14, prize: 3 },
  globo: { name: 'Pez globo', sab: 'pasa un pez globo a', you: 'pasas un pez globo a', verb: 'te ha pasado un pez globo', w: 5, ev: true, prize: 3 },
  // para toda la sala: saltan nada más pescarlos
  botella: { name: 'Botella con mensaje', all: '¡Reto para todos!', w: 4, secs: 30, prize: 5 },
  cofre: { name: 'Cofre', all: '¡A abrirlo entre todos!', w: 4, secs: 15, prize: 5 },
};
for (const k in CATCH) if (!CATCH[k].pts) Object.assign(CATCH[k], { pts: 0, sizes: [1, 2, 3, 4] });
export const RETOS = { chico: 'Saca un pez pequeño', medio: 'Saca un pez mediano', grande: 'Saca un pez grande', dos: 'Saca dos peces cualquiera' };
const TALLA = { chico: 1, medio: 2, grande: 3 };
// cuando el agua se queda vacía: cuánto tarda en venir lo siguiente y cuántos vienen, casi siempre uno, a veces varios y a veces un rato sin nada
export function nextArrival(rnd = Math.random, fever = false) { if (fever) return { wait: .1 + rnd() * .5, n: 2 + (rnd() * 3 | 0) }; const r = rnd(); return r < .62 ? { wait: .6 + rnd() * 1.6, n: 1 } : r < .84 ? { wait: .8 + rnd() * 1.6, n: 2 + (rnd() * 3 | 0) } : { wait: 4 + rnd() * 3, n: 1 }; }
// TENSIÓN del sedal. f: { ten: lo que enseña la barra (0-1), vel: a qué ritmo sube, over: segundos que lleva al máximo }. Devuelve true si se rompe.
// GRACE es un margen secreto: con la barra llena el sedal aún aguanta ese rato, para que muchas veces se salve «en el último segundo». No se avisa al jugador.
export const GRACE = 1;
export function strain(f, hold, pull, force, dt) {
  if (!hold) { f.vel = 0; f.ten -= dt * 1.5; }
  else { const to = pull ? .7 * force : f.ten > .4 ? -.3 : .12; f.vel += (to - f.vel) * Math.min(1, dt * 4); f.ten += f.vel * dt; }   // el tirón entra poco a poco, sin saltos
  f.over = f.ten >= 1 ? f.over + dt : Math.max(0, f.over - dt); f.ten = Math.min(1, Math.max(0, f.ten));
  return f.over >= GRACE;
}
export const SABS = Object.keys(CATCH).filter(k => CATCH[k].sab);
// los que se pueden activar o quitar en la sala, y los que vienen puestos
export const ELEGIBLES = Object.keys(CATCH).filter(k => CATCH[k].sab || CATCH[k].all), DEFECTO = ['hielo', 'cangrejo', 'barco', 'temporal', 'anzuelo', 'cofre'];
export const COLORS = ['#ff6b57', '#4f9fe8', '#ffcf6e', '#7cc56c', '#b78af0', '#ff9ec4', '#3fc4b4', '#ff9a3c', '#a8b4c4', '#c98a5a',
  '#d4e157', '#8c9eff', '#f48fb1', '#80deea', '#bcaaa4', '#ffab91', '#aed581', '#ce93d8', '#ffe082', '#90a4ae'];
export const MAX = 20, MIN = 2, DURS = [60, 90, 120], SABF = { pocos: .4, normal: 1, muchos: 2.2 };
const BOTS = ['Boquerón', 'Merluzo', 'Besugo', 'Calamar', 'Percebe', 'Rape', 'Lubina', 'Mero', 'Chipirón', 'Sardina', 'Pulpo', 'Gamba', 'Atún', 'Cangrejo', 'Anchoa', 'Salmonete', 'Caballa', 'Dorada', 'Mejillón', 'Jurel'];

export const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Pescador';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = (rnd = Math.random) => Array.from({ length: 5 }, () => ABC[rnd() * ABC.length | 0]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

// RITMO de la ronda: la primera de la sala empieza en calma (solo peces; al repetir ya saben jugar) y todas acaban en fiebre (muchos más peces y puntos dobles)
export const CALM = 10, FEVER = 15;
export const stage = room => room.phase !== 'play' ? '' : room.left <= FEVER ? 'fiebre' : !room.again && room.left > room.dur - CALM ? 'calma' : '';
// ayuda secreta al último: 0 si no hace falta, hasta 1 si va a 12 puntos o más del primero. Le salen más peces buenos y más sabotajes. No se avisa.
export function luck(room, id) { const L = room.players.filter(p => p.on || p.bot), p = L.find(q => q.id === id); if (!p || L.length < 2) return 0; const s = L.map(q => q.score), gap = Math.max(...s) - p.score; return p.score > Math.min(...s) || gap < 4 ? 0 : Math.min(1, gap / 12); }
export const mood = (room, id) => ({ stage: stage(room), luck: luck(room, id) });
export const MARES = { dia: 'Mar abierto', esmeralda: 'Mar esmeralda', atardecer: 'Atardecer', noche: 'Noche de luna', niebla: 'Mar de niebla' };   // solo cambian el aspecto
export const nextSea = (was, rnd = Math.random) => { if (!was) return 'dia'; const L = Object.keys(MARES).filter(k => k !== was); return L[rnd() * L.length | 0]; };

export function pickKind(sab = 'normal', rnd = Math.random, n = 4, m = {}, usa = ELEGIBLES) {   // usa: los activados en la sala · con mucha gente salen menos cosas de las que afectan a toda la sala, para que no se amontonen
  const f = SABF[sab] ?? 1, u = m.luck || 0, w = k => { const c = CATCH[k]; return !c.pts && !usa.includes(k) ? 0 : c.w * (c.sab ? m.stage === 'calma' ? 0 : f * (1 + u * .5) : c.all ? m.stage ? 0 : Math.min(1, 4 / n) : c.pts > 1 ? 1 + u : 1 - u * .5); }, ks = Object.keys(CATCH); let r = rnd() * ks.reduce((a, k) => a + w(k), 0);
  for (const k of ks) if ((r -= w(k)) <= 0) return k; return ks[0];
}
export const newRoom = () => ({ phase: 'lobby', dur: 90, sab: 'normal', usa: [...DEFECTO], left: 0, after: 0, term: 1, rev: 0, players: [], evs: [], evq: [], evn: 0, gulls: [], reto: null, again: false, sea: '' });
const fresh = () => ({ hit: 0, got: 0, snap: 0, kg: 0, k: '' });   // para los premios: sabotajes hechos y recibidos, sedales rotos y mejor captura
export const ranking = room => [...room.players].sort((a, b) => b.score - a.score || b.n - a.n);
const find = (room, id) => room.players.find(p => p.id === id);
export const tied = room => { const m = Math.max(...room.players.map(p => p.score)); return m > 0 ? room.players.filter(p => p.score === m) : []; };   // quien gana, o quienes empatan arriba

// el aspecto de alguien: el color solo si está libre; lo que no valga se ignora
export function viste(room, p, a) { if (!a || typeof a !== 'object') return; if (COLORS.includes(a.color) && !room.players.some(q => q !== p && q.color === a.color)) p.color = a.color; ponAspecto(p, a); }
export function join(room, id, name, bot = false, look = null) {
  const old = find(room, id); if (old) { old.on = true; old.name = cleanName(name); if (room.phase === 'lobby') viste(room, old, look); return old; }
  if (room.players.length >= MAX) return null;
  const color = COLORS.find(c => !room.players.some(p => p.color === c)) || COLORS[0];
  const p = { id, name: cleanName(name), color, score: 0, n: 0, on: true, bot, ammo: null, last: 0, run: 0, safe: 0, foe: null, wins: 0, st: fresh() }; room.players.push(p); viste(room, p, look); return p;
}
export const addBot = room => { const free = BOTS.filter(b => !room.players.some(p => p.name === b)); return join(room, 'bot-' + Math.random().toString(36).slice(2, 8), free[Math.random() * free.length | 0] || 'Bot', true); };
export const leave = (room, id) => { room.players = room.players.filter(p => p.id !== id); };
export function start(room) {
  room.players = room.players.filter(p => p.on || p.bot); if (room.players.length < MIN) return false;
  for (const p of room.players) Object.assign(p, { score: 0, n: 0, ammo: null, last: 0, run: 0, safe: 0, foe: null, st: fresh() });
  Object.assign(room, { phase: 'count', left: 3.6, evs: [], evq: [], gulls: [], reto: null, again: !!room.sea, sea: nextSea(room.sea) }); return true;
}
export const HITS = { gaviota: 3, barco: 5 };   // toques para espantar a la gaviota y barcos que hay que hundir para que la flota se retire
// RACHA: peces seguidos sin que se rompa el sedal ni se escape uno. Desde el tercero cada pez vale 1 punto más, y desde el sexto, 2
export const bonus = run => run >= 6 ? 2 : run >= 3 ? 1 : 0;
export function worth(room, id, k) { const p = find(room, id), c = CATCH[k]; return !p || !c?.pts ? 0 : (c.pts + bonus((p.run || 0) + 1)) * (stage(room) === 'fiebre' ? 2 : 1); }   // lo que vale el siguiente pez
export function lose(room, id) { const p = find(room, id); if (room.phase !== 'play' || !p?.run) return false; p.run = 0; return true; }
// PROTECCIÓN: después de un sabotaje se está a salvo un rato, para que no se ceben con uno. Si ya no queda nadie más a quien mandárselo, no cuenta.
export const SAFE = 4;
export function targets(room, id) { const L = ranking(room).filter(p => p.id !== id && (p.on || p.bot)), free = L.filter(p => !(p.safe > 0)); return { all: L, free: free.length ? free : L }; }
// devuelve true si la captura vale. now en ms: nadie saca dos cosas en menos de medio segundo
export function land(room, id, k, now) {
  const p = find(room, id), c = Object.hasOwn(CATCH, k) ? CATCH[k] : null; if (room.phase !== 'play' || !p || !c || now - p.last < 500) return false;
  p.last = now; if (c.sab) p.ammo = k; else if (k === 'botella') { const L = Object.keys(RETOS); room.reto = { id: ++room.evn, k: L[Math.random() * L.length | 0], by: id, left: c.secs, got: {} }; } else if (c.all) room.evq.push({ k, by: id });
  else { p.score += worth(room, id, k); p.n++; p.run = (p.run || 0) + 1; const s = p.st ||= fresh(), kg = Math.round((c.kg[0] + Math.random() * (c.kg[1] - c.kg[0])) * 10) / 10; if (kg > s.kg) Object.assign(s, { kg, k }); const q = room.reto; if (q && !q.win) { q.got[id] = (q.got[id] || 0) + 1; if (q.k === 'dos' ? q.got[id] >= 2 : !c.t || c.t === TALLA[q.k]) q.win = id; } } return true;
}
// gasta el sabotaje que tienes guardado: hace falta haberlo pescado antes
export function attack(room, id, to) {
  const p = find(room, id), t = find(room, to); if (room.phase !== 'play' || !p?.ammo || !t || t === p) return null;
  const k = p.ammo; p.ammo = null; (p.st ||= fresh()).hit++; (t.st ||= fresh()).got++; t.safe = (CATCH[k].secs || 8) + SAFE; t.foe = id; let n = 0; if (CATCH[k].steal) room.gulls.push({ n: n = ++room.evn, from: id, to, left: 25 });
  if (CATCH[k].ev) room.evq.push(k === 'globo' ? { k, by: id, at: to } : { k, by: id, a: id, b: to }); return { k, from: id, to, n };
}
// GAVIOTA: vuela hasta la víctima, que puede espantarla. El robo se cuenta cuando su móvil dice cómo ha acabado (o a los 25 s, si no dice nada)
export function gullDone(room, id, n, saved) {
  const i = room.gulls.findIndex(g => g.n === n && g.to === id); if (room.phase !== 'play' || i < 0) return null; const [g] = room.gulls.splice(i, 1), t = find(room, g.to), p = find(room, g.from);
  let got = 0; if (!saved && t && p) { got = Math.min(t.score, CATCH.gaviota.steal); t.score -= got; p.score += got; } return { k: 'gaviota', grab: true, from: g.from, to: g.to, got, saved: !!saved };
}
// REACCIONES: una carita a quien te acaba de fastidiar, una por sabotaje
export const CARAS = ['risa', 'burla', 'enfado', 'llanto'];
export function react(room, id, e) { const p = find(room, id), to = p?.foe; if (room.phase !== 'play' || !to || !Number.isInteger(e) || !CARAS[e] || !find(room, to)) return null; p.foe = null; return { react: e, from: id, to }; }
export function snapped(room, id) { const p = find(room, id); if (room.phase !== 'play' || !p || (p.st ||= fresh()).snap >= 99) return false; p.st.snap++; return true; }
// RESUMEN de la partida: lo que se cuenta al acabar, antes de la clasificación
export const resumen = room => { const sum = f => room.players.reduce((a, p) => a + f(p), 0); return [[sum(p => p.n), 'pez pescado', 'peces pescados'], [sum(p => p.st?.hit || 0), 'sabotaje', 'sabotajes'], [sum(p => p.st?.snap || 0), 'sedal roto', 'sedales rotos'], [sum(p => p.score), 'punto entre todos', 'puntos entre todos']]; };
// PREMIOS del final: uno por tipo, y si hay empate se lo lleva quien quedó peor
export function awards(room) {
  const L = ranking(room).reverse(), best = f => { let w = null; for (const p of L) if (p.st && p.st[f] > (w ? w.st[f] : 0)) w = p; return w; }, num = (n, a, b) => `${n} ${n === 1 ? a : b}`, out = [];
  const add = (f, t, s) => { const p = best(f); if (p) out.push({ id: p.id, t, s: s(p.st) }); };
  add('kg', 'El pez más grande', s => `${CATCH[s.k]?.name || 'Pez'} de ${s.kg < 1 ? Math.round(s.kg * 1000) + ' g' : String(s.kg >= 10 ? Math.round(s.kg) : s.kg).replace('.', ',') + ' kg'}`);
  add('hit', 'El más saboteador', s => num(s.hit, 'sabotaje', 'sabotajes')); add('got', 'El más saboteado', s => 'Le cayeron ' + s.got); add('snap', 'Rey del sedal roto', s => num(s.snap, 'sedal', 'sedales')); return out;
}
export function finish(room) { if (room.phase !== 'count' && room.phase !== 'play') return false; Object.assign(room, { phase: 'play', left: 0, evs: [] }); return tick(room, 0); }   // el anfitrión la da por terminada
export function tick(room, dt) {   // true cuando cambia de fase
  if (room.phase === 'end') room.after = (room.after || 0) + dt;   // reloj del final, igual para todos
  if (room.phase !== 'count' && room.phase !== 'play') return false;
  if (room.phase === 'play' && worldOf(room)) return false; for (const p of room.players) if (p.safe > 0) p.safe -= dt; room.left -= dt; if (room.left > 0) return false;
  if (room.phase === 'count') { room.phase = 'play'; room.left = room.dur; } else { const m = Math.max(...room.players.map(p => p.score)); if (m > 0) for (const p of room.players) if (p.score === m) p.wins = (p.wins || 0) + 1; Object.assign(room, { phase: 'end', left: 0, after: 0, evs: [], evq: [], gulls: [], reto: null }); } return true;
}
// los bots no ven peces: sacan algo cada pocos segundos y atacan casi siempre a quien va ganando
export function botTurn(room, p, rnd = Math.random) {
  if (p.ammo) { const o = targets(room, p.id).free; return { to: (rnd() < .5 ? o[0] : o[rnd() * o.length | 0])?.id, wait: 2 + rnd() * 2 }; }
  if (rnd() < .12) p.run = 0;   // a ellos también se les escapan
  const m = mood(room, p.id); return { k: pickKind(room.sab, rnd, room.players.length, m, room.usa), wait: (3.2 + rnd() * 4) * (m.stage === 'fiebre' ? .55 : 1) };
}
// EVENTOS: juegos cortos que lleva el anfitrión. room.evs son los que están en marcha y room.evq los que esperan turno.
// Nadie está en dos duelos o globos a la vez. El cofre es de toda la sala: espera a que no haya nada más en marcha, y mientras dura se para el reloj. Los toques (taps) los cuenta cada móvil y los manda acumulados.
const seated = room => room.players.filter(p => p.on || p.bot), duo = e => e.k === 'globo' ? [e.at] : e.k === 'anzuelo' ? [e.a, e.b] : null;
export const isBusy = (room, id) => room.evs.some(e => duo(e)?.includes(id));
export const mineOf = (room, id) => room.evs.find(e => duo(e)?.includes(id)), worldOf = room => room.evs.find(e => !duo(e));
export const total = e => Object.values(e.taps).reduce((a, b) => a + b, 0);
function open(room, q, rnd) {
  const L = seated(room), here = id => L.some(p => p.id === id), who = duo(q); if (who && (!who.every(here) || L.length < 2)) return 'no'; if (who ? worldOf(room) || who.some(id => isBusy(room, id)) : room.evs.length) return null;
  const e = { ...q, id: ++room.evn, taps: {}, dur: CATCH[q.k].secs }, zero = l => { for (const p of l) e.taps[p.id ?? p] = 0; };
  if (q.k === 'anzuelo') zero(who); else if (q.k === 'globo') { e.dur = 8 + rnd() * 6; e.held = 0; }
  else { zero(L); e.need = L.length * 16 + (rnd() * 10 | 0); }
  e.left = e.dur; room.evs.push(e); return e;
}
export function taps(room, id, ev, n) {   // n: toques que lleva ese móvil. Más de 15 por segundo no cuentan
  const e = room.evs.find(q => q.id === ev); if (room.phase !== 'play' || !e || e.win || !Object.hasOwn(e.taps, id) || !Number.isFinite(n)) return false;
  const v = Math.min(n, (e.dur - e.left + .3) * 15); if (v <= e.taps[id]) return false; e.taps[id] = v;
  if (e.k === 'cofre' && total(e) >= e.need) e.win = id; if (e.k === 'anzuelo') { const o = e.a === id ? e.b : e.a; if (v - e.taps[o] >= CATCH.anzuelo.win) e.win = id; } return true;
}
export function pass(room, id, to) { const e = room.evs.find(q => q.k === 'globo' && q.at === id); if (room.phase !== 'play' || !e || e.held < .5 || to === id || !seated(room).some(p => p.id === to) || isBusy(room, to)) return false; e.at = to; e.held = 0; e.next = 0; return true; }
function close(room, e) {   // reparte los puntos y dice qué ha pasado
  const c = CATCH[e.k], f = { k: e.k, end: true, win: null, lose: null, got: 0 }, move = (a, b) => { const l = find(room, b), w = find(room, a); if (l) { f.got = Math.min(l.score, c.prize); l.score -= f.got; } if (w) w.score += l ? f.got : f.got = c.prize; };
  if (e.k === 'anzuelo') { const d = e.taps[e.a] - e.taps[e.b]; f.win = e.win || (d > 0 ? e.a : d < 0 ? e.b : null); f.lose = f.win ? f.win === e.a ? e.b : e.a : null; if (!f.win) Object.assign(f, { a: e.a, b: e.b }); }
  else if (e.k === 'globo') f.lose = e.at; else f.win = e.win || null;
  if (f.win || f.lose) move(f.win, f.lose); return f;
}
export function tickEvents(room, dt, rnd = Math.random) {   // ch: ha cambiado algo que hay que contar · out: finales
  const out = []; let ch = false; if (room.phase !== 'play') return { ch, out }; const L = seated(room), q = room.reto;
  if (!worldOf(room)) for (const g of [...room.gulls]) { g.left -= dt; const b = find(room, g.to)?.bot; if (g.left <= 0 || b && g.left < 22) { const f = gullDone(room, g.to, g.n, b && rnd() < .35); if (f) out.push(f); } }
  if (q) { if (!worldOf(room)) q.left -= dt; if (q.win || q.left <= 0) { out.push(close(room, { ...q, k: 'botella' })); room.reto = null; } }
  for (const e of [...room.evs]) {
    const who = duo(e); if (e.k !== 'globo' || L.some(p => p.id !== e.at && !isBusy(room, p.id))) e.left -= dt;   // si no hay a quién pasárselo, el globo espera
    if (e.k === 'globo') { e.held += dt; if (!L.some(p => p.id === e.at)) { const o = L.filter(p => !isBusy(room, p.id)); if (o.length) { e.at = o[rnd() * o.length | 0].id; e.held = 0; ch = true; } } }
    else if (who && !who.every(id => L.some(p => p.id === id))) { room.evs.splice(room.evs.indexOf(e), 1); ch = true; continue; }
    for (const p of L) if (p.bot) {   // los bots de la sala también juegan
      if (e.k === 'globo') { if (e.at === p.id) { e.next ||= .8 + rnd() * 1.6; if (e.held > e.next) { const o = L.filter(x => x !== p && !isBusy(room, x.id)); if (o.length && pass(room, p.id, o[rnd() * o.length | 0].id)) ch = true; } } }
      else if (Object.hasOwn(e.taps, p.id) && rnd() < dt * (e.k === 'anzuelo' ? 5.5 : 4) && taps(room, p.id, e.id, e.taps[p.id] + 1)) ch = true; }
    if (e.win || e.left <= 0) { out.push(close(room, e)); room.evs.splice(room.evs.indexOf(e), 1); }
  }
  for (const w of [...room.evq]) { const e = open(room, w, rnd); if (!e && !duo(w)) break; if (e) { room.evq.splice(room.evq.indexOf(w), 1); ch = true; } }
  return { ch: ch || out.length > 0, out };
}
const saneEv = e => !!e && ['anzuelo', 'globo', 'cofre'].includes(e.k) && [e.id, e.left, e.dur].every(Number.isFinite) && !!e.taps && typeof e.taps === 'object' && Object.values(e.taps).every(Number.isFinite)
  && (e.k !== 'cofre' || e.need > 0) && (e.k !== 'anzuelo' || [e.a, e.b].every(x => Number.isFinite(e.taps[x])));
// lo que llega por la red es de fuera: solo se acepta una sala con pinta de sala
export function sane(r) {
  return !!r && typeof r === 'object' && ['lobby', 'count', 'play', 'end'].includes(r.phase) && DURS.includes(r.dur) && Object.hasOwn(SABF, r.sab) && Array.isArray(r.usa) && r.usa.length <= ELEGIBLES.length && r.usa.every(k => ELEGIBLES.includes(k)) && [r.left, r.term, r.rev].every(Number.isFinite) && (r.after === undefined || Number.isFinite(r.after)) && Array.isArray(r.players) && r.players.length <= MAX
    && r.players.every(p => p && typeof p.id === 'string' && typeof p.name === 'string' && p.name.length <= 14 && COLORS.includes(p.color) && sanoAspecto(p) && Number.isFinite(p.score) && Number.isFinite(p.n)
      && [p.wins, p.run, p.safe].every(v => v === undefined || Number.isFinite(v)) && (p.st === undefined || !!p.st && ['hit', 'got', 'snap', 'kg'].every(f => Number.isFinite(p.st[f]))))
    && Array.isArray(r.gulls) && r.gulls.length < 60 && r.gulls.every(g => !!g && Number.isFinite(g.n) && Number.isFinite(g.left)) && Array.isArray(r.evs) && r.evs.length <= MAX && r.evs.every(saneEv) && Array.isArray(r.evq) && r.evq.length < 60 && (r.reto === null || !!r.reto && Object.hasOwn(RETOS, r.reto.k) && Number.isFinite(r.reto.left));
}
