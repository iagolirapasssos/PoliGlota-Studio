// Separa só o que os aplicativos precisam. Uso: npm run www (celular) ou, na pasta desktop, npm run dist
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const out = process.argv[2] === 'desktop/app' ? 'desktop/app' : 'www';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'manifest.json', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'css', 'fonts', 'js', 'LICENSE']) cpSync(f, `${out}/${f}`, { recursive: true });
for (const f of ['transcribe.js', 'data/flash_extra.json', 'data/lab_extra.json']) rmSync(`${out}/js/${f}`, { force: true });
console.log(`${out}/ pronta`);
