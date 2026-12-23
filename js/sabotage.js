// SABOTAJES que recibes. Van en cola, de uno en uno: nadie está congelado y sin caña a la vez. Lo que se ve lo hacen el mar (sea.js) y las visitas (actors.js).
// Los textos están en texts.js. Cada efecto: on(dato) al empezar, tap() si se puede acortar tocando, tick(k, dt, edad) mientras dura (k: 1 → 0) y off() al acabar.
import { CATCH } from './rules.js';
import { SNAP, GRAB } from './actors.js';
export function createSabotage(sc, { fishing, A, stolen }) {
  const Q = [], act = sc.actors; let cur = null, left = 0, age = 0, data = 0, done = false;
  const FX = {
    hielo: { stop: true, on() { fishing.release(); sc.cold = 1; A.freeze(); },
      tap(x, y) { left -= .38; const p = sc.pick(x, y); sc.crack(p.x, p.z); A.crack(); }, off() { if (sc.cold) sc.shatter(); sc.cold = 0; A.crack(); } },
    cangrejo: { stop: true, on() { fishing.release(); act.crabIn(); A.plop(); },
      tick(k, dt, t) { if (!done && t > .6 && (t * 3.66 | 0) !== ((t - dt) * 3.66 | 0)) A.snip(); if (!done && t >= SNAP) { done = true; act.breakTip(sc.tipColour()); fishing.reset(); sc.broken = true; A.snap(); } },
      tap() { if (done) { left -= .3; A.tick(); } }, off() { sc.broken = false; act.crabOut(); A.ring(); } },
    barco: { on() { act.fleetIn(CATCH.barco.secs); A.horn(); }, tick(k, dt) { if (Math.random() < dt * .5) A.horn(); } },
    temporal: { on() { sc.storm = 1; A.puff(); }, tick(k) { sc.storm = Math.min(1, k * 4); }, off() { sc.storm = 0; } },
    gaviota: { on() { act.gullIn(data > 0); A.gull(); }, tick(k, dt, t) { if (!done && t >= GRAB) { done = true; A.plop(); A.gull(); stolen?.(data); } } },
  };
  return {
    get now() { return cur; }, get broke() { return done; }, get k() { return cur ? left / CATCH[cur].secs : 0; }, get stop() { return !!cur && !!FX[cur].stop; },
    hit(k, d = 0) { if (Q.length < 3) Q.push([k, d]); }, tap(x, y) { if (cur) FX[cur].tap?.(x, y); },
    cut() { if (!cur) return; const f = FX[cur]; cur = null; f.off?.(); },   // un duelo corta lo que tuvieras encima
    clear() { const was = cur; cur = null; Q.length = 0; if (was) FX[was].off?.(); act.clear(); },
    step(dt) { if (!cur && Q.length) { [cur, data] = Q.shift(); left = CATCH[cur].secs; age = 0; done = false; FX[cur].on?.(); } if (!cur) return; left -= dt; age += dt; const f = FX[cur]; f.tick?.(Math.max(0, left / CATCH[cur].secs), dt, age); if (left <= 0) { cur = null; f.off?.(); } },
  };
}
