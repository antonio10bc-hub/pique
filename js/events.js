// EVENTOS en la pantalla de cada jugador: duelo de anzuelos, pez globo, reto de la botella y cofre.
// Quién gana lo decide el anfitrión (rules.js); aquí solo se dibujan, se cuentan los toques de este móvil y se mandan cada poco.
import { marca } from './cabeza.js';
import * as THREE from 'three';
import { solid, geo } from './models.js';
import { RAYS } from './scene.js';
import { CATCH, RETOS, mineOf, worldOf, total } from './rules.js';
const { sin, cos, min, max, PI } = Math, R = (a, b) => a + Math.random() * (b - a), GOLD = [1, .82, .25];
export function createEvents(sc, { S, A, fishing, sab, send, pop }) {
  const V = new THREE.Vector3(), add = m => { m.visible = false; sc.scene.add(m); return m; }, name = id => { const p = S.room?.players.find(p => p.id === id); return p ? marca(p) : ''; }, colour = id => S.room?.players.find(p => p.id === id)?.color || '#fff';
  const hook = add(solid(geo('anzuelo'))), puff = add(solid(geo('globo'))), chest = add(new THREE.Group());
  const lid = solid(geo('tapa')); lid.position.set(0, .24, -.5); chest.add(solid(geo('cofre0')), lid); const rays = add(new THREE.Mesh(geo('rayos'), RAYS)); rays.renderOrder = 2;
  const coins = (n, v) => sc.splash(chest.position.x, chest.position.y + .4, chest.position.z, n, v, GOLD, .1), left = () => max(1, world.need - total(world) - max(0, wo.n - (world.taps[me()] || 0)));   // toques que quedan, contando ya los míos
 
  const lp = new Float32Array(36), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const rival = add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff }))); rival.frustumCulled = false; rival.renderOrder = 4;
  let mine = null, world = null, du = null, wo = null, age = 0, wage = 0, pos = 0, seen = 0, hit = 0, size = .5, fly = null, sink = -1, won = false, reto = 0, full = 0;
  const me = () => S.id, count = () => ({ n: 0, sent: 0, wait: 0 }), tap = c => { c.n++; hit = 1; };   // du: toques del duelo · wo: los del cofre
  const flush = (e, c, dt) => { c.wait -= dt; if (c.n > c.sent && c.wait <= 0) { c.wait = .2; c.sent = c.n; send(e.id, c.n); } };
  function sync() {
    const r = S.room, on = r?.phase === 'play', a = on ? mineOf(r, me()) : null, b = on ? worldOf(r) : null;
    if (a?.id !== mine?.id) {
      if (mine?.k === 'globo' && a !== mine) fly = r?.evs?.some(e => e.id === mine.id) ? { t: 0 } : fly;   // si sigue vivo, se lo ha llevado otro
      if (a) { age = 0; if (a.k === 'anzuelo') { du = count(); pos = 0; sab.cut(); fishing.reset(); A.snip(); } else { size = max(.45, 1 - a.left / a.dur); fly = null; A.plop(); } }
      else if (mine?.k === 'anzuelo') { sc.lineTo = null; sc.bend = 0; }
    } else if (a && mine?.k === 'globo' && a.at !== mine.at) age = 0;
    if (b?.id !== world?.id) { if (b) { wage = b.dur - b.left; seen = 0; won = false; sink = -1; wo = count(); wo.n = wo.sent = b.taps[me()] || 0; world = b; full = 0; fishing.release(); sab.cut(); sc.actors.clear(); A.sab(); } else if (world?.k === 'cofre' && sink < 0) sink = 0; }
    mine = a; world = b; const q = on ? r.reto : null; if ((q?.id || 0) !== reto) { reto = q?.id || 0; if (q && q.by !== me()) pop('¡Reto para todos!', RETOS[q.k].split(':')[0].toLowerCase() + ` y gana ${CATCH.botella.prize} puntos`); }
  }
  return {
    sync, get duel() { return mine?.k === 'anzuelo'; }, get globo() { return mine?.k === 'globo' ? mine : null; }, get world() { return world; },
    get chest() { return world ? { left: left(), k: 1 - left() / world.need, time: Math.ceil(max(0, world.dur - wage)) } : sink >= 0 ? 'end' : null; },
    // dónde hay algo que tocar ahora mismo (para los bots de la mesa)
    get target() { const o = world?.k === 'cofre' && wage > .8 ? chest : null; return o && sc.toScreen(o.position.x, o.position.y, o.position.z); },
    // texto y barra de lo que está pasando
    get info() {
      if (mine?.k === 'anzuelo') { const o = mine.a === me() ? mine.b : mine.a; return { t: `Duelo con ${name(o)}: quien gane se lleva ${CATCH.anzuelo.prize} puntos`, k: .5 + pos * .5, c: colour(me()), b: colour(o) }; }
      return null;
    },
    get reto() { const q = S.room?.phase === 'play' && S.room.reto; return q ? { t: RETOS[q.k] + (q.k === 'dos' ? ` (${min(2, q.got?.[me()] || 0)}/2)` : ''), k: max(0, q.left / CATCH.botella.secs) } : null; },
    press(x, y) {   // true si el toque era para un evento
      if (sc.bare || world) { if (world && wage > .5) { tap(wo); A.knock(); coins(2, 3); } return true; }
      if (mine?.k === 'anzuelo') { tap(du); A.reel(); return true; } return false;
    },
    end(f) {   // final que manda el anfitrión
      const me_ = S.id, c = CATCH[f.k], y = innerHeight * (f.k === 'cofre' ? .16 : .3);
      if (f.k === 'cofre') { won = !!f.win; sink = 0; if (won) { coins(40, 7); if (f.win !== me_) { A.land(2); pop(name(f.win), `abre el cofre y gana ${c.prize} puntos`, undefined, y); } } else pop('¡Se hunde!', 'nadie lo ha abierto a tiempo', undefined, y); }
      if (f.k === 'globo') { const at = f.lose === me_; if (at) { puff.getWorldPosition(V); sc.splash(V.x, V.y, V.z, 40, 7, [1, .76, .29], .09); sc.splash(V.x, V.y, V.z, 24, 6, [1, .97, .87], .07); A.boom(); pop('¡PUM!', f.got ? `pierdes ${f.got} puntos` : 'y no tenías puntos que perder', undefined, y); } fly = null; }
      else if (f.win === me_) { A.land(4); if (f.k === 'anzuelo') { sc.splash(sc.bob.position.x, .4, sc.bob.position.z, 30, 7); pop(f.got ? '+' + f.got : '¡Ganas!', `le ganas a ${name(f.lose)}`, undefined, y); } else pop('+' + c.prize, { botella: '¡reto cumplido!', cofre: '¡el cofre es tuyo!' }[f.k], undefined, y); }
      else if (f.lose === me_) { A.snap(); pop(f.got ? '−' + f.got : '¡Uf!', `${name(f.win)} tira más fuerte`, undefined, y); } else if (f.a === me_ || f.b === me_) pop('¡Empate!', 'nadie suelta', undefined, y);
    },
    clear() { mine = world = fly = null; reto = 0; sink = -1; sc.bare = false; fishing.hide(false); for (const m of [hook, puff, chest, rival]) m.visible = false; },
    frame(dt, t) {   // después de la pesca: durante el duelo manda sobre el corcho
      hit = max(0, hit - dt * 6); age += dt; wage += dt; hook.visible = rival.visible = mine?.k === 'anzuelo';
      if (hook.visible) { flush(mine, du, dt); const o = mine.a === me() ? mine.b : mine.a, to = max(-1, min(1, (max(du.n, mine.taps[me()] || 0) - mine.taps[o]) / CATCH.anzuelo.win)); pos += (to - pos) * min(1, dt * 8);
        const z = -8 + pos * 4.5 + hit * .3, x = sin(t * 7) * .25 + .2, y = sc.waveH(x, z); sc.bob.position.set(x, y - .2, z); sc.lineTo = sc.bob.position; sc.bend = .55 + hit * .25 + sin(t * 30) * .04; hook.position.set(x, y + 1.5, z); hook.rotation.set(.3, PI / 2 + sin(t * 9) * .5, sin(t * 13) * .25); hook.scale.setScalar(1.7);
        rival.material.color.set(colour(o)); for (let i = 0; i < 12; i++) { const k = i / 11; lp[i * 3] = x + (3 - x) * k; lp[i * 3 + 1] = y + 1.4 + k * k * 7 + sin(t * 40 + i) * .04; lp[i * 3 + 2] = z + (-26 - z) * k; } lg.attributes.position.needsUpdate = true; if (Math.random() < dt * 30) sc.splash(x, y, z, 2, 4); }
      const g = mine?.k === 'globo' ? mine : null; puff.visible = !!g || !!fly;
      if (g || fly) {   // se hincha y tiembla más cuanto menos falta, pero no dice cuánto
        if (g) size += (.45 + .75 * max(0, 1 - g.left / g.dur) - size) * min(1, dt * 5); else if ((fly.t += dt * 2.2) >= 1) { fly = null; puff.visible = false; }
        const k = g ? min(1, age / .35) : 1, e = 1 - (1 - k) ** 3, out = fly ? fly.t ** 2 : 0, hot = max(0, size - .8) * 2.4, beat = 1 + sin(t * (6 + hot * 22)) * (.03 + hot * .06);
        V.set((1 - e) * -3 + out * 4 + sin(t * 2) * .08 + sin(t * 47) * hot * .05, .35 + (1 - e) * 3 + out * 3, -5); sc.cam.localToWorld(V); puff.position.copy(V); puff.quaternion.copy(sc.cam.quaternion); puff.rotateY(sin(t * 3) * .25 + out * 8); puff.rotateZ(sin(t * 5) * .1); puff.scale.setScalar(size * beat); if (g && hot > .3 && Math.random() < dt * 5) A.tick(); }
      const big = world?.k === 'cofre' || sink >= 0; if (big !== sc.bare) { sc.bare = big; fishing.hide(big); }
      chest.visible = rays.visible = big; if (!big) return;   // cofre: pantalla completa, delante de la cámara y sin caña
      if (world) { flush(world, wo, dt); const s = total(world); if (s > seen) { hit = max(hit, .6); seen = s; } full = min(1, 1 - left() / world.need); } else sink += dt;
      const low = innerWidth > innerHeight ? -.15 : -.6, k = min(1, wage / .5), pop_ = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, down = max(0, sink - (won ? 1.5 : .2)), sh = hit * (.05 + full * .07);
      V.set(sin(t * 61) * sh, low + sin(t * 2) * .06 - down * down * 9 + hit * .08, -5.3); sc.cam.localToWorld(V); chest.position.copy(V); chest.quaternion.copy(sc.cam.quaternion); chest.rotateX(.5); chest.rotateY(-.35 + sin(t * 1.4) * .12); chest.rotateZ(sin(t * 47) * sh); chest.scale.setScalar(max(.01, pop_ * (1.02 + full * .14 + hit * .07)));
      lid.rotation.x = won ? -min(1, sink * 5) * 1.9 : -hit * (.1 + full * .22);
      V.set(0, low * 1.3 - down * down * 9, -7.2); sc.cam.localToWorld(V); rays.position.copy(V); rays.quaternion.copy(sc.cam.quaternion); rays.rotateY(-PI / 2); rays.rotateX(t * .5); rays.scale.setScalar(max(.01, k * (.95 + full * .3 + (won ? .15 : 0))));
      if (won && sink < 1.2) coins(3, 5); else if (Math.random() < dt * full * 14) coins(1, 3); if (sink > (won ? 2.2 : 1.1)) sink = -1;
    },
  };
}
