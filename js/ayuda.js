// AYUDA «i»: tarjetas que se pasan con el dedo, cada una con una captura real y muy pocas palabras.
// pasos: [{ img, t: texto, x, y: dónde se toca, en % }]. Las imágenes no se piden hasta abrirla.
export function createHelp(box, pasos, { onOpen, onClose, onStep } = {}) {
  const track = box.querySelector('.help-track'), dots = box.querySelector('.help-dots'), next = box.querySelector('.help-next');
  let i = 0, back = null;
  function build() {
    track.innerHTML = pasos.map((p, n) => `<figure><div class="shot"><img src="${p.img}" alt="" width="600" height="800">${p.x == null ? '' : `<i class="tap" style="left:${p.x}%;top:${p.y}%"></i>`}</div><figcaption><b>${n + 1}</b>${p.t}</figcaption></figure>`).join('');
    dots.innerHTML = pasos.map(() => '<i></i>').join('');
  }
  function mark(n) { i = n; [...dots.children].forEach((d, k) => d.classList.toggle('on', k === n)); next.textContent = n === pasos.length - 1 ? '¡Entendido!' : 'Siguiente'; }
  const go = (n) => track.scrollTo({ left: n * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const api = {
    open() { if (!box.hidden) return; if (!track.children.length) build(); back = document.activeElement; box.hidden = false; track.scrollLeft = 0; mark(0); next.focus({ preventScroll: true }); onOpen?.(); },
    close() { if (box.hidden) return; box.hidden = true; back?.focus?.({ preventScroll: true }); onClose?.(); },
  };
  track.addEventListener('scroll', () => { const n = Math.round(track.scrollLeft / track.clientWidth); if (n !== i && n >= 0 && n < pasos.length) { mark(n); onStep?.(); } }, { passive: true });
  next.addEventListener('click', () => { if (i < pasos.length - 1) go(i + 1); else api.close(); });
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.help-close')) api.close(); });
  addEventListener('keydown', (e) => { if (box.hidden) return; if (e.key === 'Escape') api.close(); if (e.key === 'ArrowRight' && i < pasos.length - 1) go(i + 1); if (e.key === 'ArrowLeft' && i) go(i - 1); });
  return api;
}
