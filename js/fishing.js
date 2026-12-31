// PESCA de este jugador: las siluetas de su mar y su sedal. No sabe de salas: avisa con on.land(k) cuando saca algo.
// Qué es cada silueta (f.k) no se enseña hasta que sale del agua; mientras, solo cuenta su tamaño (f.q, de SIZE).
// idle → fly (vuela el corcho) → wait (esperando) → bite (¡pica!) → fight (recoger) → up (sale y se enseña) → idle
import { CATCH, SIZE, pickKind, nextArrival, strain } from './rules.js';
const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, ZN = -2.5, ZF = -14.5;
export function createFishing(sc, on) {
  const F = [], B = sc.bob.position, T3 = sc.THREE, V = new T3.Vector3(), HQ = new T3.Quaternion(), E = new T3.Euler(); const L = { ten: 0, vel: 0, over: 0 }, slack = () => { L.ten = L.vel = L.over = 0; }; let st = 'idle', t = 0, to = null, from = null, cur = null, hold = false, prog = 0, pull = false, pt = 0, sab = 'normal', many = 4, usa, start = null, up = null, next = { wait: 1, n: 1 }, fever = false;
  const drop = f => { sc.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); F.splice(F.indexOf(f), 1); };
  function spawn() {   // aparece subiendo del fondo, siempre a la vista
    const k = pickKind(sab, Math.random, many, on.mood?.(), usa), zs = CATCH[k].sizes, q = SIZE[zs[Math.random() * zs.length | 0]], m = sc.shadow(q.len);
    sc.scene.add(m); F.push({ k, q, m, x: R(-.8, .8) * sc.halfW, z: R(ZF, ZN), a: R(0, TAU), w: R(0, 9), s: 'swim', life: R(9, 15), al: 0 });
  }
  const set = s => { st = s; t = 0; }, turn = (f, w, k) => { f.a += Math.atan2(Math.sin(w - f.a), Math.cos(w - f.a)) * Math.min(1, k); };
  const flee = f => { f.s = 'flee'; f.a += Math.PI + R(-.5, .5); };
  const held = () => !!up?.held && on.holding();   // lo que hay que mandar a otro no se va aunque pase algo mientras
  function reset(all) { if (cur) flee(cur); cur = null; hold = false; prog = 0; slack(); pull = false; sc.lineTo = null; sc.bend = 0; if (up && !all && held()) return set('up'); if (up) { sc.scene.remove(up.m); up = null; } set('idle'); }
  function show(dt, time) {   // salta hasta delante de la cámara. Un pez se queda un momento; lo que se manda a otro, hasta que se manda, y entonces sale volando
    if (st !== 'up' || !up) return; up.t = (up.t || 0) + dt; const k = Math.min(1, up.t / .4), e = 1 - (1 - k) ** 2, ry = up.m.userData.rays;
    if (up.held && !on.holding()) up.out += dt * 2.6; up.off += ((on.aside() ? 1 : 0) - up.off) * Math.min(1, dt * 8);   // se aparta si hay un duelo o un globo en medio
    const o = up.out ** 2; V.set(up.off * .85 + o * 3, 1.2 + up.off * .5 + o * 4 + (up.held ? Math.sin(time * 2.4) * .07 : 0), -5.2 - o * 3); sc.cam.localToWorld(V);
    up.m.position.set(up.x + (V.x - up.x) * e, V.y * e + Math.sin(k * Math.PI) * .8, up.z + (V.z - up.z) * e); up.m.scale.setScalar(up.s * (1 - up.off * .5)); up.m.quaternion.copy(sc.cam.quaternion).multiply(HQ.setFromEuler(E.set(.12, up.m.userData.yaw + (1 - e) * 7 + Math.sin(time * (up.held ? 2.5 : 5)) * (up.held ? .3 : .12) + up.out * 9, 0)));
    if (ry) { ry.rotation.x = time * 1.3; if (Math.random() < dt * 14) sc.splash(up.m.position.x + R(-1.2, 1.2), up.m.position.y + R(-.6, 1), up.m.position.z, 1, 2, [1, .9, .35], .14); }
    if (up.held ? up.out >= 1 : up.t > (ry ? 2 : 1.4)) reset(true);
  }
  function cast(x, y) { to = sc.pick(x, y); from = sc.tip(V).clone(); if (cur) flee(cur); cur = null; B.copy(from); sc.lineTo = to; sc.swing(); on.cast?.(); set('fly'); }
  return {
    get st() { return st; }, get prog() { return prog; }, get ten() { return L.ten; }, get pull() { return pull; }, F,
    begin(s, n = 4, u) { sab = s; many = n; usa = u; while (F.length) drop(F[0]); cur = null; reset(true); next = { wait: .8, n: 1 }; }, clear() { cur = null; reset(true); while (F.length) drop(F[0]); }, reset() { reset(); }, show, hide(v) { for (const f of F) f.m.visible = !v; if (up) up.m.visible = !v; }, get hold() { return hold; }, get coming() { return !!cur; }, get shown() { return up?.k; },
    down(x, y) {
      hold = true;
      if (st === 'bite') { prog = 0; slack(); pull = false; pt = .5; start = { x: B.x, z: B.z }; on.hook?.(); set('fight'); }
      else if (st === 'idle') cast(x, y); else if (st === 'wait') { const p = sc.pick(x, y); if (cur && Math.hypot(p.x - B.x, p.z - B.z) < 3) { on.early?.(); flee(cur); cur = null; set('wait'); } else cast(x, y); }
    },
    release() { hold = false; },
    step(dt, time) {
      t += dt; const rough = sc.storm, hot = on.mood?.().stage === 'fiebre'; if (hot && !fever) next = { wait: .1, n: 3 }; fever = hot;   // con temporal pican menos, hay menos tiempo para reaccionar, tiran más y se recoge más despacio
      if (next.n < 1 && F.filter(f => f.s !== 'flee' && f.life > 0).length < (hot ? 4 : 1)) next = nextArrival(Math.random, hot); if (next.n > 0 && (next.wait -= dt) <= 0) { spawn(); next.n--; next.wait = hot ? R(.15, .5) : R(.4, 1.6); }   // si vienen varios, llegan escalonados
      for (let i = F.length; i--;) { const f = F[i], q = f.q; f.w += dt; const dx = B.x - f.x, dz = B.z - f.z, d = Math.hypot(dx, dz) || 1; let sp = q.sp, vis = 1;
        if (st === 'wait' && !cur && t > .35 && f.s === 'swim' && f.life > 0 && d < 5 && Math.random() < dt * (1.8 - rough) * (hot ? 2.2 : 1)) { cur = f; f.s = 'come'; f.nib = R(.2, 1.3); }
        const mouth = q.len * .5 + .15;   // es el morro, y no el centro, lo que llega al corcho
        if (f.s === 'come') { if (cur !== f) f.s = 'swim'; else { turn(f, Math.atan2(dx, dz), dt * 6); sp = d > mouth ? Math.max(1.8, sp * 1.5) : 0; if (d <= mouth + .1 && st === 'wait') { f.nib -= dt; if (f.nib <= 0) { on.bite?.(); sc.ripple(B.x, B.z, .5); sc.splash(B.x, B.y, B.z, 10, 3); set('bite'); } } } }
        else if (f.s === 'flee') { sp = 7; vis = 0; }
        else if (f.s === 'swim') { f.life -= dt; f.a += Math.sin(f.w * .7 + f.x) * .6 * dt; if (f.life <= 0) vis = 0; if (Math.abs(f.x) > sc.halfW * .9 || f.z > ZN + 1 || f.z < ZF - 1) turn(f, Math.atan2(-f.x, (ZN + ZF) / 2 - f.z), dt * 2); }
        f.al += Math.sign(vis - f.al) * Math.min(Math.abs(vis - f.al), dt * 1.4); if (!vis && f.al <= 0) { if (cur === f) cur = null; drop(f); continue; }
        if (f.s === 'hook') { f.x = B.x; f.z = B.z + q.len * .3; f.a = Math.PI + Math.sin(time * 18) * .35 * (pull ? 1.7 : 1); } else { f.x += Math.sin(f.a) * sp * dt; f.z += Math.cos(f.a) * sp * dt; }
        f.m.position.set(f.x, -.4, f.z); f.m.rotation.y = f.a; f.m.material.uniforms.uT.value = f.w * (4 + sp * 1.6); f.m.material.uniforms.uA.value = f.al; }

      const y = sc.waveH(B.x, B.z); sc.bend = 0;
      if (st === 'fly') { const k = Math.min(1, t / .5); B.set(from.x + (to.x - from.x) * k, from.y * (1 - k) + Math.sin(k * Math.PI) * 3, from.z + (to.z - from.z) * k); if (k === 1) { sc.ripple(B.x, B.z, .35); sc.splash(B.x, y, B.z, 9, 3); on.plop?.(); for (const f of F) if (f.s === 'swim' && Math.hypot(f.x - B.x, f.z - B.z) < .8) flee(f); set('wait'); } }
      else if (st === 'wait') { const lim = sc.halfW; B.x = Math.max(-lim, Math.min(lim, B.x + (Math.sin(time * .9) * rough * 1.6 + sc.push) * dt)); B.z = Math.max(-18, Math.min(-1, B.z + Math.cos(time * .7) * rough * dt)); }
      if (st === 'wait') B.y = y + .1 - (cur && Math.hypot(cur.x - B.x, cur.z - B.z) < cur.q.len * .5 + .3 ? Math.max(0, Math.sin(time * 13)) * .3 : 0);
      else if (st === 'bite') { B.y = y - .75 + Math.sin(time * 40) * .1; sc.bend = .35; if (t > cur.q.win * (1 - rough * .35)) { on.miss?.(true); flee(cur); cur = null; set('wait'); } }
      else if (st === 'fight') {
        const q = cur.q, force = q.pull + rough * .5; cur.s = 'hook'; pt -= dt * (pull && hold ? .3 : 1); if (force <= .1) pull = false; else if (pt < 0) { pull = !pull; pt = pull ? R(.7, 1.2) : R(.8, 1.5); on.pull?.(pull); }
        if (hold) { prog += dt / q.need * (pull ? .25 : 1) * (1 - rough * .3); } else prog = Math.max(0, prog - dt * .1); const snap = strain(L, hold, pull, force, dt); sc.bend = .3 + L.ten * .6;   // mientras no sueltes, el pez sigue tirando
        B.set(start.x + (.8 - start.x) * prog * .6 + (pull ? Math.sin(time * 26) * .3 : 0), y - .4, start.z + (-1 - start.z) * prog * .6); if (Math.random() < dt * (pull ? 26 : 8)) sc.splash(B.x, y, B.z, 2, 2.6);
        if (snap) { on.snap?.(); reset(); }
        else if (prog >= 1) { const f = cur; cur = null; drop(f); up = { m: sc.item(f.k), k: f.k, x: B.x, z: B.z, held: !!CATCH[f.k].sab, out: 0, off: 0 }; up.s = up.m.scale.x; sc.scene.add(up.m); sc.splash(B.x, y, B.z, 26, 6); sc.ripple(B.x, B.z, .6); if (f.k === 'dorado') sc.splash(B.x, y + 1, B.z, 40, 9, [1, .82, .25], .26); on.land(f.k); sc.lineTo = null; set('up'); }
      } else if (st === 'up') show(dt, time);
    },
  };
}
