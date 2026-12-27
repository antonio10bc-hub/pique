// SONIDO, todo sintetizado y sin archivos. Dos canales que se apagan por separado: la música (la partitura, abajo) y los sonidos (golpes de juego y mar).
// El mar no es un ruido de fondo seguido: son olas sueltas, graves y espaciadas, con burbujas. Entre ola y ola hay silencio.
// Los instrumentos se calculan una vez al empezar y luego solo se reproducen a distinta altura: suena mejor que un oscilador y cuesta menos en móviles lentos.
const SR = 24000, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), st = n => 2 ** (n / 12);
let ac, snd, mus, duckG, lp, echo, nb, wind, reelAt = 0, waveAt = 0;
let next = 0, step = 0, mode = '', hot = false, rest = 0, chord = 'C';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, on = { snd: true, mus: true };
const read = () => { const s = get('pique.snd'), m = get('pique.mus') ?? s; on.snd = s !== '0'; on.mus = m !== '0'; }; read();   // quien lo tenía todo en silencio sigue igual
const LEVEL = { snd: .8, mus: .34 }, level = () => { if (ac) for (const [k, n] of [['snd', snd], ['mus', mus]]) n.gain.setTargetAtTime(on[k] ? LEVEL[k] : 0, ac.currentTime, .03); };

