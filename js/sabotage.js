// SABOTAJES que recibes. Van en cola, de uno en uno: nadie está congelado y sin caña a la vez. Lo que se ve lo hacen el mar (sea.js) y las visitas (actors.js).
// Los textos están en texts.js. Cada efecto: on(dato) al empezar, tap() si se puede acortar tocando (true si el toque era para eso), tick(k, dt, edad) mientras dura (k: 1 → 0) y off() al acabar.
import { CATCH, HITS } from './rules.js';
import { SNAP, GRAB } from './actors.js';
export function createSabotage(sc, { fishing, A, gull, score, saved }) {
  const Q = [], act = sc.actors; let cur = null, left = 0, age = 0, data = 0, done = false, hits = 0, diana = null;   // diana: el barco que señala la mano, siempre el mismo hasta que se hunde o se va
  const FX = {
    hielo: { stop: true, on() { fishing.release(); sc.cold = 1; A.freeze(); },
      tap(x, y) { left -= .38; const p = sc.pick(x, y); sc.crack(p.x, p.z); A.crack(); }, off() { if (sc.cold) sc.shatter(); sc.cold = 0; A.crack(); } },
    cangrejo: { stop: true, on() { fishing.release(); act.crabIn(); A.plop(); },
      tick(k, dt, t) { if (!done && t > .6 && (t * 3.66 | 0) !== ((t - dt) * 3.66 | 0)) A.snip(); if (!done && t >= SNAP) { done = true; act.breakTip(sc.tipColour()); fishing.reset(); sc.broken = true; A.snap(); } },
      tap() { if (done) { left -= .3; A.tick(); } }, off() { sc.broken = false; act.crabOut(); A.ring(); } },
    barco: { on() { act.fleetIn(CATCH.barco.secs); A.horn(); }, tick(k, dt) { if (Math.random() < dt * .5) A.horn(); },
      tap(x, y) { if (done || ['bite', 'fight'].includes(fishing.st)) return false; const b = act.boatAt(x, y); if (!b) return false; act.sinkBoat(b); A.knock(); A.plop(); if (++hits >= HITS.barco) { done = true; act.rout(); left = Math.min(left, 1.2); saved('¡Flota fuera!', 'los has hundido'); } return true; } },
    temporal: { on() { sc.storm = 1; A.puff(); }, tick(k) { sc.storm = Math.min(sc.storm, 1, k * 4); }, off() { sc.storm = 0; } },
    gaviota: { on() { act.gullIn(score() > 0); A.gull(); }, tick(k, dt, t) { if (!done && t >= GRAB) { done = true; A.plop(); A.gull(); gull(data, false); } }, off() { if (!done) gull(data, false); },
      tap(x, y) { const g = !done && act.gull; if (!g || fishing.st === 'bite') return false; const q = sc.toScreen(g.x, g.y, g.z); if (Math.hypot(q[0] - x, q[1] - y) > 95) return false; A.crack(); sc.splash(g.x, g.y, g.z, 6, 3, [1, 1, 1], .1); if (++hits >= HITS.gaviota) { done = true; act.gullOut(); A.gull(); left = Math.min(left, 1.3); gull(data, true); } return true; } },
  };
  return {
    get now() { return cur; }, get broke() { return done; }, get hits() { return hits; }, get target() { if (done || !cur) return null; if (cur === 'gaviota') { const g = act.gull; return g && sc.toScreen(g.x, g.y, g.z); } if (cur === 'barco') { if (!diana || diana.sink || Math.abs(diana.x) > sc.halfW * .8) diana = act.boatAt(innerWidth / 2, innerHeight * .5, innerWidth * .4); const b = diana; return b && sc.toScreen(b.x, .5, b.z); } return null; }, get k() { return cur ? left / CATCH[cur].secs : 0; }, get stop() { return !!cur && !!FX[cur].stop; },
    hit(k, d = 0) { if (Q.length < 3) Q.push([k, d]); else if (k === 'gaviota') gull(d, false); }, tap(x, y) { return !!cur && !!FX[cur].tap?.(x, y); },
    landed() { if (cur === 'temporal' && !done && age > .5) { done = true; left = Math.min(left, 1.6); saved('¡Amaina!', 'has podido con el temporal'); } },   // sacar algo en pleno temporal lo calma
    cut() { if (!cur) return; const f = FX[cur]; cur = null; f.off?.(); },   // un duelo corta lo que tuvieras encima
    clear() { const was = cur; cur = null; Q.length = 0; if (was) FX[was].off?.(); act.clear(); },
    step(dt) { if (!cur && Q.length) { [cur, data] = Q.shift(); left = CATCH[cur].secs; age = 0; done = false; hits = 0; diana = null; FX[cur].on?.(); } if (!cur) return; left -= dt; age += dt; const f = FX[cur]; f.tick?.(Math.max(0, left / CATCH[cur].secs), dt, age); if (left <= 0) { cur = null; f.off?.(); } },
  };
}
