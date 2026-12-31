// Poliglota: a mesma conversa em várias línguas ao mesmo tempo
import { state, saveState, finishPoly, LANGS } from '../state.js';
import { loadCourse, LEVELS, LEVEL_NAMES } from '../content.js';
import { say, stopSpeaking } from '../speech.js';
import { runExercises } from '../exercise.js';
import { mountChat } from '../chat.js';
import { icon, escapeHtml, pageHead, speakBtn, shuffle, showToast, LANG_TAG } from '../ui.js';
import { handsFreeToggle, wireHandsFree } from './lesson.js';

const MIN = 2;
const CODES = Object.keys(LANGS);
let level = null; // nível aberto, enquanto o app está aberto

/** Línguas escolhidas; dados estranhos de uma cópia antiga voltam ao padrão. */
function chosen() {
  const list = [...new Set(state.poly?.langs || [])].filter((l) => CODES.includes(l));
  return list.length >= MIN ? list : CODES.slice(0, MIN);
}
function choose(langs) { state.poly = { ...state.poly, langs }; saveState(); }

/** Junta as mesmas lições de cada curso: cada fala e palavra passa a ter `all[língua]`. */
export async function loadPoly(langs) {
  const courses = await Promise.all(langs.map(loadCourse));
  const units = courses[0].units.filter((u) => !u.id.startsWith('base-')).map((u) => ({
    ...u,
    lessons: u.lessons.map((l) => {
      const same = courses.map((c) => c.byId.get(l.id));
      const join = (key) => l[key].map((x, i) => ({ pt: x.pt, all: Object.fromEntries(langs.map((lang, k) => [lang, { native: same[k][key][i].native, roman: same[k][key][i].roman }])) }));
      return { id: l.id, title: l.title, other: l.other, first: l.first, level: u.level, icon: u.icon, unit: u.id, lines: join('lines'), vocab: join('vocab') };
    }),
  }));
  return { units, lessons: units.flatMap((u) => u.lessons) };
}

const nextOf = (lessons) => lessons.find((l) => !state.polyDone[l.id]) || lessons[0];