// ---------- instrumentos: [nota de base en Hz, segundos, cómo suena en el segundo t] ----------
const ton = (f, t, d, v = 1) => Math.sin(TAU * f * t) * Math.exp(-t * d) * v;
const pluck = (n => {   // cuerda pulsada (Karplus-Strong): un pellizco de ruido que da vueltas y se va apagando
  const f = SR / (n + .5), make = () => { let s = 7, y = 0; const r = new Float32Array(n), o = []; for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; y += ((s / 1073741823 - 1) - y) * .45; r[i] = y; } const c = r.map((v, i) => v - r[(i + n - (n * .22 | 0)) % n]); for (let i = 0; i < SR * 1.3; i++) { const a = i % n, v = c[a]; o.push(v); c[a] = (v + c[(a + 1) % n]) * .4975; } return o; };
  return { f, make };
})(92);
const INS = {
  mar: [523.25, 1, t => ton(523.25, t, 5) + ton(2093, t, 17, .24) + ton(5180, t, 70, .07)],   // marimba
  cue: [pluck.f, 1.3, null],   // ukelele
  baj: [65.41, .9, t => (ton(65.41, t, 3.2) + ton(130.8, t, 4.5, .55) + ton(196.2, t, 8, .22) + ton(261.6, t, 12, .1)) * Math.min(1, t * 120)],
  bom: [1, .3, t => Math.sin(TAU * (50 * t + 70 / 26 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 13)],
  pal: [1, .12, t => ton(830, t, 55) + ton(1270, t, 75, .5)],   // caja china, de madera
  sha: [1, .09, (t, r) => r * Math.min(1, t * 70) * Math.exp(-t * 48)],
};
const buf = {};
function build(k) {
  const [, d, fn] = INS[k]; let o = fn ? Float32Array.from({ length: d * SR }, (_, i) => fn(i / SR, Math.random() * 2 - 1)) : Float32Array.from(pluck.make());
  if (k === 'sha') o = o.map((v, i) => v - (o[i - 1] || 0) * .8); let top = 0; for (const v of o) top = Math.max(top, Math.abs(v)); const n = o.length, tail = SR * .04;
  for (let i = 0; i < n; i++) o[i] *= Math.min(1, (n - 1 - i) / tail) / top; buf[k] = ac.createBuffer(1, n, SR); buf[k].getChannelData(0).set(o);
}
const now = () => ac ? ac.currentTime : 0;
const pan = (p, to) => { if (!p || !ac.createStereoPanner) return to; const n = ac.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
function hit(k, f, v, at, to, p) { if (!buf[k]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.playbackRate.value = f / INS[k][0]; g.gain.value = v; s.connect(g).connect(pan(p, to)); s.start(Math.max(ac.currentTime, at)); }

// ---------- piezas de los sonidos ----------
let held = false; const quiet = () => !ac || !on.snd || held;
function tone(f, d = .15, v = .2, { type = 'sine', to = f, at = 0, cut = 0, in: a = .006, p = 0, vib = 0 } = {}) {
  if (quiet()) return; const t = now() + at, o = ac.createOscillator(), g = ac.createGain(); let n = o; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib; lg.gain.value = f * .03; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d); }
  if (cut) { n = ac.createBiquadFilter(); n.frequency.value = cut; o.connect(n); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(g).connect(pan(p, snd)); o.start(t); o.stop(t + d + .02);
}
function air(f, d, v, { type = 'lowpass', to = f, at = 0, in: a = .004, q = .7, p = 0, rate = 1 } = {}) {   // ruido rosa filtrado, siempre con entrada suave
  if (quiet()) return; const t = now() + at, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; s.playbackRate.value = rate; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(fl).connect(g).connect(pan(p, snd)); s.start(t, Math.random() * 2); s.stop(t + d + .02);
}
const mar = (n, v = .3, at = 0, p = 0) => { if (!quiet()) hit('mar', 523.25 * st(n), v * .55, now() + at, snd, p); }, cue = (n, v = .3, at = 0) => { if (!quiet()) hit('cue', 261.63 * st(n), v * .6, now() + at, snd); }, wood = (f = 1, v = .3, at = 0) => { if (!quiet()) hit('pal', f, v, now() + at, snd); };
const bub = (f, v, at = 0, p = 0) => tone(f, .05 + 26 / f, v, { to: f * 1.75, at, p, in: .004 });   // una burbuja: un tono muy corto que sube
const bubs = (n, v, at = 0, spread = .25, p = 0) => { for (let i = 0; i < n; i++) bub(R(320, 900), v * R(.5, 1), at + Math.random() * spread, p + R(-.25, .25)); };
const splash = (k, v) => { air(500 + k * 500, .16 + k * .22, v, { to: 180, in: .008 }); tone(210 - k * 60, .14 + k * .08, v * .8, { to: 70 }); bubs(2 + k * 4 | 0, v * .45, .05, .15 + k * .3); };
const duck = (to, secs) => { if (!ac) return; const t = now(); duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(to, t, .03); duckG.gain.setTargetAtTime(1, t + secs, .25); };   // la música se aparta para que se oiga lo importante

// ---------- partitura: 32 compases, A A' B A'. Cada compás son ocho corcheas ----------
const CH = { C: [0, 4, 7, 12], Em: [-1, 4, 7, 11], F: [0, 5, 9, 12], G: [-1, 2, 7, 11], Am: [0, 4, 9, 12], Dm: [2, 5, 9, 14], Fm: [0, 5, 8, 12] }, BASS = { C: 0, Dm: 2, Em: 4, F: 5, Fm: 5, G: 7, Am: 9 };
const NOTE = { g: -5, a: -3, b: -1, C: 0, D: 2, E: 4, F: 5, G: 7, h: 8, A: 9, B: 11, 1: 12, 2: 14, 3: 16 };   // minúsculas, octava de abajo; números, la de arriba; h = la bemol
const HARM = ['C Em F G C Am Dm G', 'C Em F G C Am G C', 'F G Em Am F Fm C G', 'C Em F G C Am G C'].join(' ').split(' ');
const A1 = 'E.G.AG.E G.E.B... A.1.AG.F D..ED... E.G.AG.E 1..BA... ', TUNE = (A1 + 'F.A.GF.D G...gab. ' + A1 + 'D.F.AG.B 1..GE... ' + 'A..A.1.A B..G..D. G..G.B.G A..E.... A..A.1.2 1..h..F. G..E..C. D.E.D.g. ' + A1 + 'D.F.AG.B 1..GE...').split(' ');
const STRUM = { 0: 1, 4: .7, 6: .5, 10: .6, 12: .8, 14: .45 }, PICK = [0, 2, 1, 3, 2, 1, 3, 2];
function beat(t, s, bar) {   // una semicorchea
  const live = mode === 'play', h = CH[HARM[bar]], part = bar >> 3; chord = HARM[bar]; const root = 65.41 * st(BASS[chord]);
  const e = s & 1 ? '.' : TUNE[bar][s >> 1], n = NOTE[e];
  if (n !== undefined && (live || part !== 1)) { const v = (live ? .34 : .3) * (s & 7 ? .85 : 1); if (part === 1) hit('cue', 261.63 * st(n), v * .8, t, echo, .15); else hit('mar', 523.25 * st(n), v, t, echo, -.12); if (hot) hit('mar', 1046.5 * st(n), v * .3, t, echo, .3); }
  if (live) {
    const w = STRUM[s]; if (w) (s & 4 && s !== 4 ? [3, 2, 1] : [0, 1, 2, 3]).forEach((i, j) => hit('cue', 261.63 * st(h[i]), .15 * w, t + j * .011, lp, .28));
    if (s === 0 || s === 8 || s === 6 || s === 14) hit('baj', root * (s === 6 || s === 14 ? 1.5 : 1), s & 7 ? .26 : .42, t, lp);
    if (hot ? !(s & 3) : s === 0 || s === 8) hit('bom', 1, .5, t, lp); if ((s & 7) === 4) hit('pal', .62, .17, t, lp, -.2); if (s === 15 && bar & 1) hit('pal', .85, .1, t, lp, -.2);
    if (s & 1 ? hot : (s & 3) === 2) hit('sha', R(.95, 1.05), s & 1 ? .035 : .06, t, lp, .35);
    if (hot && s & 1) hit('mar', 1046.5 * st(h[(s >> 1) % 4]), .07, t, lp, .4);
  } else { if (!(s & 1)) hit('cue', 261.63 * st(h[PICK[s >> 1]]), s ? .22 : .3, t, echo, .2); if (s === 0) hit('baj', root, .36, t, lp); if (s === 10) hit('baj', root * 1.5, .16, t, lp); }
}

// ---------- mar ----------
function wave(big) {   // una ola: entra despacio, rompe bajito y se retira
  const t = now(), up = big ? R(.5, .9) : R(1.3, 2), dn = big ? R(1, 1.6) : R(2.2, 3.2), v = big ? .3 : R(.07, .11), top = big ? 760 : R(330, 460), p = R(-.6, .6);
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; s.playbackRate.value = .55; fl.Q.value = .3; fl.frequency.setValueAtTime(130, t); fl.frequency.exponentialRampToValueAtTime(top, t + up); fl.frequency.exponentialRampToValueAtTime(120, t + up + dn);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + up); g.gain.exponentialRampToValueAtTime(.0005, t + up + dn); s.connect(fl).connect(g).connect(pan(p, snd)); s.start(t, Math.random() * 2); s.stop(t + up + dn + .02);
  bubs(big ? 5 : 1 + Math.random() * 4 | 0, big ? .05 : .035, up * .9, dn * .6, p * .6);
}
function sea(t, storm) {
  if (!on.snd) return; if (t > waveAt) { wave(storm > .4); waveAt = t + (storm > .4 ? R(.9, 1.6) : R(4.5, 9)); }
  if (storm > .02 && !wind) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; s.playbackRate.value = .8; f.type = 'bandpass'; f.Q.value = 3.5; g.gain.value = 0; s.connect(f).connect(g).connect(snd); s.start(); wind = { f: f.frequency, g: g.gain, s }; }   // el viento solo existe mientras dura el temporal
  if (wind) { wind.g.setTargetAtTime(storm * (.2 + .1 * Math.sin(t * 1.7)), t, .25); wind.f.setTargetAtTime(390 + 130 * Math.sin(t * 1.1) + 60 * Math.sin(t * 2.7), t, .2); if (storm < .02) { wind.s.stop(t + 1.5); wind = null; } }
}

