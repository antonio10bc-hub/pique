// CARITAS para contestar a quien te fastidia: dibujos de 11×11 cuadros, en el mismo orden que CARAS de rules.js.
// y: amarillo · n: tinta · w: blanco · r: rojo · b: lágrima · o: sombra
const COL = { y: '#ffcf4a', n: '#3d2b1f', w: '#ffffff', r: '#ff6b57', b: '#5fc4e8', o: '#f0a92e' };
const D = [
  ['...yyyyy...', '.yyyyyyyyy.', '.yynyyynyy.', 'yynynynynyy', 'yyyyyyyyyyy', 'yynnnnnnnyy', 'yynwwwwwnyy', 'yyynrrrnyyy', '.yyynnnyyy.', '.oyyyyyyyo.', '...ooooo...'],
  ['...yyyyy...', '.yyyyyyyyy.', '.ywwyyynny.', 'yywnyyyyyyy', 'yywnyyyyyyy', 'yyyyyyyyyyy', 'yynnnnnnnyy', 'yyyyrrryyyy', '.yyyrrryyy.', '.oyyrrryyo.', '...ooooo...'],
  ['...rrrrr...', '.rrrrrrrrr.', '.nnrrrrrnn.', 'rrnnrrrnnrr', 'rrwnrrrnwrr', 'rrrrrrrrrrr', 'rrrrnnnrrrr', 'rrrnrrrnrrr', '.rrnrrrnrr.', '.orrrrrrro.', '...ooooo...'],
  ['...yyyyy...', '.yyyyyyyyy.', '.yynyyynyy.', 'yynyyyyynyy', 'ynnnyyynnny', 'yybyyyyybyy', 'yybynnnybyy', 'yybnrrrnbyy', '.ybnnnnnby.', '.obyyyyybo.', '...ooooo...'],
];
export const cara = i => `<svg class="cara" viewBox="0 0 11 11" shape-rendering="crispEdges" aria-hidden="true">${D[i].map((r, y) => [...r].map((c, x) => c === '.' ? '' : `<path fill="${COL[c]}" d="M${x} ${y}h1v1h-1z"/>`).join('')).join('')}</svg>`;
export const DICE = ['Risa', 'Burla', 'Enfado', 'Llanto'], HACE = ['se ríe de ti', 'te saca la lengua', 'se ha enfadado contigo', 'llora por tu culpa'];
