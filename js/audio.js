// Sonido, todo sintetizado: el mar, el carrete, los golpes de agua, los sabotajes y una música que se anima en la partida.
let ac, out, lp, mus, reel = 0, sea, nb, on = true, next = 0, step = 0, live = false, hot = false;
try { on = localStorage.getItem('pique.snd') !== '0'; } catch {}
const loop = (f, q, type) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(); return { g: g.gain, f: fl.frequency }; };
export const A = {
  get on() { return on; },
  start() {
    if (ac) { ac.resume(); return; } const X = self.AudioContext || self.webkitAudioContext; if (!X) return;
    ac = new X(); out = ac.createGain(); out.gain.value = on ? .8 : 0; const cp = ac.createDynamicsCompressor(); out.connect(cp).connect(ac.destination);
    lp = ac.createBiquadFilter(); lp.frequency.value = 9000; mus = ac.createGain(); mus.gain.value = .34; mus.connect(lp).connect(out);
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    sea = loop(700, .4, 'bandpass'); next = ac.currentTime + .1;
  },
  toggle() { on = !on; try { localStorage.setItem('pique.snd', on ? 1 : 0); } catch {} if (ac) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .02); return on; },
  hold(p) { if (ac) p ? ac.suspend() : ac.resume(); },
  play(v) { live = v; hot = false; }, fever() { hot = true; const t = ac ? ac.currentTime : 0; for (let i = 0; i < 6; i++) this.tone(440 * 2 ** (i * 2 / 12), .12, .18, 'square', undefined, t + i * .06); },
  tone(f, d = .15, v = .2, type = 'triangle', to = f, at = 0, bus) { if (!ac) return; const t = Math.max(ac.currentTime, at), o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(bus || out); o.start(t); o.stop(t + d + .02); },
  noise(f, d, v, type = 'lowpass', to = f, at = 0, bus) { if (!ac) return; const t = Math.max(ac.currentTime, at), s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(fl).connect(g).connect(bus || out); s.start(t, Math.random()); s.stop(t + d); },
  cast() { this.noise(700, .28, .2, 'bandpass', 2800); }, plop() { this.tone(520, .12, .22, 'sine', 190); this.noise(1800, .12, .12, 'lowpass', 500); },
  bite() { this.noise(2200, .2, .3, 'lowpass', 400); this.tone(880, .09, .2, 'square', 1200); this.tone(1175, .12, .2, 'square', 1500, ac ? ac.currentTime + .09 : 0); },
  hook() { this.tone(330, .1, .2, 'triangle', 520); }, tick() { this.tone(740, .05, .12, 'square', 620); }, strain() { this.tone(160, .4, .14, 'sawtooth', 240); }, miss() { this.tone(330, .25, .16, 'triangle', 150); },
  land(p) { this.noise(2600, .4, .3, 'lowpass', 300); [0, 4, 7, 12, 16].slice(0, 2 + Math.min(3, p)).forEach((s, i) => this.tone(523 * 2 ** (s / 12), .2, .16, 'triangle', undefined, ac ? ac.currentTime + i * .07 : 0)); },
  sab() { [0, 3, 6, 9].forEach((s, i) => this.tone(294 * 2 ** (s / 12), .16, .12, 'square', undefined, ac ? ac.currentTime + i * .06 : 0)); },
  freeze() { [0, 7, 12, 19, 24].forEach((s, i) => this.tone(1046 * 2 ** (s / 12), .5, .1, 'sine', undefined, ac ? ac.currentTime + i * .04 : 0)); }, crack() { this.noise(5200, .09, .3, 'highpass', 2600); }, snap() { this.noise(3000, .1, .5, 'bandpass', 900); this.tone(300, .3, .25, 'sawtooth', 60); }, puff() { this.noise(500, .9, .5, 'lowpass', 120); },
  snip() { this.noise(4200, .05, .3, 'highpass', 3000); this.tone(1500, .05, .1, 'square', 900); }, horn() { const f = 150 + Math.random() * 90; this.tone(f, .55, .12, 'sawtooth'); this.tone(f * 1.5, .55, .08, 'square'); },
  gull() { for (let i = 0; i < 3; i++) this.tone(1250, .22, .12, 'sawtooth', 760, ac ? ac.currentTime + i * .27 : 0); }, ring() { [0, 7, 12].forEach((s, i) => this.tone(523 * 2 ** (s / 12), .16, .14, 'triangle', undefined, ac ? ac.currentTime + i * .06 : 0)); },
  reel() { this.tone(620 + Math.random() * 160, .04, .1, 'square', 420); }, knock() { this.noise(700, .07, .4, 'lowpass', 240); this.tone(210, .07, .2, 'square', 120); },
  face(i) { const t = ac ? ac.currentTime : 0; [[9, 5, 9, 5, 9], [0, 4, 0, 4], [-9, -9, -10], [7, 5, 3, 0]][i].forEach((s, j) => this.tone(523 * 2 ** (s / 12), .12, .16, i === 2 ? 'sawtooth' : 'triangle', undefined, t + j * .1)); },
  boom() { this.noise(1800, .7, .7, 'lowpass', 70); this.tone(190, .5, .4, 'sawtooth', 32); },
  whistle() { const t = ac ? ac.currentTime : 0; [[0, .16], [.22, .75]].forEach(([a, d]) => { this.tone(2350, d, .16, 'square', 2250, t + a); this.tone(2420, d, .12, 'sine', 2380, t + a); this.noise(2600, d, .1, 'bandpass', 2400, t + a); }); this.noise(900, .5, .2, 'bandpass', 3000, t + .25); },
  tally(k) { this.tone(440 * 2 ** (k * 1.5), .06, .14, 'triangle'); }, step(n) { this.noise(500, .16, .4, 'lowpass', 120); this.tone(262 * 2 ** (n * 4 / 12), .22, .2, 'triangle'); },
  end() { [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => this.tone(392 * 2 ** (s / 12), .3, .18, 'triangle', undefined, ac ? ac.currentTime + i * .11 : 0)); },
  frame(pull, storm) {   // pull: 0–1, tensión al recoger
    if (!ac || ac.state !== 'running') return; const t = ac.currentTime;
    if (pull && t > reel) { reel = t + .1 - pull * .055; this.tone(900 + pull * 500, .025, .07, 'square'); }
    sea.g.setTargetAtTime(.04 + storm * .16, t, .3); sea.f.setTargetAtTime(600 - storm * 250, t, .3); if (next < t) next = t + .05;
    const near = 0, sp = 60 / (hot ? 152 : live ? 118 : 96) / 4, ROOT = [0, 5, -3, 7], PEN = [0, 4, 7, 9, 12, 16, 19];
    while (next < t + .12) { const bar = step >> 4, s = step & 15, r = 110 * 2 ** (ROOT[bar & 3] / 12);
      if ([0, 3, 6, 10, 13].includes(s)) this.tone(r, .2, .34, 'triangle', r, next, mus);
      if ((s * 7 + bar * 3) % 5 < 2 + (bar & 1)) this.tone(r * 4 * 2 ** (PEN[(s * 3 + bar * 2) % 7] / 12), .24, .15, 'sine', undefined, next, mus);
      if (live) { if (!(s & 7)) this.tone(130, .16, .6, 'sine', 42, next, mus); if ((s & 7) === 4) this.noise(1900, .12, .22, 'highpass', 1900, next, mus); if (s & 1 || near > .5) this.noise(7000, .035, .09, 'highpass', 7000, next, mus); }
      step++; next += sp; }
  },
};
