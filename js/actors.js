// VISITAS: lo que entra en tu mar cuando te sabotean. El cangrejo que se sube a la caña, la gaviota que roba y la flota de barquitos.
import * as THREE from 'three';
import { solid, geo, boxGeo, toon, BOATS } from './models.js';
const { sin, cos, PI, min, max } = Math, R = (a, b) => a + Math.random() * (b - a), ease = k => 1 - (1 - k) ** 3;
export const SNAP = 1.7, GRAB = 3.3;   // segundos hasta que el cangrejo corta la caña y hasta que la gaviota coge el pez
export function createActors(scene, segs, api, waveH) {
  const o = new THREE.Object3D(), V = new THREE.Vector3();
  // cangrejo: cuerpo y dos pinzas que giran por el hombro
  const crab = new THREE.Group(), claws = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .62, .1, .3); const a = solid(geo('pinza')), b = solid(geo('dedo')); if (s < 0) a.scale.x = b.scale.x = -1; g.add(a, b); g.b = b; g.s = s; crab.add(g); return g; });
  crab.add(solid(geo('caparazon'))); crab.visible = false; segs[1].add(crab); let ct = -1, bye = -1, piece = null, pv = null;
  // gaviota: cuerpo, dos alas y el pez que se lleva
  const gull = new THREE.Group(), wings = [-1, 1].map(s => { const g = new THREE.Group(), w = solid(geo('ala')); w.scale.x = s; g.position.set(s * .2, .16, .1); g.add(w); g.s = s; gull.add(g); return g; }), loot = solid(geo('dorada'));
  gull.add(solid(geo('gaviota0')), loot); loot.position.set(0, -.55, .75); loot.rotation.set(0, PI / 2, .25); loot.scale.setScalar(.75); gull.visible = false; scene.add(gull); let gt = -1, take = false, got = false, fled = 0;
  const PATH = new THREE.CatmullRomCurve3([[-9, 10, -24], [-5, 6, -15], [-.6, .5, -7.5], [1.6, 2.4, -5.2], [4, 6, -7], [12, 11, -14]].map(p => new THREE.Vector3(...p)));
  // flota: un lote por color
  const NB = 40, lote = k => BOATS.map((_, i) => { const m = new THREE.InstancedMesh(geo(k + i), toon, NB); m.frustumCulled = false; m.renderOrder = 2; m.count = 0; scene.add(m); return m; }), lots = lote('barco'), gente = lote('pescador'); let boats = [], bt = 0;
  return {
    crabIn() { ct = 0; bye = -1; crab.visible = true; },
    crabOut() { if (ct >= 0 && bye < 0) bye = 0; },
    breakTip(c) { if (piece) { scene.remove(piece); piece.geometry.dispose(); } piece = solid(boxGeo([0, 1, 2].map(i => { const w = .064 - i * .012; return [w, w, .56, i % 2 ? c : 0xfff3d6, 0, 0, -.28 - i * .55]; }))); segs[3].updateWorldMatrix(true, false); segs[3].matrixWorld.decompose(piece.position, piece.quaternion, piece.scale); pv = { x: R(-2, -1), y: 3.5, z: -1.5 }; scene.add(piece); },
    gullIn(fish) { gt = 0; take = fish; got = false; fled = 0; loot.visible = false; gull.visible = true; },
    get gull() { return gt >= 0 && !got && !fled ? gull.position : null; }, gullOut() { fled = .001; api.splash(gull.position.x, gull.position.y, gull.position.z, 22, 5, [1, 1, 1], .12); },   // espantada: suelta plumas y se va por donde vino
    // flota: el barco que hay bajo el dedo se hunde. rout(): los demás huyen a toda máquina
    boatAt(x, y, r = 48) { let best = null, m = r; for (const b of boats) if (!b.sink && Math.abs(b.x) < api.halfW + 1) { const q = api.toScreen(b.x, .5, b.z), d = Math.hypot(q[0] - x, q[1] - y); if (d < m) { m = d; best = b; } } return best; },
    sinkBoat(b) { b.sink = .001; api.splash(b.x, .4, b.z, 24, 5); api.ripple(b.x, b.z, .5); }, rout() { for (const b of boats) b.v = Math.sign(b.v) * 19; },
    fleetIn(secs) {   // carriles alternos, todos cruzan una vez y se van justo al acabar
      boats = []; bt = 0; const edge = api.halfW + 5; let n = 0;
      for (let z = -1.6; z > -21; z -= 1.75) { const dir = n++ % 2 ? 1 : -1, v = R(6, 7.5) + (edge > 12 ? 2 : 0), room = v * secs - edge * 2; for (let d = R(0, 1.5); d < room; d += R(2.7, 3.6)) boats.push({ x: -dir * (edge + d), z: z + R(-.25, .25), v: v * dir, p: R(0, 6), c: Math.random() * BOATS.length | 0, s: R(.85, 1.12) }); }
    },
    clear() { ct = gt = bye = -1; crab.visible = gull.visible = false; boats = []; for (const m of [...lots, ...gente]) m.count = 0; if (piece) { scene.remove(piece); piece = null; } api.shake = 0; api.push = 0; },
    frame(dt, t) {
      api.shake = 0;
      if (ct >= 0) { ct += dt; const inn = min(1, ct / .5), e = ease(inn), snip = ct > .6 && ct < SNAP;   // salta del agua, se agarra, corta y celebra
        crab.position.set(-2.4 * (1 - e), .17 - 1.5 * (1 - e) + sin(inn * PI) * .9, -.78 - .8 * (1 - e)); crab.rotation.set(-.15, sin(t * 9) * .1, (1 - e) * 5); crab.scale.setScalar(.36);
        if (snip) { api.shake = .5 + .5 * sin(ct * 23); crab.position.y += Math.abs(sin(ct * 11.5)) * .05; }
        if (ct > SNAP && bye < 0) { crab.position.y += Math.abs(sin(ct * 10)) * .16; if (ct > SNAP + 1.3) bye = 0; }
        for (const g of claws) { const up = ct > SNAP ? -1.1 + sin(ct * 14 + g.s) * .35 : snip ? .25 : -.5; g.rotation.set(up, -g.s * (snip ? .75 : .15), 0); g.b.rotation.y = g.s * (snip ? .1 + .5 * Math.abs(sin(ct * 11.5)) : .3); }
        if (bye >= 0) { bye += dt; const k = bye / .7; crab.position.x -= k * 2.4; crab.position.y += sin(min(1, k) * PI) * .7 - k * k * 1.6; crab.rotation.z = k * 6; if (k >= 1) { crab.getWorldPosition(V); api.splash(V.x, .2, V.z, 14, 4); crab.visible = false; ct = bye = -1; } } }
      if (piece) { pv.y -= 14 * dt; piece.position.x += pv.x * dt; piece.position.y += pv.y * dt; piece.position.z += pv.z * dt; piece.rotation.z += dt * 5; piece.rotation.x += dt * 3; if (piece.position.y < 0) { api.splash(piece.position.x, .1, piece.position.z, 12, 4); api.ripple(piece.position.x, piece.position.z, .3); scene.remove(piece); piece.geometry.dispose(); piece = null; } }
      if (gt >= 0 && fled) { fled += dt; gt += dt; gull.position.x += (gull.position.x < 0 ? -1 : 1) * dt * 9; gull.position.y += dt * 8; gull.position.z -= dt * 5; gull.rotation.set(-.6, sin(fled * 26) * .5 + (gull.position.x < 0 ? -PI / 2 : PI / 2), sin(fled * 30) * .4, 'YXZ'); for (const w of wings) w.rotation.z = w.s * sin(gt * 34) * 1; if (fled > 1.3) { gt = -1; gull.visible = false; } }
      else if (gt >= 0) { gt += dt; const k = gt < GRAB ? gt / GRAB * .42 : .42 + (gt - GRAB) / 1.9 * .58;
        if (!got && gt >= GRAB) { got = true; loot.visible = take; api.splash(gull.position.x, .2, gull.position.z, 26, 6); api.ripple(gull.position.x, gull.position.z, .5); }
        if (k >= 1) { gt = -1; gull.visible = false; } else { PATH.getPoint(k, gull.position); PATH.getTangent(k, V); gull.rotation.set(-V.y * .7, Math.atan2(V.x, V.z), -V.x * .25, 'YXZ'); const dive = k > .18 && k < .4, f = dive ? .75 : sin(gt * (got ? 17 : 11)) * .7; for (const w of wings) w.rotation.z = w.s * f; loot.rotation.z = .25 + sin(gt * 30) * .3; } }
      api.push = 0;
      if (boats.length) { bt += dt; const n = lots.map(() => 0), B = api.bob.position; let alive = false;
        for (const b of boats) { if (b.sink) { b.sink += dt; if (b.sink > 1) continue; } else b.x += b.v * dt; if (b.v > 0 ? b.x < api.halfW + 5 : b.x > -api.halfW - 5) alive = true; if (Math.abs(b.x) > api.halfW + 6 || n[b.c] >= NB) continue;
          const y = waveH(b.x, b.z); const s = b.sink || 0; o.position.set(b.x, y + .12 - s * s * 1.9, b.z); o.rotation.set(sin(t * 3 + b.p) * .1 - s * 1.3, b.v > 0 ? PI / 2 : -PI / 2, sin(t * 2.3 + b.p) * .14, 'YXZ'); o.scale.setScalar(b.s); o.updateMatrix(); lots[b.c].setMatrixAt(n[b.c], o.matrix);
          o.position.set(0, .2, .12).applyMatrix4(o.matrix); o.rotation.set(-.42 + sin(t * 3 + b.p) * .06 - s * 1.3, Math.sign(b.v) * .4, sin(t * 5 + b.p) * .07, 'YXZ'); o.updateMatrix(); gente[b.c].setMatrixAt(n[b.c]++, o.matrix);   // el pescador mira a la cámara, para que se le vea la cara
          if (s) continue; if (Math.random() < dt * 2.2) api.splash(b.x + Math.sign(b.v) * 1.1, y + .1, b.z, 1, 2); if (Math.abs(b.x - B.x) < 1.4 && Math.abs(b.z - B.z) < .9) api.push = b.v * .8; }   // si te pasa por encima, arrastra el corcho
        for (const l of [lots, gente]) l.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; }); if (!alive) { boats = []; for (const m of [...lots, ...gente]) m.count = 0; } }
    },
  };
}
