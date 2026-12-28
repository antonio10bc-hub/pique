// PEINADOS Y SOMBREROS del muñeco, traídos de Maleza (tools/arte/modelos.js). Se escriben en cuadros de su cabeza, de 16 × 15 × 15 con el origen en
// la barbilla, y aquí se pasan a las cajas de voxel.js. c es el color del jugador.
const SX = .04625, SY = .044, Y0 = .03;
const tono = (c, k) => { const f = s => Math.max(0, Math.min(255, Math.round((c >> s & 255) * k))); return f(16) << 16 | f(8) << 8 | f(0); };
const BLANCO = 0xfff6e6, ORO = 0xf7c23c, PAJA = 0xf6d482, CUERO = 0xb9784a, OJO = 0x2b1b17, NEGRO = 0x3a3344, GRIS = 0x7f95ad, ROSA = 0xe8629f, PATO = 0xffd23c, PELO = [0x7a4526, 0xa5622f, 0x3a2418, 0xec7c2e];
const caja = ([a, b, d, e, f, g, col], k = 1) => [(e - a + 1) * SX * k, (f - b + 1) * SY, (g - d + 1) * SY * k, col, (a + e + 1) / 2 * SX * k, Y0 + (b + f + 1) / 2 * SY, (d + g) / 2 * SY * k];
const par = (a, b, d, e, f, g, col) => [[a, b, d, e, f, g, col], [-1 - e, b, d, -1 - a, f, g, col]];   // lo mismo a los dos lados
const t = (w, y0, y1, h, col) => [-w, y0, -h, w - 1, y1, h - 1, col];   // centrada en la cabeza
const PEINADOS = [
  () => [],
  c => par(-10, -3, -8, -7, 13, 0, PELO[1]),
  c => [[-10, 11, -9, 9, 19, 5, PELO[2]], [-7, 20, -7, 6, 21, 4, PELO[2]], [-10, 5, -10, 9, 12, -5, PELO[2]]],
  c => [...par(-14, 4, -4, -10, 11, 2, PELO[3]), ...par(-10, 9, -3, -9, 12, 1, c)],
];
const FLOR = [0xffffff, 0xf08a3a, ORO, 0xf0789a, 0x9a7ae0];
const MODELOS = [   // [desde qué altura tapa el pelo, cajas]
  [99, () => []],
  [13, c => [t(14, 13, 14, 13, PAJA), t(11, 15, 17, 10, c), t(10, 18, 21, 9, PAJA)]],
  [13, c => [t(10, 13, 20, 10, c), [-8, 13, 10, 7, 14, 16, tono(c, .8)], t(2, 21, 21, 2, BLANCO), [-3, 15, 10, 2, 18, 10, BLANCO]]],
  [13, c => [t(11, 13, 14, 13, CUERO), t(11, 15, 17, 10, c), t(10, 18, 22, 8, CUERO), ...par(-16, 14, -10, -12, 16, 9, tono(CUERO, 1.1)), [-2, 15, 10, 1, 18, 10, ORO]]],
  [11, c => [t(11, 11, 15, 11, BLANCO), t(10, 16, 21, 10, c), t(3, 22, 25, 3, BLANCO)]],
  [13, c => [t(10, 13, 14, 10, tono(c, .8)), [-15, 15, -11, 9, 18, 11, c], [-4, 19, -1, -3, 20, 0, tono(c, .8)]]],
  [13, c => [t(14, 13, 14, 13, 0xeedcae), t(11, 15, 16, 10, c), t(10, 17, 20, 9, 0xf6e7c2), t(6, 21, 22, 6, 0xf6e7c2), [-2, 15, 10, 1, 18, 10, ORO]]],
  [11, c => [t(14, 11, 12, 13, tono(c, .84)), t(11, 13, 15, 10, BLANCO), t(10, 16, 20, 9, c)]],
  [99, () => [t(10, 14, 15, 10, 0x5fa83f), ...[[-8, 9], [-1, 10], [6, 9], [9, 2], [9, -6], [-10, 2], [-10, -6], [-4, -10], [4, -10]].flatMap(([x, z], i) => [[x - 2, 13, z - 1, x + 1, 16, z + 1, FLOR[i % 5]], ...z > 5 ? [[x - 1, 14, z + 2, x, 15, z + 2, i === 2 ? 0xd9742c : ORO]] : x > 8 ? [[x + 2, 14, z, x + 2, 15, z, ORO]] : []])]],   // la corona va sobre el pelo
  [12, c => [t(10, 12, 18, 10, c), t(8, 19, 19, 8, c), ...[[-8, 16], [-3, 13], [1, 17], [5, 14]].map(([x, y]) => [x, y, 10, x + 1, y + 1, 10, BLANCO]), ...[[16, -6], [13, -1], [16, 4]].map(([y, z]) => [10, y, z, 10, y + 1, z + 1, BLANCO]), [-13, 7, -8, -11, 13, -4, tono(c, .84)]]],
  [12, c => [t(11, 12, 13, 11, 0x43363a), t(11, 14, 19, 10, c), t(8, 20, 21, 9, c), [-2, 14, 10, 1, 19, 11, BLANCO], [-2, 20, -10, 1, 22, 9, BLANCO]]],
  [13, () => [t(14, 13, 14, 13, 0x7450cc), t(10, 15, 16, 9, ORO), t(9, 17, 19, 8, 0x8460de), t(6, 20, 22, 5, 0x8460de), t(3, 23, 25, 2, 0x8460de), [-2, 15, 9, 1, 17, 9, BLANCO]]],
  [12, c => [t(11, 12, 20, 10, CUERO), ...par(-12, 21, -2, -7, 24, 1, CUERO), ...par(-11, 21, 2, -8, 22, 2, 0xf6c79c), ...par(-8, 17, 10, -6, 19, 10, OJO), ...par(-13, 2, -2, -11, 11, 1, c), [-4, 13, 10, 3, 16, 11, 0xf6c79c], [-2, 15, 12, 1, 16, 12, OJO]]],
  // extravagantes
  [12, c => [t(10, 12, 15, 10, ORO), ...[-10, -2, 6].flatMap(x => [[7, 9], [-10, -8]].flatMap(([a, b]) => [[x, 16, a, x + 3, 20, b, ORO], [x + 1, 21, a + 1, x + 2, 22, a + 2, c]])), ...par(-10, 16, -2, -8, 20, 1, ORO), ...par(-9, 21, -1, -8, 22, 0, c), [-2, 13, 10, 1, 15, 10, c], ...par(-8, 13, 10, -6, 14, 10, 0x4f9fe8)]],   // corona
  [13, c => [t(14, 13, 14, 13, NEGRO), t(10, 15, 18, 10, c), t(9, 19, 30, 9, NEGRO)]],   // chistera
  [12, () => [t(11, 12, 14, 11, 0x7d5a3a), t(10, 15, 20, 10, 0xaab4c2), t(7, 21, 22, 7, 0xaab4c2), [-2, 15, 10, 1, 21, 10, ORO], ...par(-17, 14, -3, -12, 18, 1, BLANCO), ...par(-21, 17, -3, -18, 23, 1, BLANCO), ...par(-20, 24, -2, -18, 28, 0, PAJA)]],   // vikingo
  [13, c => [t(9, 13, 19, 9, NEGRO), ...[[6, 9], [-10, -7]].flatMap(([a, b]) => [[-16, 13, a, 15, 17, b, NEGRO], [-12, 18, a, 11, 21, b, NEGRO], [-6, 22, a, 5, 24, b, NEGRO]]), [-16, 13, 10, 15, 13, 10, ORO], [-3, 17, 10, 2, 21, 10, BLANCO], [-2, 15, 10, 1, 16, 10, BLANCO], ...par(-3, 18, 11, -2, 19, 11, OJO), [10, 18, -2, 13, 26, 1, c], [12, 25, -2, 17, 28, 1, c]]],   // pirata
  [-8, () => [[6, 9, 21, 0xf0503c, 13], [2, 5, 25, 0xf08a3a, 14], [-2, 1, 28, ORO, 14], [-6, -3, 27, 0x5fc25a, 14], [-10, -7, 23, 0x4f9fe8, 8], [-13, -11, 17, 0x9a7ae0, 3]].map(([a, b, y, k, y0]) => [-2, y0, a, 1, y, b, k])],   // cresta: con la cabeza rapada
  [13, () => [t(11, 13, 21, 11, GRIS), [-8, 16, 11, 7, 20, 16, GRIS], [-7, 14, 11, 6, 15, 15, BLANCO], ...[-9, -5, -1, 3, 7].map(x => [x, 11, 9, x + 1, 12, 10, 0xffffff]), ...[-7, -2, 3].flatMap(z => par(-11, 11, z, -10, 12, z + 1, 0xffffff)), ...par(-12, 17, 4, -12, 19, 6, OJO), ...par(-19, 14, -5, -12, 15, 0, GRIS), [-1, 22, -8, 0, 25, 2, GRIS], [-1, 26, -8, 0, 29, -3, GRIS], [-2, 15, -18, 1, 20, -12, GRIS], [-1, 13, -22, 0, 27, -19, GRIS]]],   // tiburón que se come la cabeza
  [12, () => [t(11, 12, 15, 11, ROSA), t(10, 16, 25, 10, ROSA), t(8, 26, 27, 8, ROSA), ...par(-8, 17, 10, -3, 22, 10, 0xffffff), ...par(-5, 17, 11, -4, 20, 11, OJO), ...[-9, -2, 5].flatMap(z => [...par(-14, 5, z, -12, 14, z + 3, ROSA), ...par(-18, 3, z, -15, 6, z + 3, tono(ROSA, .85))]), ...[-8, -2, 4].flatMap(x => [[x, 5, -14, x + 3, 14, -12, ROSA], [x, 3, -18, x + 3, 6, -15, tono(ROSA, .85)]])]],   // pulpo
  [13, c => [...[[-10, -10, 0xf0503c], [0, -10, 0x4f9fe8], [-10, 0, ORO], [0, 0, 0x5fc25a]].flatMap(([x, z, k]) => [[x, 13, z, x + 9, 18, z + 9, k], [x < 0 ? -8 : 0, 19, z < 0 ? -8 : 0, x < 0 ? -1 : 7, 20, z < 0 ? -1 : 7, k]]), [-8, 13, 10, 7, 14, 16, c], t(1, 21, 24, 1, OJO), [-16, 25, -3, -2, 26, 0, 0xf0503c], [1, 25, -1, 15, 26, 2, 0x4f9fe8], [-2, 25, -2, 1, 27, 1, ORO]]],   // hélice
  [13, c => [t(14, 13, 13, 14, 0xdfe6ee), t(11, 14, 18, 11, 0xf6a6c4), t(12, 19, 20, 12, 0xfffaf0), ...[[-10, 16], [-5, 17], [0, 15], [6, 17]].flatMap(([x, y]) => [[x, y, 11, x + 2, 18, 11, 0xfffaf0], [11, y, x, 11, 18, x + 2, 0xfffaf0], [-12, y, x, -12, 18, x + 2, 0xfffaf0]]), t(7, 21, 23, 7, 0x8a5a36), t(8, 24, 25, 8, c), ...[[-6, 3], [-1, -1], [4, 3]].flatMap(([x, z]) => [[x, 26, z, x + 1, 29, z + 1, 0x4f9fe8], [x, 30, z, x + 1, 31, z + 1, 0xffb23e]])]],   // tarta con velas
  [12, () => [t(10, 12, 15, 10, 0x5d6880), [-19, 16, -11, 18, 18, 10, 0xb6c0d0], [-11, 16, -19, 10, 18, 18, 0xb6c0d0], [-15, 16, -15, 14, 18, 14, 0xb6c0d0], ...[-9, -2, 5].flatMap((x, i) => [[x, 16, 19, x + 2, 17, 19, [0xf0503c, ORO, 0x5fc25a][i]], ...par(-20, 16, x, -20, 17, x + 2, [0xf0503c, ORO, 0x5fc25a][i])]), t(9, 19, 20, 9, 0x7fe3ee), [-6, 21, -5, 5, 28, 4, 0x7ed957], ...par(-5, 23, 5, -2, 26, 5, OJO), ...par(-5, 29, -1, -4, 31, 0, 0x7ed957)]],   // ovni con su marciano
  [13, () => [t(12, 13, 14, 12, 0x6fc8ec), [-9, 15, -9, 8, 21, 8, PATO], [-5, 22, -1, 4, 30, 8, PATO], [-3, 23, 9, 2, 25, 13, 0xf08a3a], ...par(-4, 27, 9, -3, 28, 9, OJO), [-4, 19, -14, 3, 25, -10, PATO], ...par(-11, 16, -6, -10, 20, 4, tono(PATO, .9))]],   // pato de goma en su charco
];
export const gorro = (so, c) => MODELOS[so][1](c).map(q => caja(q, 1.015));   // un pelo más grande que la cabeza, para que no se pisen las caras
// el pelo que asomaría por encima del sombrero se corta donde empieza
export const pelo = (pe, so, c) => { const top = MODELOS[so][0] - 1; return [[-9, 13, -8, 8, 17, 8, PELO[pe]], [-9, 5, -9, 8, 17, -6, PELO[pe]], ...PEINADOS[pe](c)].filter(q => q[1] <= top).map(q => caja([...q.slice(0, 4), Math.min(q[4], top), ...q.slice(5)])); };