export async function renderPoly(root) {
  const { units, lessons } = await loadPoly(chosen().slice(0, 1)); // os títulos são iguais em todas
  const next = nextOf(lessons);
  level ||= next.level;
  root.innerHTML = `
    <section class="stack">
      ${pageHead({ title: 'Poliglota', sub: 'A mesma conversa, em várias línguas ao mesmo tempo' })}
      <div class="card poly-setup">
        <h2 id="poly-n">Quantas línguas?</h2>
        <div class="levels" role="group" aria-labelledby="poly-n">${CODES.slice(MIN - 1).map((_, i) => `<button type="button" data-n="${i + MIN}">${i + MIN}</button>`).join('')}</div>
        <h2 id="poly-l">Quais?</h2>
        <div class="poly-langs" role="group" aria-labelledby="poly-l">${CODES.map((c) => `<button type="button" data-l="${c}" style="--accent:${LANGS[c].color}"></button>`).join('')}</div>
        <a class="btn btn-primary btn-wide" href="#/poly/${next.id}">${icon('play_arrow')} ${Object.keys(state.polyDone).length ? 'Continuar' : 'Começar'}: ${escapeHtml(next.title)}</a>
      </div>
      <div class="levels" role="group" aria-label="Nível">${LEVELS.map((lv) => `<button type="button" data-level="${lv}">${lv}</button>`).join('')}</div>
      <div data-list></div>
    </section>`;

  function drawSetup() {
    const langs = chosen();
    root.querySelectorAll('[data-n]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === langs.length));
    root.querySelectorAll('[data-l]').forEach((b) => {
      const on = langs.includes(b.dataset.l);
      b.setAttribute('aria-pressed', on);
      b.innerHTML = `${icon(on ? 'check' : 'add', 'ms-sm')} ${LANGS[b.dataset.l].name}`;
    });
  }
  function drawLevel() {
    root.querySelectorAll('[data-level]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.level === level));
    const mine = units.filter((u) => u.level === level);
    const all = mine.flatMap((u) => u.lessons);
    root.querySelector('[data-list]').innerHTML = `
      <p class="level-line"><strong>${LEVEL_NAMES[level]}</strong><span>${all.filter((l) => state.polyDone[l.id]).length} de ${all.length} lições</span></p>
      <div class="units">${mine.map((u) => `
        <details class="unit" name="poly" ${u.id === next.unit ? 'open' : ''}>
          <summary><span class="row-icon">${icon(u.icon)}</span><span class="grow"><strong>${escapeHtml(u.title)}</strong><span>${escapeHtml(u.desc)}</span></span>
            <span class="count">${u.lessons.filter((l) => state.polyDone[l.id]).length}/${u.lessons.length}</span>${icon('expand_more')}</summary>
          <ol class="lesson-list">${u.lessons.map((l) => {
            const d = state.polyDone[l.id];
            return `<li><a class="lesson-row ${d ? 'done' : ''}" href="#/poly/${l.id}"><span class="tick">${icon(d ? 'check' : 'play_arrow', 'ms-sm')}</span>
              <span class="grow">${escapeHtml(l.title)}${d ? `<small>Feita em ${d.langs.map((c) => LANGS[c]?.name.toLowerCase()).filter(Boolean).join(', ')}</small>` : ''}</span></a></li>`;
          }).join('')}</ol>
        </details>`).join('')}</div>`;
  }
  root.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => {
    const langs = chosen();
    choose([...langs, ...CODES.filter((c) => !langs.includes(c))].slice(0, +b.dataset.n));
    drawSetup();
  }));
  root.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => {
    const langs = chosen();
    const c = b.dataset.l;
    if (langs.includes(c) && langs.length <= MIN) { showToast('O Poliglota precisa de pelo menos duas línguas.', 'warn'); return; }
    choose(langs.includes(c) ? langs.filter((x) => x !== c) : [...langs, c]);
    drawSetup();
  }));
  root.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => { level = b.dataset.level; drawLevel(); }));
  drawSetup();
  drawLevel();
}

const flat = (x, lang) => ({ ...x.all[lang], pt: x.pt, lang });

/** Treinos que obrigam a separar as línguas: reconhecer, escolher a palavra certa, entender e montar. */
export function polyExercises(lesson, langs) {
  const mix = shuffle(langs);
  const at = (i) => mix[i % mix.length];
  const lines = shuffle(lesson.lines);
  const vocab = shuffle(lesson.vocab);
  const name = (l) => LANGS[l].name.toLowerCase();
  const which = langs.slice(0, 2).map((_, i) => ({ kind: 'which', lang: at(i), item: flat(lines[i % lines.length], at(i)), options: langs.map((l) => ({ lang: l })) }));
  const pick = langs.map((_, i) => {
    const w = vocab[i % vocab.length];
    const lang = at(i + 1);
    const item = flat(w, lang);
    // A mesma palavra nas outras línguas e outra palavra da língua pedida.
    const wrong = [...shuffle(langs.filter((l) => l !== lang)).map((l) => flat(w, l)), ...shuffle(lesson.vocab.filter((x) => x !== w)).map((x) => flat(x, lang))]
      .filter((o, k, all) => o.native !== item.native && all.findIndex((x) => x.native === o.native) === k);
    const near = wrong.filter((o) => o.lang !== lang).slice(0, 2);
    return { kind: 'pick', lang, ask: `Como se diz em ${name(lang)}?`, item, options: shuffle([item, ...near, ...wrong.filter((o) => o.lang === lang).slice(0, 3 - near.length)]) };
  });
  const hear = [at(2), at(0)].slice(0, Math.min(2, langs.length)).map((lang, i) => {
    const l = lines[(i + 2) % lines.length];
    const others = lesson.lines.filter((x) => x.pt !== l.pt);
    return { kind: 'hear', lang, item: flat(l, lang), options: shuffle([l, ...shuffle(others).slice(0, 2)]).map((x) => flat(x, lang)) };
  });
  const short = lines.filter((l) => l.pt.split(' ').length <= 8);
  const build = langs.slice(0, 3).map((_, i) => ({ kind: 'build', lang: at(i + 1), ask: `Monte em ${name(at(i + 1))}`, item: flat((short.length ? short : lines)[i % (short.length || lines.length)], at(i + 1)) }));
  return [...which, ...pick, ...hear, ...build];
}

