// Junta o que os aplicativos de celular usam do Capacitor em js/vendor/native.js e copia o Hanzi Writer.
// Uso: node scripts/build_native.mjs
import { build } from 'esbuild';
import { copyFileSync } from 'node:fs';

await build({
  stdin: { contents: "export { registerPlugin } from '@capacitor/core';", resolveDir: '.' },
  bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: 'js/vendor/native.js', legalComments: 'none',
  banner: { js: '// Gerado por scripts/build_native.mjs: @capacitor/core (MIT, Drifty Co.).' },
});
copyFileSync('node_modules/hanzi-writer/dist/hanzi-writer.min.js', 'js/vendor/hanzi-writer.min.js');
