// ASPECTO del mar en cada ronda (los nombres, en MARES de rules.js). Solo cambian colores y luz: se pesca igual en todos.
// agua: honda, media-honda, media, clara y espuma · sol: color y fuerza · cielo: color y fuerza · pez: color de TODAS las siluetas, para que siempre se vean
export const TEMAS = {
  dia: { agua: [0x1573ae, 0x2089c2, 0x40acdc, 0x9adff0, 0xfffaf0], sol: [0xfff0d0, 1.7], cielo: [0xfffaf0, 2.31], pez: 0x031c38 },
  esmeralda: { agua: [0x0b5f5c, 0x12796f, 0x2aa287, 0x93e2bd, 0xf7fff4], sol: [0xfff6d0, 1.7], cielo: [0xf6fff2, 2.31], pez: 0x02302f },
  atardecer: { agua: [0x44407f, 0x665596, 0xb8708f, 0xffb98a, 0xfff1dc], sol: [0xffb070, 1.84], cielo: [0xffdcc8, 2.04], pez: 0x1f1440 },
  noche: { agua: [0x0a1a42, 0x122c60, 0x1f4a88, 0x6ea3e0, 0xdcebff], sol: [0xa9c4ff, 1.29], cielo: [0xb4c8ff, 1.77], pez: 0x7ff5e6 },
  niebla: { agua: [0x4a6b78, 0x5f8490, 0x86a7ad, 0xc6d9d8, 0xffffff], sol: [0xf2f5f5, 1.22], cielo: [0xffffff, 2.72], pez: 0x172c38 },
};
export const tema = k => Object.hasOwn(TEMAS, k) ? TEMAS[k] : TEMAS.dia;
export const hex = n => '#' + n.toString(16).padStart(6, '0');
