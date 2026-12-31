// Abre todas as telas num navegador simulado, faz uma lição e uma conversa inteiras. Uso: npm test
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { WebSocket } from 'ws';

const problems = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => { if (!/Not implemented/.test(e.message)) problems.push(e.message); });
const html = readFileSync('index.html', 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: 'https://localhost/', pretendToBeVisual: true, virtualConsole: vc });
const { window } = dom;
const { document } = window;

// O que o navegador simulado não tem
window.matchMedia = () => ({ matches: false, addEventListener() {} });
window.scrollTo = () => {};
window.Element.prototype.scrollTo = () => {};
window.Element.prototype.scrollIntoView = () => {};
window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({})), set: (t, k, v) => { t[k] = v; return true; } });
const spoken = [];
window.speechSynthesis = { getVoices: () => [{ name: 'A', lang: 'en-US' }, { name: 'B', lang: 'en-US' }], addEventListener() {}, cancel() {}, speak(u) { spoken.push(u); setTimeout(() => u.onend?.(), 1); } };
window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
let voice = () => 'hello';
window.SpeechRecognition = class {
  start() {
    setTimeout(() => {
      const r = [{ transcript: voice() }];
      r.isFinal = true;
      this.onresult({ results: [r] });
      this.onend();
    }, 5);
  }
  stop() {}
  abort() { this.onend?.(); }
};
for (const k of ['window', 'document', 'localStorage', 'speechSynthesis', 'SpeechSynthesisUtterance', 'FormData', 'HTMLElement', 'Node', 'Event', 'CustomEvent']) {
  Object.defineProperty(globalThis, k, { value: k === 'window' ? window : window[k], configurable: true, writable: true });
}
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });
Object.defineProperty(globalThis, 'location', { value: window.location, configurable: true });
globalThis.Audio = class { addEventListener() {} play() { return Promise.resolve(); } pause() {} };
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
const release = {
  tag_name: 'v9.0.0',
  assets: ['windows.exe', 'mac.dmg', 'linux.deb', 'linux.AppImage', 'android.apk', 'play-store.aab', 'ios.ipa']
    .map((f) => ({ name: `PoliGlota-9.0.0-${f}`, size: 5e7, browser_download_url: `https://github.com/iagolirapasssos/PoliGlota-Studio/releases/download/v9.0.0/PoliGlota-9.0.0-${f}` }))
    .concat({ name: 'x-android.apk', size: 1, browser_download_url: 'https://example.com/x-android.apk' }).reverse(),
};
globalThis.fetch = async (url) => {
  if (String(url).startsWith('https://api.github.com/')) return { ok: true, json: async () => release };
  if (/^https?:/.test(url)) throw new Error('sem internet no teste');
  const text = readFileSync(url, 'utf8');
  return { ok: true, json: async () => JSON.parse(text), text: async () => text };
};
const realError = console.error;
console.error = (...a) => { problems.push(a.map((x) => x?.stack || x).join(' ')); };
process.on('unhandledRejection', (e) => problems.push(`promessa: ${e?.stack || e}`));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, what, ms = 4000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { const v = fn(); if (v) return v; await wait(5); }
  throw new Error(`Esperei e não veio: ${what}\n${document.getElementById('app').textContent.replace(/\s+/g, ' ').slice(0, 400)}`);
}
const app = document.getElementById('app');
const $ = (s) => app.querySelector(s);
async function visit(hash) {
  app.innerHTML = '';
  const same = window.location.hash === hash;
  window.location.hash = hash;
  if (same) window.dispatchEvent(new window.Event('hashchange'));
  await until(() => $('.page'), hash);
  await wait(15);
  assert(!/Não deu para abrir/.test(app.textContent), `${hash}: ${app.textContent.replace(/\s+/g, ' ')}`);
  assert(!/undefined|\[object|NaN/.test(app.textContent), `${hash} mostra texto quebrado: ${app.textContent.match(/.{30}(undefined|\[object|NaN).{30}/s)?.[0]}`);
  for (const b of app.querySelectorAll('button, a')) assert([...b.childNodes].map((c) => (c.classList?.contains('ms') ? '' : c.textContent)).join('').trim() || b.getAttribute('aria-label'), `${hash}: botão sem nome: ${b.outerHTML.slice(0, 120)}`);
  for (const i of app.querySelectorAll('input:not([type=hidden]), select, textarea')) assert(i.closest('label') || i.getAttribute('aria-label') || app.querySelector(`label[for="${i.id}"]`), `${hash}: campo sem nome: ${i.outerHTML.slice(0, 160)}`);
}

const { startRelay } = await import('./relay.mjs');
const relay = await startRelay();
const { useRelays, scoreOf } = await import('../js/ratings.js');
globalThis.WebSocket = WebSocket;
useRelays([relay.url]); // o teste nunca fala com a rede de verdade
const { state } = await import('../js/state.js');
const { loadCourse, mySide, sideOf, shareCode, readShareCode, saveCustom, parsePasted } = await import('../js/content.js');
await import('../js/app.js');
await until(() => $('.page'), 'primeira tela');
assert.equal(app.querySelectorAll('a[href^="#/"]').length >= 6, true, 'a primeira tela oferece os idiomas');

// 1. Todas as telas, em todos os idiomas
let screens = 0;
for (const lang of ['en', 'es', 'fr', 'zh', 'ko']) {
  for (const p of ['', '/learn', '/talk', '/practice', '/progress', '/mine', '/mine/new', '/mine/add', '/quiz', '/flashcards', '/lab', '/readings', '/exams', '/dictionary', '/m/1', '/roadmap', '/conversation', '/dialogues']) {
    await visit(`#/${lang}${p}`);
    screens++;
  }
}
await visit('#/settings');
await visit('#/media');
await visit('#/apps');
const files = [...document.querySelectorAll('[data-files] a')].map((a) => a.href);
if (files.length !== 6 || files.some((f) => !f.startsWith('https://github.com/iagolirapasssos/PoliGlota-Studio/releases/download/'))) throw new Error(`Downloads errados: ${files}`);

// 2. Todas as lições abrem
let lessons = 0;
for (const lang of ['en', 'es', 'fr', 'zh', 'ko']) {
  const course = await loadCourse(lang);
  assert(course.lessons.length >= 200, `${lang} tem ${course.lessons.length} lições`);
  for (const l of course.lessons) { await visit(`#/${lang}/lesson/${l.id}`); lessons++; }
}

// 3. Lição completa: ouvir, palavras, treinos, conversa por voz
const { compare } = await import('../js/compare.js');
const en = await loadCourse('en');
async function talk(lesson, me) {
  const mine = lesson.lines.filter((_, i) => sideOf(lesson, i) === me);
  let k = 0;
  voice = () => mine[Math.min(k++, mine.length - 1)].native;
  await until(() => app.querySelectorAll('.bubble').length === lesson.lines.length || $('.avatar.done'), 'fim da conversa', 20000);
  await until(() => $('.avatar.done'), 'tela final');
}
const lesson = en.lessons[0];
await visit(`#/en/lesson/${lesson.id}`);
$('[data-next]').click();
await until(() => $('.word-list'), 'palavras');
$('[data-next]').click();
let n = 0;
while (!$('[data-start]')) {
  assert(n++ < 30, 'os treinos não terminam');
  await until(() => $('.exercise') || $('[data-start]'), 'treino');
  if ($('.option')) $('.option').click();
  else if ($('.tile')) {
    while ($('.tiles .tile:not([disabled])')) $('.tiles .tile:not([disabled])').click();
    $('[data-ok]').click();
  }
  await until(() => $('.ex-result:not([hidden]) button'), 'resultado do treino');
  $('.ex-result button').click();
}
$('[data-start]').click();
await talk(lesson, mySide(lesson));
assert(state.lessonsDone[`en:${lesson.id}`], 'a lição ficou concluída');
assert(Object.keys(state.words.en).length >= 3, 'as palavras entraram na revisão');
assert.equal(state.chatDone[`en:${lesson.id}:${mySide(lesson)}`], 100, 'conversa por voz com nota cheia');

// Dar nota no fim da lição
$('.stars input[value="4"]').click();
await until(() => /Obrigado/.test($('.rating').textContent), 'nota enviada');
assert.equal(relay.events.length, 1);
await visit('#/en/learn');
$('[data-level="A1"]').click();
assert.match($(`[data-score="en:l:${lesson.id}"]`).textContent, /4,0 \(1\)/);
assert($('.unit .rating'), 'módulo começado pode receber nota');
$('.unit .rating input[value="5"]').click();
await until(() => scoreOf(`en:u:${lesson.unit}`).count === 1, 'nota do módulo');
await until(() => /5,0 \(1\)/.test($(`[data-score="en:u:${lesson.unit}"]`).textContent), 'média do módulo na tela');

// 3b. Poliglota: escolher as línguas e fazer uma lição inteira, com a conversa trocando de língua
await visit('#/poly');
assert.equal(app.querySelectorAll('[data-l][aria-pressed="true"]').length, 2);
$('[data-n="5"]').click();
assert.equal(app.querySelectorAll('[data-l][aria-pressed="true"]').length, 5);
$('[data-n="3"]').click();
assert.deepEqual(state.poly.langs, ['en', 'es', 'fr']);
$('[data-l="fr"]').click();
$('[data-l="ko"]').click();
assert.deepEqual(state.poly.langs, ['en', 'es', 'ko']);
const { loadPoly, polyExercises } = await import('../js/views/poly.js');
const all = ['en', 'es', 'fr', 'zh', 'ko'];
const poly = await loadPoly(all);
assert(poly.lessons.length >= 200);
for (let size = 2; size <= 5; size++) {
  for (const l of poly.lessons) {
    for (const ex of polyExercises(l, all.slice(5 - size))) {
      if (!ex.options) continue;
      const key = { pick: 'native', which: 'lang' }[ex.kind] || 'pt';
      const values = ex.options.map((o) => o[key]);
      assert(values.length >= 2 && new Set(values).size === values.length && values.includes(ex.item[key]), `${l.id} ${ex.kind}: ${values}`);
    }
  }
}
const pl = poly.lessons[0];
await visit(`#/poly/${pl.id}`);
assert.equal(app.querySelectorAll('.poly-row').length, pl.lines.length * 3);
$('[data-next]').click();
$('[data-next]').click();
n = 0;
while (!$('[data-start]')) {
  assert(n++ < 40, 'os treinos do Poliglota não terminam');
  await until(() => $('.exercise') || $('[data-start]'), 'treino do Poliglota');
  if ($('.option')) $('.option').click();
  else if ($('.tile')) {
    while ($('.tiles .tile:not([disabled])')) $('.tiles .tile:not([disabled])').click();
    $('[data-ok]').click();
  }
  await until(() => $('.ex-result:not([hidden]) button'), 'resultado do treino do Poliglota');
  $('.ex-result button').click();
}
$('[data-start]').click();
voice = () => {
  const name = $('.dock-label b').textContent;
  const lang = Object.entries({ en: 'inglês', es: 'espanhol', ko: 'coreano' }).find(([, v]) => v === name)[0];
  return pl.lines.find((l) => l.pt === $('.dock-pt').textContent).all[lang].native;
};
await until(() => $('.avatar.done'), 'fim do Poliglota', 20000);
assert.equal(state.chatDone[`poly:${pl.id}:1`], 100, 'conversa em três línguas com nota cheia');
assert(state.polyDone[pl.id] && state.words.ko && state.words.es, 'as palavras entraram na revisão das três línguas');

// 4. Conversa no outro papel, em chinês, montando a frase
const zh = await loadCourse('zh');
const zl = zh.lessons[3];
state.micOff = true;
await visit(`#/zh/talk/${zl.id}`);
$('[data-swap]').click();
$('[data-start]').click();
const { tiles } = await import('../js/compare.js');
const mineZ = zl.lines.filter((_, i) => sideOf(zl, i) !== mySide(zl));
for (const l of mineZ) {
  await until(() => $('.dock-pt')?.textContent === l.pt && $('.tiles') && !$('.chat-dock').hidden, `vez de dizer ${l.native}`, 8000);
  for (const t of tiles(l.native, 'zh').map((x) => x.replace(/[.,!?;:。，！？；：…]+$/u, '')).filter(Boolean)) {
    [...app.querySelectorAll('.tiles .tile:not([disabled])')].find((b) => b.textContent === t).click();
  }
  $('[data-ok]').click();
}
await until(() => $('.avatar.done'), 'fim em chinês');
assert.equal(state.chatDone[`zh:${zl.id}:${1 - mySide(zl)}`], 100);

// 5. Errar não trava: a frase aparece e dá para seguir
await visit(`#/en/talk/${en.lessons[5].id}/b`);
$('[data-start]').click();
await until(() => $('[data-mode="type"]'), 'digitar', 8000);
$('[data-mode="type"]').click();
$('.type-row input').value = 'xyz qqq';
$('.type-row').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
assert($('.dock-native'), 'mostra a frase depois do erro');
$('[data-act="skip"]').click();
await until(() => $('.bubble.mine'), 'segue a conversa');

// 6. Incluir lições próprias
await visit('#/en/mine/new');
$('[data-example]').click();
$('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
await until(() => /#\/en\/lesson\/my-/.test(window.location.hash), 'lição própria aberta');
const own = state.custom.en[0];
const code = shareCode({ ...own, title: '<img src=x onerror=alert(1)>' });
assert.equal(readShareCode(code).lines.length, own.lines.length);
await visit(`#/en/mine/add/${code}`);
assert(!$('img'), 'título com HTML vira texto');
$('[data-ok]').click();
assert.equal(state.custom.en.length, 2);
await visit('#/en/mine');
assert(!$('img') && app.textContent.includes('<img'), 'lista escapa HTML');
assert.deepEqual(parsePasted('sem tradução').bad, [1]);
assert.throws(() => saveCustom('en', { title: 'x', lines: [] }));

// 7. Janelas abrem e fecham
document.getElementById('hdr-a11y').click();
assert(document.getElementById('modal-overlay').classList.contains('open'), 'acessibilidade abre');
document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
assert(!document.getElementById('modal-overlay').classList.contains('open'), 'Esc fecha');

assert(spoken.length > 10, 'o app falou');
assert(compare('a', 'a', 'en').score === 100);
if (problems.length) { realError([...new Set(problems)].slice(0, 12).join('\n---\n')); process.exit(1); }
console.log(`Tudo certo: ${screens + 2} telas e ${lessons} lições abertas, uma lição e duas conversas feitas do começo ao fim.`);
process.exit(0);