/** A conversa troca de língua a cada resposta; com muitas línguas, a cada fala. */
export function polyChat(lesson, langs) {
  const mix = shuffle(langs);
  const step = langs.length * 2 <= lesson.lines.length ? 2 : 1;
  return { ...lesson, vocab: [], lines: lesson.lines.map((l, i) => flat(l, mix[Math.floor(i / step) % mix.length])) };
}

const STEPS = { listen: 'Ouvir', words: 'Palavras', drill: 'Treinar', chat: 'Conversar', end: 'Pronto' };

export async function renderPolyLesson(root, { id }) {
  const langs = chosen();
  const { lessons } = await loadPoly(langs);
  const lesson = lessons.find((l) => l.id === id);
  if (!lesson) throw new Error('Não encontrei esta lição.');
  const names = langs.map((l) => LANGS[l].name.toLowerCase());
  const list = `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`;
  const me = lesson.first === 'me' ? 0 : 1;
  const steps = Object.keys(STEPS);
  let at = 0;
  let cleanup = null;
  let alive = true;
  let playing = 0;
  let drill = null;
  let chat = null;

  root.innerHTML = `
    <section class="player">
      <div class="player-top">
        <a class="icon-btn" href="#/poly" aria-label="Sair da lição">${icon('close')}</a>
        <div class="player-bar" role="progressbar" aria-label="Andamento da lição" aria-valuemin="0" aria-valuemax="100"><i></i></div>
        <span class="player-step" aria-live="polite"></span>
      </div>
      <div class="player-body"></div>
    </section>`;
  const body = root.querySelector('.player-body');
  const bar = root.querySelector('.player-bar');
  function progress(part = 0) {
    const pct = Math.min(100, Math.round(((at + part) / (steps.length - 1)) * 100));
    bar.firstElementChild.style.width = `${pct}%`;
    bar.setAttribute('aria-valuenow', pct);
  }
  function show(i) {
    cleanup?.();
    cleanup = null;
    playing = 0;
    stopSpeaking();
    at = i;
    root.querySelector('.player-step').textContent = STEPS[steps[at]];
    progress();
    body.className = 'player-body';
    ({ listen, words, drill: train, chat: talk, end })[steps[at]]();
    window.scrollTo({ top: 0 });
  }
  const next = () => show(at + 1);
  const foot = '<div class="player-foot"><button type="button" class="btn btn-primary btn-wide" data-next>Continuar</button></div>';

  const block = (x) => `
    <div class="poly-line"><h3>${escapeHtml(x.pt)}</h3>
      ${langs.map((l) => `<div class="poly-row" style="--accent:${LANGS[l].color}">
        <span class="code" title="${LANGS[l].name}"><span aria-hidden="true">${LANGS[l].short}</span><span class="sr-only">${LANGS[l].name}:</span></span>
        <span><span class="native" lang="${LANG_TAG[l]}">${escapeHtml(x.all[l].native)}</span>${x.all[l].roman ? `<span class="roman">${escapeHtml(x.all[l].roman)}</span>` : ''}</span>
        ${speakBtn(x.all[l].native, `Ouvir em ${LANGS[l].name.toLowerCase()}`, l)}</div>`).join('')}
    </div>`;

  /** Lista de falas ou palavras, com um botão que toca tudo, língua por língua. */
  function board(title, sub, items) {
    body.innerHTML = `
      <div class="step-head"><h1>${escapeHtml(title)}</h1><p>${sub}</p></div>
      <div class="listen-tools"><button type="button" class="btn btn-soft" data-all></button></div>
      <div class="script poly">${items.map(block).join('')}</div>${foot}`;
    body.querySelector('[data-next]').addEventListener('click', next);
    const rows = [...body.querySelectorAll('.poly-row')];
    const all = body.querySelector('[data-all]');
    const label = (on) => { all.innerHTML = `${icon(on ? 'stop' : 'play_arrow')} <span>${on ? 'Parar' : 'Ouvir tudo'}</span>`; };
    label(false);
    all.addEventListener('click', async () => {
      if (playing) { playing = 0; stopSpeaking(); return; }
      const run = playing = Date.now();
      label(true);
      for (let i = 0; i < rows.length && alive && playing === run; i++) {
        rows.forEach((r, k) => r.classList.toggle('now', k === i));
        rows[i].scrollIntoView?.({ block: 'nearest', behavior: state.calm ? 'auto' : 'smooth' });
        const l = langs[i % langs.length];
        if (!await say(items[Math.floor(i / langs.length)].all[l].native, l)) break;
      }
      rows.forEach((r) => r.classList.remove('now'));
      if (playing === run) playing = 0;
      label(false);
    });
  }
  const listen = () => board(lesson.title, `A conversa em ${list}. Compare e ouça cada uma.`, lesson.lines);
  const words = () => board(`${lesson.vocab.length} palavras, ${langs.length} línguas`, 'Repita em voz alta e repare no que se parece.', lesson.vocab);
  const train = () => runExercises(body, polyExercises(lesson, langs), langs[0], { onStep: progress, onDone: (r) => { drill = r; next(); } });

  function talk() {
    body.innerHTML = `
      <div class="step-head center"><div class="avatar">${icon(lesson.icon || 'forum')}</div>
        <h1>Agora troque de língua</h1>
        <p>Converse com <strong>${escapeHtml(lesson.other)}</strong>. A língua muda no meio da conversa, e o app avisa em qual responder.</p></div>
      ${handsFreeToggle()}
      <div class="player-foot"><button type="button" class="btn btn-primary btn-wide" data-start>${icon('forum')} Começar a conversa</button>
        <button type="button" class="link" data-next>Deixar para depois</button></div>`;
    wireHandsFree(body);
    body.querySelector('[data-next]').addEventListener('click', next);
    body.querySelector('[data-start]').addEventListener('click', () => {
      const el = document.createElement('div');
      body.replaceChildren(el);
      body.classList.add('chatting');
      cleanup = mountChat(el, { lang: 'poly', lesson: polyChat(lesson, langs), me, onDone: (r) => { chat = r; next(); } });
    });
  }

  function end() {
    const bits = [chat?.said ? chat.score : null, drill ? Math.round((drill.right / drill.total) * 100) : null].filter((x) => x !== null);
    const first = finishPoly(lesson.id, langs, lesson.vocab, bits.length ? Math.round(bits.reduce((a, b) => a + b, 0) / bits.length) : 0);
    const after = lessons[lessons.indexOf(lesson) + 1];
    body.innerHTML = `
      <div class="step-head center"><div class="avatar done">${icon('check')}</div>
        <h1>${first ? 'Lição concluída' : 'Lição revista'}</h1>
        <p>${lesson.vocab.length} palavras novas em ${list}. Elas já estão na revisão de cada língua.</p></div>
      ${drill ? `<p class="center">Você acertou ${drill.right} de ${drill.total} treinos.</p>` : ''}
      <div class="player-foot">
        ${after ? `<a class="btn btn-primary btn-wide" href="#/poly/${after.id}">Próxima: ${escapeHtml(after.title)}</a>` : ''}
        <a class="link" href="#/poly">Voltar ao Poliglota</a>
      </div>`;
  }

  show(0);
  return () => { alive = false; playing = 0; cleanup?.(); stopSpeaking(); };
}
