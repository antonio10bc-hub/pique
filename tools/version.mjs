// Huella de lo que se publica: si cambia algo del juego, cambia V. La escribe sola «npm test» (pretest); no se edita a mano.
import { createHash } from 'node:crypto'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), h = createHash('sha1');
const walk = d => readdirSync(new URL(d, root), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(f => f.isDirectory() ? walk(d + f.name + '/') : [d + f.name]);
// modulepreload: todos los módulos que carga la web, para que entren a la vez y no en cascada. Se escribe solo
const pre = [], sigue = f => { if (pre.includes(f)) return; pre.push(f); for (const m of readFileSync(new URL(f, root), 'utf8').matchAll(/^(?:import|export)[^'\n]* from '(\.[^']+)'/gm)) sigue(new URL(m[1], 'http://x/' + f).pathname.slice(1)); }; sigue('js/app.js');
const ix = new URL('index.html', root), h0 = readFileSync(ix, 'utf8'), three = /"three":"\.\/([^"]+)"/.exec(h0)[1], h1 = h0.replace(/<!--pre-->.*<!--\/pre-->/s, `<!--pre-->${[three, ...pre].map(f => `<link rel="modulepreload" href="${f}">`).join('')}<!--/pre-->`); if (h1 !== h0) writeFileSync(ix, h1);
const L = ['index.html', ...walk('js/'), ...walk('css/')].filter(f => /\.(html|js|css)$/.test(f) && f !== 'js/version.js');
for (const f of L) h.update(f).update(readFileSync(new URL(f, root))); writeFileSync(new URL('js/version.js', root), `export const V = '${h.digest('hex').slice(0, 8)}';\n`);
