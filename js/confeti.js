// Confeti de papel: dos cañonazos desde los lados y luego lluvia. Cada papelito gira, se balancea y cae a su ritmo.
const COL = ['#ff5a5f', '#ff9f1c', '#ffe14d', '#4cd471', '#2ec4e6', '#5b7cff', '#b06bff', '#ff6fb5', '#ffffff'], R = Math.random;
export function createConfetti(cv) {
  const g = cv.getContext('2d'); let L = [], W = 0, H = 0, rain = 0, owe = 0;
  const add = (x, y, vx, vy) => L.push({ x, y, vx, vy, w: 6 + R() * 6, h: 9 + R() * 8, a: R() * 6.28, va: (R() - .5) * 9, f: R() * 6.28, vf: 5 + R() * 9, s: R() * 6.28, fall: 95 + R() * 90, round: R() < .18, c: COL[R() * COL.length | 0] });
  const size = () => { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (w !== W || h !== H || cv.width !== Math.round(w * d)) { W = w; H = h; cv.width = Math.round(w * d); cv.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0); };
  return {
    get n() { return L.length; },
    fire() { size(); L = []; rain = 4.5; owe = 0; if (matchMedia('(prefers-reduced-motion:reduce)').matches) { rain = 0; return; }
      for (let i = 0; i < 110; i++) { const l = i & 1, v = H * (.9 + R() * 1.1), a = .25 + R() * .55; add(l ? -8 : W + 8, H * .72, (l ? 1 : -1) * Math.sin(a) * v * Math.min(1, W / H + .15), -Math.cos(a) * v); } },
    stop() { if (L.length || rain) { L = []; rain = 0; g.clearRect(0, 0, W, H); } },
    frame(dt) {
      if (!L.length && rain <= 0) return; size(); dt = Math.min(dt, .05); g.clearRect(0, 0, W, H);
      if (rain > 0) { rain -= dt; owe += dt * 34 * Math.min(2, Math.max(1, W / 400)); while (owe > 1) { owe--; add(R() * W, -20, (R() - .5) * 60, 60); } }
      const drag = Math.exp(-dt * 2.1);
      for (const p of L) {
        p.vx *= drag; p.vy = p.fall + (p.vy - p.fall) * drag; p.s += dt * 3; p.x += (p.vx + Math.sin(p.s) * 34) * dt; p.y += p.vy * dt; p.a += p.va * dt * .6; p.f += p.vf * dt;
        const k = Math.cos(p.f); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.abs(k) < .12 ? .12 : k); g.fillStyle = p.c;   // k: el papel visto de canto
        if (p.round) { g.beginPath(); g.arc(0, 0, p.w * .55, 0, 6.29); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        if (k < 0) { g.fillStyle = 'rgba(40,20,10,.2)'; p.round ? g.fill() : g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); } g.restore();
      }
      L = L.filter(p => p.y < H + 24); if (!L.length && rain <= 0) g.clearRect(0, 0, W, H);
    },
  };
}
