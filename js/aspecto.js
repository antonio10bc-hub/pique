// ASPECTO de cada jugador: piel, peinado y sombrero (el color de la camiseta es el suyo de la sala). Mismas listas que en Maleza. Sin DOM ni red.
export const PIELES = ['#fde0cb', '#f6c5a0', '#e0a677', '#c28658', '#99633f', '#75492f'];
export const PELOS = ['Corto', 'Melena', 'Rizado', 'Coletas'];   // mismo orden que PEINADOS en gorros.js
export const GORROS = ['Sin nada', 'Paja', 'Gorra', 'Vaquero', 'Lana', 'Boina', 'Safari', 'Pescador', 'Flores', 'Pañuelo', 'Casco', 'Mago', 'Oso',
  'Corona', 'Chistera', 'Vikingo', 'Pirata', 'Cresta', 'Tiburón', 'Pulpo', 'Hélice', 'Tarta', 'Ovni', 'Pato'];   // mismo orden que en gorros.js
export const TINTES = ['Rojo', 'Azul', 'Amarillo', 'Verde', 'Morado', 'Rosa', 'Turquesa', 'Naranja', 'Gris', 'Marrón', 'Lima', 'Añil', 'Chicle', 'Celeste', 'Topo', 'Salmón', 'Pistacho', 'Lavanda', 'Vainilla', 'Pizarra'];   // nombres de COLORS (rules.js)
const LISTAS = { pi: PIELES, pe: PELOS, so: GORROS }, vale = (k, v) => Number.isInteger(v) && v >= 0 && v < LISTAS[k].length;
const pica = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
// quien no ha elegido lleva uno que sale de su id, siempre el mismo
export function aspecto(p) { const h = pica(p.id), o = { pi: h % 6, pe: (h >>> 3) % 4, so: (h >>> 7) % GORROS.length }; for (const k in o) if (vale(k, p[k])) o[k] = p[k]; return o; }
export const ponAspecto = (p, a) => { for (const k in LISTAS) if (vale(k, a?.[k])) p[k] = a[k]; };
export const sanoAspecto = p => Object.keys(LISTAS).every(k => p[k] === undefined || vale(k, p[k]));   // puede faltar: salas de una versión anterior