export const A = {
  get on() { return on.snd || on.mus; }, get snd() { return on.snd; }, get mus() { return on.mus; },
  start() {
    held = false; if (ac) { if (ac.state !== 'running') ac.resume(); return; } const X = self.AudioContext || self.webkitAudioContext; if (!X) return;
    ac = new X(); const cp = ac.createDynamicsCompressor(), G = v => { const g = ac.createGain(); g.gain.value = v; return g; }; cp.threshold.value = -14; cp.knee.value = 12; cp.ratio.value = 5; cp.attack.value = .004; cp.release.value = .2; cp.connect(ac.destination);
    snd = G(on.snd ? LEVEL.snd : 0); mus = G(on.mus ? LEVEL.mus : 0); snd.connect(cp); mus.connect(cp); duckG = G(1); duckG.connect(mus); lp = ac.createBiquadFilter(); lp.frequency.value = 9000; lp.connect(duckG);
    echo = G(1); echo.connect(lp); const dl = ac.createDelay(1), df = ac.createBiquadFilter(), fb = G(.28), wet = G(.2); dl.delayTime.value = .36; df.frequency.value = 1700; echo.connect(dl); dl.connect(df).connect(wet).connect(lp); df.connect(fb).connect(dl);   // un eco corto da aire a la melodía
    nb = ac.createBuffer(1, SR * 3, SR); const d = nb.getChannelData(0); let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527; d[i] = (a + b + c + w * .1848) * .16; }   // rosa: menos siseo que el blanco
    for (let i = 0, n = SR * .1, z = d.length - n; i < n; i++) d[z + i] *= 1 - i / n, d[i] *= i / n;   // sin chasquido al dar la vuelta
    const L = Object.keys(INS), one = () => { build(L.shift()); if (L.length) setTimeout(one); else next = now() + .15; }; next = Infinity; one(); waveAt = now() + 1.5;   // de uno en uno, para no dar un tirón al primer toque
  },
  set(k, v) { on[k] = v; try { for (const n in on) localStorage.setItem('pique.' + n, on[n] ? 1 : 0); } catch {} level(); }, toggle() { const v = !A.on; A.set('snd', v); A.set('mus', v); return v; },   // toggle: todo a la vez (tecla M)
  sync() { read(); level(); },   // otra ventana lo ha cambiado
  hold(p) { held = p; if (ac) p ? ac.suspend() : ac.resume(); },
  play(p) { const was = mode; mode = p; hot = false; if (p === 'end') return; rest = p === 'count' ? Infinity : 0; if (p === 'play' && was !== p || was === 'count') step = 0; },   // en la cuenta atrás la música calla, y entra de golpe con la partida
  fever() { hot = true; duck(.35, .5); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => mar(n, .42, i * .055)); },
  cast() { air(420, .3, .5, { type: 'bandpass', to: 1500, in: .1, q: 1.2 }); for (let i = 0; i < 4; i++) wood(1.5 + i * .12, .07, .05 + i * .045); }, plop() { splash(.15, .3); bub(330, .2, .06); },
  bite() { duck(.45, .35); splash(.4, .32); mar(12, .5); mar(19, .5, .09); wood(1.4, .3); },
  hook() { cue(7, .35); cue(12, .35, .05); }, tick() { wood(1.15, .32); }, strain() { tone(125, .38, .2, { type: 'sawtooth', to: 185, cut: 620, in: .06, vib: 19 }); }, miss() { mar(4, .3); mar(-1, .3, .13); bubs(3, .1, .05); },
  count(n) { if (n > 0) { mar(-5, .5); wood(.8, .3); } else { mar(7, .5); mar(12, .5, .02); wood(1.2, .3); } }, hurry(s) { wood(s & 1 ? 1.25 : 1, .34); if (s <= 3) mar(12, .4); },
  land(p) { duck(.5, .4); splash(.7, .3); const c = CH[chord], n = [...c, c[1] + 12, c[2] + 12, c[3] + 12].slice(0, 3 + Math.min(4, p)); n.forEach((k, i) => mar(k, .38, .05 + i * .065)); if (p >= 4) for (let i = 0; i < 6; i++) tone(2093 * st([0, 4, 7, 12, 16, 7][i]), .35, .035, { at: .35 + i * .06, p: R(-.5, .5) }); },   // en el acorde que esté sonando
  sab() { duck(.5, .5); [0, 3, 6, 9, 6].forEach((n, i) => cue(n - 3, .4, i * .085)); },
  freeze() { duck(.5, .6); [0, 7, 12, 19, 24].forEach((n, i) => tone(1046 * st(n), .7, .11, { at: i * .05, p: i * .2 - .4 })); air(2200, .5, .12, { type: 'bandpass', to: 900, q: 2 }); }, crack() { air(2600, .07, .4, { type: 'bandpass', to: 1300, q: 1.2 }); tone(R(1500, 2300), .13, .08, { at: .01 }); wood(R(1.8, 2.3), .3); },
  snap() { duck(.4, .5); cue(0, .7); tone(520, .3, .22, { type: 'triangle', to: 75, cut: 1400 }); air(1700, .09, .4, { to: 500 }); bubs(4, .12, .15); }, puff() { duck(.5, .8); tone(62, 1.5, .22, { to: 36, in: .05 }); air(240, 1.6, .5, { to: 70, in: .06, rate: .5 }); },
  snip() { wood(2.6, .3); wood(3.1, .25, .035); tone(2500, .06, .05, { type: 'triangle' }); }, horn() { const f = R(135, 185), p = R(-.6, .6); [1, 1.006, 1.5].forEach(k => tone(f * k, .7, .1, { type: 'sawtooth', cut: 700, in: .07, p })); },
  gull() { const p = R(-.4, .4); for (let i = 0; i < 3; i++) { const at = i * .26, f = 1150 - i * 60; tone(f * .8, .09, .12, { type: 'triangle', to: f * 1.25, at, p }); tone(f * 1.25, .2, .2, { type: 'sawtooth', to: f * .72, at: at + .05, cut: 2300, p, vib: 26, in: .03 }); } },
  ring() { [0, 7, 12].forEach((n, i) => mar(n, .38, i * .07)); }, reel() { wood(R(1.5, 1.9), .3); }, knock() { wood(.55, .5); tone(150, .09, .25, { to: 85 }); },
  face(i) { [[9, 5, 9, 5, 9], [0, 4, 0, 4], [-9, -9, -10], [7, 5, 3, 0]][i].forEach((n, j) => i === 2 ? cue(n + 9, .45, j * .13) : mar(n, .36, j * .1)); },
  boom() { duck(.2, .7); tone(150, .6, .7, { to: 32, in: .003 }); air(1100, .75, .9, { to: 80 }); bubs(7, .12, .25, .6); },
  whistle() { duck(.15, 1.2); rest = now() + 14; for (const [at, d] of [[0, .15], [.21, .7]]) for (const f of [2050, 2140]) for (const [k, v] of [[1, .085], [2, .014]]) tone(f * k, d, v, { at, in: .015, vib: 32 }); splash(.6, .22); },   // la música espera al podio
  end() { rest = now() + 2.6; tone(98, .3, .4, { to: 50 }); [[0, 0], [4, .1], [7, .2], [12, .3], [7, .5], [12, .62], [16, .78], [19, .94], [24, .94]].forEach(([n, at]) => mar(n, .42, at)); [0, .3, .62, .94].forEach((at, i) => CH[['C', 'F', 'G', 'C'][i]].forEach((n, j) => cue(n, .24, at + j * .012))); },
  // momentos del final, con los mismos nombres que en Sports Roulette
  finBaja(ms) { duck(.3, ms / 1000); },
  fin(k, { rate = 1 } = {}) {
    const n = 12 * Math.log2(rate);
    if (k === 'fin') this.whistle();
    else if (k === 'cuenta') { for (let i = 0; i < 9; i++) wood((1 + i * .08) * rate, .12 + i * .02, i * .06); mar(7 + n, .45, .6); mar(19 + n, .3, .68); }
    else if (k === 'puesto') { wood(.8 * rate, .25); mar(2 + n, .4, .02); mar(7 + n, .4, .07); }
    else if (k === 'redoble') for (let i = 0; i < 38; i++) air(1900, .07, .08 + .3 * (i / 38) ** 1.6, { type: 'bandpass', q: .8, at: i * .045 });
    else if (k === 'campeon') this.end();
    else if (k === 'igual') { wood(1, .4); wood(1, .35, .11); }
    else if (k === 'dato') { mar(7 + n, .4, .05); mar(19 + n, .18, .05); }
    else if (k === 'open') { air(700, .16, .25, { type: 'bandpass', to: 2600, in: .05 }); mar(4, .25, .07); }
  },
  frame(pull, storm, cold = 0) {   // pull: 0–1, tensión al recoger; cold: con hielo la música suena como bajo el agua
    if (!ac || ac.state !== 'running') return; const t = now();
    if (pull && t > reelAt) { reelAt = t + .13 - pull * .065; wood(1.35 + pull * .8, .1 + pull * .08); }
    sea(t, storm); lp.frequency.setTargetAtTime(cold ? 480 : 9000 - storm * 6500, t, .15);
    if (next === Infinity) return; if (!on.mus || t < rest) { next = t + .06; return; } if (next < t) next = t + .04;
    const sp = 60 / (hot ? 146 : mode === 'play' ? 114 : 88) / 4;
    while (next < t + .14) { const s = step & 15; beat(next + (s & 1 ? sp * .14 : 0), s, (step >> 4) % 32); step++; next += sp; }
  },
};
