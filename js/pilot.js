// PILOTO para la mesa de móviles (sim.html): juega un móvil tocando la pantalla como lo haría una persona, con sus reflejos y sus fallos.
// No usa atajos: lanza, espera, recoge, rompe el hielo y elige víctima con los mismos toques. El juego no carga este archivo.
const R = (a, b) => a + Math.random() * (b - a), odds = p => Math.random() < p;
export function createPilot(win, onTouch) {
  const doc = win.document, slow = R(.85, 1.35); let was = '', at = 0, tapAt = 0, pulled = false, down = false, greedy = false, armed = false, x = 195, y = 430;
  const touch = (a, b, hold) => { x = a; y = b; down = hold; onTouch(x, y, hold); };
  return (now) => {
    const p = win.pique, r = p?.S.room; if (!r || r.phase !== 'play') { if (down) { down = false; onTouch(x, y, false); } was = ''; armed = false; return; }
    // en los eventos toca a buen ritmo: en el duelo sin parar, y al cofre igual
    const T = p.ev.duel ? [R(120, 270), R(330, 480)] : p.ev.target; if (T) { if (now > tapAt) { tapAt = now + R(120, 230) * slow; const a = T[0] + R(-18, 18), b = T[1] + R(-12, 12); if (a > 5 && a < win.innerWidth - 5) { p.press(a, b); touch(a, b, false); } } was = ''; return; } if (p.ev.chest) return;
    const G = !['bite', 'fight'].includes(p.fish.st) && p.sab.target; if (G) { if (was !== 'gull') { was = 'gull'; tapAt = now + R(600, 1700) * slow; } else if (now > tapAt) { tapAt = now + R(260, 520) * slow; const a = G[0] + R(-22, 22), b = G[1] + R(-22, 22); if (a > 0 && a < win.innerWidth && b > 0 && b < win.innerHeight) { p.press(a, b); touch(a, b, false); } } return; }   // espanta a la gaviota o hunde barcos
    const F = p.fish, s = p.sab.stop ? 'stop' : F.st, later = (a, b) => { at = now + R(a, b) * slow; };
    const ammo = !doc.getElementById('ammo').hidden;   // tiene un sabotaje: se lo piensa y suele ir a por quien va ganando
    if (ammo && !armed) { armed = true; setTimeout(() => { const L = [...doc.querySelectorAll('#ammo-l [data-to]:not(:disabled)')]; armed = false; if (!L.length || doc.getElementById('ammo').hidden) return; const b = odds(.5) ? L[0] : L[Math.random() * L.length | 0], q = b.getBoundingClientRect(); onTouch(q.x + q.width / 2, q.y + q.height / 2, false); b.click(); }, R(900, 2600)); }
    if (s !== was) { was = s; if (down && s !== 'fight') touch(x, y, false);
      if (s === 'idle') later(500, 1500); else if (s === 'wait') later(6000, 10000); else if (s === 'bite') odds(.08) ? later(1200, 1500) : later(170, 480); else if (s === 'fight') { pulled = false; greedy = odds(.3); touch(x, y, true); } else if (s === 'stop') later(350, 900); }
    if (s === 'fight') {
      if (F.pull !== pulled) { pulled = F.pull; later(pulled ? 200 : 150, pulled ? 620 : 380); if (pulled) greedy = odds(.3); }
      if (now < at) return;
      if (down && F.pull && (!greedy || F.ten >= 1)) { if (greedy) { greedy = false; return later(150, 1050); } F.release(); touch(x, y, false); }   // el avaricioso apura hasta el final, y a veces se pasa
      else if (!down && !F.pull && F.ten < .6) { p.press(x, y); touch(x, y, true); }
      return;
    }
    if (now < at) return;
    if (s === 'stop') { const a = R(50, 340), b = R(200, 620); p.press(a, b); touch(a, b, false); later(170, 380); }
    else if (s === 'bite') { p.press(x, y); touch(x, y, true); }
    else if (s === 'idle' || s === 'wait') {   // lanza un poco por delante del morro, con mala puntería a ratos
      if (s === 'wait' && F.F.some(f => f.s === 'come')) return later(700, 1500);
      const L = F.F.filter(f => f.s === 'swim' && f.life > 2 && f.al > .5), f = L[Math.random() * L.length | 0]; if (!f && (s === 'wait' || odds(.6))) return later(500, 1200);
      const d = f ? R(1.3, 2.6) + f.q.len / 2 : 0, e = odds(.2) ? 2.4 : .6, q = f ? p.sc.toScreen(f.x + Math.sin(f.a) * d + R(-e, e), 0, f.z + Math.cos(f.a) * d + R(-e, e)) : [R(70, 320), R(260, 520)];
      const a = Math.max(20, Math.min(win.innerWidth - 20, q[0])), b = Math.max(150, Math.min(win.innerHeight - 60, q[1])); p.press(a, b); touch(a, b, false); later(6000, 10000);
    }
  };
}
