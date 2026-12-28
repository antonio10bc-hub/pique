// THREE A MEDIDA: vendor/three-<versión>-<huella>.min.js lleva solo las piezas de THREE que se usan en js/ y en las páginas de prueba (FIJAS: las que solo se nombran como T3.X). Pesa un tercio menos y arranca antes en móviles flojos.
// «npm run three» lo rehace; hace falta solo al usar una clase nueva (las pruebas avisan). Baja three y esbuild a una carpeta temporal.
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), VER = '0.160.0', FIJAS = ['Euler', 'Quaternion', 'Vector3'];
const walk = d => readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(d + '/' + f.name) : [d + '/' + f.name]);
const paginas = readdirSync(root).filter(f => f.endsWith('.html')), T = f => readFileSync(path.join(root, f), 'utf8');
export const usadas = () => [...new Set([...walk('js'), ...paginas].filter(f => /\.(js|html)$/.test(f)).flatMap(f => [...T(f).matchAll(/\bTHREE\.([A-Z]\w+)/g)].map(m => m[1])).concat(FIJAS))].sort();
export const archivo = () => /"three":"\.\/(vendor\/[^"]+)"/.exec(T('index.html'))[1];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tmp = mkdtempSync(path.join(tmpdir(), 'three-')), sh = (c, a) => execFileSync(c, a, { cwd: tmp, stdio: 'inherit', shell: process.platform === 'win32' });
  writeFileSync(tmp + '/package.json', '{"private":true}'); sh('npm', ['i', '--silent', '--no-audit', '--no-fund', `three@${VER}`, 'esbuild@0.25']); writeFileSync(tmp + '/e.js', `export { ${usadas().join(', ')} } from 'three';`);
  sh('npx', ['esbuild', 'e.js', '--bundle', '--minify', '--format=esm', '--log-level=warning', '--outfile=three.js']); const s = readFileSync(tmp + '/three.js'), viejo = archivo(), nuevo = `vendor/three-${VER.split('.')[1]}-${createHash('sha1').update(s).digest('hex').slice(0, 8)}.min.js`;   // nombre nuevo si cambia: vendor/ se guarda un año en el móvil
  writeFileSync(path.join(root, nuevo), s); for (const f of paginas) writeFileSync(path.join(root, f), T(f).replaceAll(viejo, nuevo)); if (viejo !== nuevo && existsSync(path.join(root, viejo))) rmSync(path.join(root, viejo)); rmSync(tmp, { recursive: true }); console.log(`${nuevo}: ${(s.length / 1024).toFixed(0)} KB, ${usadas().length} piezas`);
}
