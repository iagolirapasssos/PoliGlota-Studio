// PoliGlota Studio — treinos curtos criados a partir de cada lição
import { state, LANGS } from './state.js';
import { say, playSfx } from './speech.js';
import { compare } from './compare.js';
import { buildSentence } from './chat.js';
import { icon, escapeHtml, shuffle, LANG_TAG } from './ui.js';

const uniq = (list, key) => [...new Map(list.map((x) => [x[key], x])).values()];
const bare = (s) => s.replace(/^to /, '').replace(/\s*\(.*?\)/g, '');

function optionsFor(item, pool, key) {
  const wrong = shuffle(uniq(pool, key).filter((x) => x[key] !== item[key])).slice(0, 2);
  return wrong.length < 2 ? null : shuffle([item, ...wrong]);
}

/** Onde a palavra aparece inteira na frase (chinês e coreano não separam palavras do mesmo jeito). */
function findWord(text, key, lang) {
  if (lang === 'zh' || lang === 'ko') return text.indexOf(key);
  const m = text.match(new RegExp(`(?<!\\p{L})${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'u'));
  return m ? m.index : -1;
}

/** Cria até `max` exercícios variados. `kinds` limita os tipos. */
export function makeExercises(lesson, lang, { max = 6, kinds = null, pool = null } = {}) {
  const lines = uniq(lesson.lines, 'native');
  const vocab = lesson.vocab;
  const out = [];
  const want = (k) => !kinds || kinds.includes(k);
  const length = (l) => (lang === 'zh' ? [...l.native].length / 1.7 : l.native.split(' ').length);

  if (want('mean')) {
    shuffle(vocab).slice(0, 2).forEach((item) => {
      const options = optionsFor(item, [...vocab, ...(pool || [])], 'pt');
      if (options) out.push({ kind: 'mean', item, options });
    });
  }
  if (want('gap')) {
    for (const w of shuffle(vocab)) {
      const key = bare(w.native);
      const line = lines.find((l) => findWord(l.native, key, lang) >= 0 && l.native.length > key.length + 2);
      const options = line && optionsFor(w, [...vocab, ...(pool || [])], 'native');
      if (!options) continue;
      const at = findWord(line.native, key, lang);
      out.push({ kind: 'gap', item: line, answer: w, before: line.native.slice(0, at), after: line.native.slice(at + key.length), options });
      break;
    }
  }
  if (want('hear')) {
    shuffle(lines).slice(0, 2).forEach((item) => {
      const options = optionsFor(item, lines, 'pt');
      if (options) out.push({ kind: 'hear', item, options });
    });
  }
  if (want('build')) {
    shuffle(lines.filter((l) => length(l) >= 3 && length(l) <= 10)).slice(0, 2).forEach((item) => out.push({ kind: 'build', item }));
  }
  if (kinds?.includes('write')) {
    shuffle(lines.filter((l) => length(l) <= 9)).slice(0, 3).forEach((item) => out.push({ kind: 'write', item }));
  }
  return out.slice(0, max);
}

const ASK = {
  mean: 'O que significa?',
  gap: 'Qual palavra completa a frase?',
  hear: 'O que você ouviu?',
  build: 'Monte a frase',
  write: 'Escreva o que ouvir',
  which: 'Em que língua está?',
  pick: 'Como se diz?',
};

/** Mostra um exercício e chama onNext(acertou) quando a pessoa segue. */
export function showExercise(root, ex, lang, onNext) {
  const tag = LANG_TAG[lang];
  const { item } = ex;
  const audioFirst = ['hear', 'write', 'which'].includes(ex.kind);
  const readInstead = audioFirst && state.soundOff;
  const native = `<div class="phrase big"><div class="native" lang="${tag}">${escapeHtml(item.native)}</div>${item.roman ? `<div class="roman">${escapeHtml(item.roman)}</div>` : ''}</div>`;
  const prompt = {
    mean: native,
    gap: `<p class="ex-hint">${escapeHtml(item.pt)}</p><div class="phrase big"><div class="native" lang="${tag}">${escapeHtml(ex.before || '')}<span class="gap" aria-label="lacuna"></span>${escapeHtml(ex.after || '')}</div></div>`,
    build: `<p class="ex-big">${escapeHtml(item.pt)}</p>`,
    pick: `<p class="ex-big">${escapeHtml(item.pt)}</p>`,
  }[ex.kind] || (readInstead ? native : `
      <div class="listen-row">
        <button type="button" class="mic play" data-play aria-label="Ouvir">${icon('volume_up')}</button>
        <button type="button" class="link" data-slow>${icon('slow_motion_video', 'ms-sm')} Mais devagar</button>
      </div>`);

  root.innerHTML = `
    <div class="exercise">
      <h2>${readInstead ? (ex.kind === 'write' ? 'Copie a frase' : ex.kind === 'which' ? ASK.which : ASK.mean) : ex.ask || ASK[ex.kind]}</h2>
      ${prompt}
      <div class="ex-body"></div>
      <div class="ex-result" role="status" hidden></div>
    </div>`;
  const body = root.querySelector('.ex-body');
  const result = root.querySelector('.ex-result');
  const play = (rate) => say(item.native, lang, { rate });
  root.querySelector('[data-play]')?.addEventListener('click', () => play(null));
  root.querySelector('[data-slow]')?.addEventListener('click', () => play(0.6));
  if (audioFirst && !readInstead) play(null);

  let answered = false;
  function reveal(ok, extra = '') {
    if (answered) return;
    answered = true;
    playSfx(ok ? 'ok' : 'no');
    body.querySelectorAll('button, input').forEach((b) => { b.disabled = true; });
    result.hidden = false;
    result.className = `ex-result ${ok ? 'good' : 'bad'}`;
    result.innerHTML = `
      <div>
        <strong>${icon(ok ? 'check_circle' : 'lightbulb')} ${ok ? 'Isso!' : 'Quase. A resposta é:'}</strong>
        ${ok && ex.kind === 'mean' ? '' : `<div class="phrase"><div class="native" lang="${tag}">${escapeHtml(item.native)}</div>${item.roman ? `<div class="roman">${escapeHtml(item.roman)}</div>` : ''}<div class="pt">${escapeHtml(item.pt)}</div></div>`}
        ${extra}
      </div>
      <button type="button" class="btn btn-primary">Continuar</button>`;
    const next = result.querySelector('button');
    next.addEventListener('click', () => onNext(ok));
    next.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest', behavior: state.calm ? 'auto' : 'smooth' });
    if (!audioFirst || !ok) say(item.native, lang);
  }

  if (ex.options) {
    const key = { gap: 'native', pick: 'native', which: 'lang' }[ex.kind] || 'pt';
    const right = (ex.answer || item)[key];
    const label = (o) => (key === 'lang' ? LANGS[o.lang].name : key === 'native' ? bare(o.native) : o.pt);
    body.innerHTML = `<div class="options">${ex.options.map((o, i) => `<button type="button" class="option" data-i="${i}" ${key === 'native' ? `lang="${LANG_TAG[o.lang || lang]}"` : ''}>${escapeHtml(label(o))}</button>`).join('')}</div>`;
    body.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => {
      const o = ex.options[+b.dataset.i];
      const ok = o[key] === right;
      b.classList.add(ok ? 'right' : 'wrong');
      body.querySelectorAll('.option')[ex.options.findIndex((x) => x[key] === right)].classList.add('right');
      reveal(ok);
    }));
  } else if (ex.kind === 'build') {
    buildSentence(body, item.native, lang, (text) => reveal(compare(item.native, text, lang).score === 100));
  } else {
    body.innerHTML = `<form class="type-row"><input class="input" lang="${tag}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Escreva a frase" /><button class="btn btn-primary">Conferir</button></form>`;
    body.querySelector('input').focus({ preventScroll: true });
    body.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = body.querySelector('input').value;
      if (!v.trim()) return;
      const r = compare(item.native, v, lang);
      reveal(r.score >= 90, r.score >= 50 && r.score < 90 ? '<p class="small">Você chegou perto.</p>' : '');
    });
  }
}

/** Sequência de exercícios; os errados voltam uma vez no fim. onDone({ right, total }). */
export function runExercises(root, list, lang, { onStep = null, onDone }) {
  const queue = list.map((ex) => ({ ex, again: false }));
  const total = list.length;
  let right = 0;
  let done = 0;
  let current = 0;
  function next() {
    if (current >= queue.length) { onDone({ right, total }); return; }
    const { ex, again } = queue[current];
    showExercise(root, ex, ex.lang || lang, (ok) => {
      if (ok && !again) right++;
      if (!ok && !again) queue.push({ ex, again: true });
      done++;
      current++;
      onStep?.(done / queue.length);
      next();
    });
  }
  next();
}
