// Junta só o que o app usa do nostr-tools em js/vendor/nostr.js. Uso: node scripts/build_nostr.mjs
import { build } from 'esbuild';

await build({
  stdin: {
    contents: `export { AbstractSimplePool } from 'nostr-tools/abstract-pool';
      export { finalizeEvent, getPublicKey, verifyEvent } from 'nostr-tools/pure';`,
    resolveDir: '.',
  },
  bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: 'js/vendor/nostr.js', legalComments: 'none',
  banner: { js: '// Gerado por scripts/build_nostr.mjs: nostr-tools (Unlicense) com @noble/curves, @noble/hashes e @scure/base (MIT, Paul Miller).' },
});
