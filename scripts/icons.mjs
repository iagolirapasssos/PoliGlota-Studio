// Lista os ícones usados no app e baixa a fonte só com eles.
// Uso: node scripts/icons.mjs          (mostra a lista)
//      node scripts/icons.mjs --fetch  (atualiza fonts/icons.woff2 e fonts/icons.txt)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const files = ['index.html', ...['js', 'js/views'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`))];
const names = new Set(['home', 'school', 'forum', 'bolt', 'insights', 'mic', 'extension', 'keyboard']);
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/icon\(([^()]*(?:\([^()]*\))?[^()]*)\)/g)) {
    const arg = m[1].split(/,\s*'ms-/)[0].replace(/===?\s*'[^']*'/g, '');
    for (const q of arg.matchAll(/'([a-z][a-z0-9_]+)'/g)) names.add(q[1]);
  }
  for (const m of s.matchAll(/class="ms[^"]*"[^>]*>([a-z_0-9]+)</g)) names.add(m[1]);
  for (const m of s.matchAll(/class="ms ms-sm">\$\{.*?'([a-z_]+)' : '([a-z_]+)'\}/g)) { names.add(m[1]); names.add(m[2]); }
  for (const m of s.matchAll(/icon: '([a-z_]+)'/g)) names.add(m[1]);
}
for (const m of readFileSync('js/views/practice.js', 'utf8').matchAll(/\['[^']+', '([a-z_]+)', '/g)) names.add(m[1]);
for (const m of readFileSync('js/views/quiz.js', 'utf8').matchAll(/\['[a-z]+', '[^']+', '([a-z_]+)', /g)) names.add(m[1]);
for (const u of JSON.parse(readFileSync('js/data/course_en.json', 'utf8')).units) names.add(u.icon);
export const icons = [...names].sort();

if (process.argv[1]?.endsWith('icons.mjs')) {
  console.log(icons.length, icons.join(' '));
  if (process.argv.includes('--fetch')) {
    const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
    const get = (url, out) => execFileSync('curl', ['-sSf', '-m', '60', '-A', ua, url, ...(out ? ['-o', out] : [])], { encoding: 'utf8' });
    const css = get(`https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,500,0..1,0&icon_names=${icons.join(',')}&display=block`);
    get(css.match(/url\(([^)]+)\)/)[1], 'fonts/icons.woff2');
    writeFileSync('fonts/icons.txt', `${icons.join('\n')}\n`);
  }
}
