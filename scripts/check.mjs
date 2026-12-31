// Confere o conteúdo e os arquivos do app. Uso: npm run check
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { icons } from './icons.mjs';
import { compare, best, tiles } from '../js/compare.js';

const errors = [];
const bad = (m) => errors.push(m);
const json = (f) => JSON.parse(readFileSync(f, 'utf8'));
const LANGS = ['en', 'es', 'fr', 'zh', 'ko'];

// 1. Curso: mesmas lições em todos os idiomas, tudo preenchido, nada repetido
const ids = {};
let total = 0;
for (const lang of LANGS) {
  const { units } = json(`js/data/course_${lang}.json`);
  const lessons = units.flatMap((u) => u.lessons);
  ids[lang] = lessons.map((l) => l.id).join();
  total = lessons.length;
  if (new Set(lessons.map((l) => l.id)).size !== lessons.length) bad(`${lang}: há lições com o mesmo id`);
  const talks = new Set();
  for (const l of lessons) {
    const where = `${lang} ${l.id}`;
    if (!l.title || !l.other) bad(`${where}: falta título ou personagem`);
    if (l.lines.length < 4) bad(`${where}: conversa curta demais`);
    if (l.vocab.length < 2) bad(`${where}: poucas palavras`);
    for (const [native, roman, pt] of [...l.lines, ...l.vocab]) {
      if (!native?.trim() || !pt?.trim()) bad(`${where}: frase vazia`);
      if ((lang === 'zh' || lang === 'ko') && !roman?.trim()) bad(`${where}: sem pronúncia em "${native}"`);
      if (lang === 'zh' && !/\p{Script=Han}/u.test(native)) bad(`${where}: "${native}" não está em chinês`);
      const built = tiles(native, lang).map((t) => t.replace(/^[¿¡]+|[.,!?;:。，！？；：…]+$/gu, '')).filter(Boolean).join(lang === 'zh' ? '' : ' ');
      if (compare(native, built, lang).score !== 100) bad(`${where}: a frase montada não confere em "${native}"`);
      if (lang === 'ko' && !/\p{Script=Hangul}/u.test(native)) bad(`${where}: "${native}" não está em coreano`);
    }
    const key = l.lines.map((x) => x[0]).join('|');
    if (talks.has(key)) bad(`${where}: conversa repetida`);
    talks.add(key);
  }
}
if (new Set(Object.values(ids)).size !== 1) bad('Os idiomas têm lições diferentes');
if (total < 200) bad(`Só ${total} lições por idioma`);

// 2. Imports, arquivos do modo sem internet e ícones
const js = ['js', 'js/views'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`));
for (const f of js) {
  for (const m of readFileSync(f, 'utf8').matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) {
    const target = path.join(path.dirname(f), m[1]);
    if (!existsSync(target)) bad(`${f} importa ${m[1]}, que não existe`);
  }
}
const sw = readFileSync('sw.js', 'utf8');
const assets = new Function(`${sw.match(/const ASSETS = \[[\s\S]*?\n\];/)[0]} return ASSETS;`)();
for (const a of assets) if (a !== './' && !existsSync(a)) bad(`sw.js guarda ${a}, que não existe`);
for (const f of js) if (!assets.includes(`./${f}`) && !f.endsWith('transcribe.js')) bad(`sw.js não guarda ${f}`);
const inFont = new Set(readFileSync('fonts/icons.txt', 'utf8').trim().split('\n'));
for (const i of icons) if (!inFont.has(i)) bad(`O ícone ${i} não está na fonte. Rode: node scripts/icons.mjs --fetch`);

// 3. Interface sem emojis
for (const f of [...js, 'index.html', 'css/styles.css', ...LANGS.map((l) => `js/data/course_${l}.json`)]) {
  const m = readFileSync(f, 'utf8').match(/\p{Extended_Pictographic}/gu)?.filter((c) => !'©®™'.includes(c));
  if (m) bad(`${f} tem emoji: ${[...new Set(m)].join(' ')}`);
}

// 4. A correção da fala aceita o jeito natural de falar e recusa o que está errado
const CASES = [
  ['en', "I'm from Brazil.", 'i am from brazil', 100, 100],
  ['en', 'It costs 25 dollars.', 'it costs twenty five dollars', 100, 100],
  ['en', 'Can I have a coffee, please?', 'can i have a coffee', 65, 95],
  ['en', 'Can I have a coffee, please?', 'where is the station', 0, 40],
  ['fr', "Je m'appelle Paul.", 'je m’appelle paul', 100, 100],
  ['fr', 'Il est 7h30.', 'il est sept heures trente', 80, 100],
  ['es', 'Son las 7:30.', 'son las siete y media', 100, 100],
  ['es', '¿Cuánto cuestan 35 boletos?', 'cuanto cuestan treinta y cinco boletos', 100, 100],
  ['es', '¿Dónde está el baño?', 'quiero un café', 0, 30],
  ['zh', '我想喝咖啡。', '我想喝咖啡', 100, 100],
  ['zh', '我想喝咖啡。', '你好', 0, 30],
  ['ko', '커피 한 잔 주세요.', '커피한잔주세요', 100, 100],
];
for (const [lang, want, said, min, max] of CASES) {
  const { score } = compare(want, said, lang);
  if (score < min || score > max) bad(`compare ${lang}: "${said}" para "${want}" deu ${score}, esperado de ${min} a ${max}`);
}
if (best('Good morning.', ['good warning', 'good morning'], 'en').score !== 100) bad('best não escolhe a melhor alternativa');

if (errors.length) {
  console.error(errors.slice(0, 40).join('\n'), `\n${errors.length} problema(s)`);
  process.exit(1);
}
console.log(`Tudo certo: ${total} lições novas em cada um dos ${LANGS.length} idiomas, ${js.length} arquivos e ${icons.length} ícones conferidos.`);
