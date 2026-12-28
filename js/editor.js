// TU PERSONAJE, el mismo editor de Sports Roulette: nombre, camiseta, piel, peinado y sombrero. Se ve andando y cada cambio se aplica al momento.
// Los colores que ya lleva otra persona salen tachados. El muñeco lo pinta cabeza.js en un lienzo normal, sin 3D.
import { PIELES, PELOS, GORROS, TINTES, aspecto } from './aspecto.js';
import { cabeza, cuerpo, encaja, pinta as cajas } from './cabeza.js';
import { gorro } from './gorros.js';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, num = c => parseInt(c.slice(1), 16);
// el retrato: el muñeco andando y las miniaturas, de una en una para no parar el móvil
function createRetrato(k) {
  const g = k.getContext('2d', { willReadFrequently: true }), W = k.width, cola = new Map(); let p = null, a = null, t = 0, ult = 0, id = 0, salto = 0;
  const frame = n => {
    id = requestAnimationFrame(frame); const [m] = cola.keys(); if (m) { const f = cola.get(m); cola.delete(m); f(); return; }
    const dt = n - ult; if (!p || dt < 45 || quieto && salto <= 0) return; ult = n; t += Math.min(.1, dt / 1000); salto = Math.max(0, salto - dt / 1000);
    const y = quieto ? 0 : Math.sin(Math.min(1, salto / .3) * Math.PI) * .16; g.putImageData(cajas(cuerpo(p.color, a, quieto ? null : t * 6), W, W, W * .37, W / 2, W * (.93 - y * .37), .5 + (quieto ? 0 : Math.sin(t * .8) * .35), .12), 0, 0);
  };
  id = requestAnimationFrame(frame);
  return { viste(q, b) { p = q; a = b; salto = .3; }, mini(c, color, b, solo) { cola.set(c, () => encaja(c, solo ? gorro(b.so, num(color)) : cabeza(num(color), b))); }, fuera() { cancelAnimationFrame(id); cola.clear(); } };
}
export function createEditor(box, { COLORS, nombres = TINTES, mine, room, look, name, snd, onClose }) {
  let ret = null, firma = '', nom = '', vuelve = null; const $ = s => box.querySelector(s);
  const boton = (n, on, no, m = '') => `<button aria-label="${n}" aria-pressed="${on}" class="${on ? 'on' : ''}" ${m && `style="--m:${m}"`} ${no ? 'disabled' : ''}></button>`;
  const marca = (g, i) => [...$(`[data-g=${g}]`).children].forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
  // cambia solo lo que hace falta: así no se pierde el foco ni se cortan los toques
  function pinta() {
    if (box.hidden) return; const p = mine(); if (!p) return cierra(false); const a = aspecto(p), usa = room().players.filter(q => q !== p).map(q => q.color), f = [p.color, a.pi, a.pe, a.so, usa].join('|'); if (f === firma) return;
    const [c0, pi0] = firma.split('|'), tinte = c0 !== p.color || +pi0 !== a.pi || !firma; firma = f; $('.pj-ve').style.setProperty('--c', p.color);
    [...$('[data-g=color]').children].forEach((b, i) => { const no = usa.includes(COLORS[i]); b.disabled = no; b.setAttribute('aria-label', nombres[i] + (no ? ', ya lo lleva otra persona' : '')); });
    marca('color', COLORS.indexOf(p.color)); marca('pi', a.pi); marca('pe', a.pe); marca('so', a.so);
    if (ret && tinte) { [...$('[data-g=pe]').children].forEach((b, i) => ret.mini(b.firstChild, p.color, { ...a, pe: i, so: 0 })); [...$('[data-g=so]').children].forEach((b, i) => i && ret.mini(b.firstChild, p.color, { ...a, so: i }, true)); }
    ret?.viste(p, a);
  }
  function abre() {
    const p = mine(); if (!p || !box.hidden) return; vuelve = document.activeElement; nom = p.name; firma = ''; box.hidden = false; snd('abre');
    box.innerHTML = `<div class="card pj" role="dialog" aria-label="Tu personaje"><div class="pj-ve"><canvas width="400" height="400" aria-hidden="true"></canvas></div><div class="pj-in">
      <input id="pj-n" class="input" maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Tu nombre" value="${esc(nom)}">
      <h3>Camiseta</h3><div class="mues" data-g="color">${COLORS.map((c, i) => boton(nombres[i], false, false, c)).join('')}</div>
      <h3>Piel</h3><div class="mues" data-g="pi">${PIELES.map((c, i) => boton(`Tono de piel ${i + 1}`, false, false, c)).join('')}</div>
      <h3>Peinado</h3><div class="gorros" data-g="pe">${PELOS.map(n => boton(n)).join('')}</div>
      <h3>Sombrero</h3><div class="gorros" data-g="so">${GORROS.map(n => boton(n)).join('')}</div></div><div class="game-foot"><button class="btn gold big" id="pj-x">Listo</button></div></div>`;
    ret = createRetrato($('canvas'));
    for (const [g, L] of [['pe', PELOS], ['so', GORROS]]) [...$(`[data-g=${g}]`).children].forEach((b, i) => { if (ret && (g === 'pe' || i)) { const k = document.createElement('canvas'); k.width = 120; k.height = 90; b.append(k); } else b.textContent = L[i]; });
    $('#pj-n').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); }; $('#pj-x').onclick = () => cierra(); pinta(); $('#pj-x').focus({ preventScroll: true });
  }
  function cierra(ok = true) {   // el nombre en blanco se queda como estaba
    if (box.hidden) return; const v = $('#pj-n').value.trim(); box.hidden = true; ret?.fuera(); ret = null; box.innerHTML = ''; snd('cierra'); if (ok && v && v !== nom) name(v); onClose?.(); if (vuelve?.isConnected) vuelve.focus({ preventScroll: true });
  }
  box.addEventListener('click', e => {
    if (e.target === box) return cierra(); const b = e.target.closest('[data-g] button'); if (!b) return; const g = b.parentNode.dataset.g, i = [...b.parentNode.children].indexOf(b);
    snd('elige'); look({ [g]: g === 'color' ? COLORS[i] : i }); pinta();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') cierra(); });
  return { abre, cierra, pinta, get abierto() { return !box.hidden; } };
}
