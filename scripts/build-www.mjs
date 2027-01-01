import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const out = resolve(root, 'www');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const item of ['index.html', 'manifest.webmanifest', 'sw.js', 'public', 'css', 'js']) {
  cpSync(resolve(root, item), resolve(out, item), { recursive: true });
}

console.log('Built Capacitor web bundle in ./www');
