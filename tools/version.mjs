// Huella de lo que se publica: si cambia algo del juego, cambia V. La escribe sola «npm test» (pretest); no se edita a mano.
import { createHash } from 'node:crypto'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), h = createHash('sha1'), L = ['index.html', ...readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js') && f !== 'version.js').sort().map(f => 'js/' + f), ...readdirSync(new URL('css/', root)).sort().map(f => 'css/' + f)];
for (const f of L) h.update(f).update(readFileSync(new URL(f, root))); writeFileSync(new URL('js/version.js', root), `export const V = '${h.digest('hex').slice(0, 8)}';\n`);
