// Lição guiada: ouvir, palavras, treinar, conversar
import { state, saveState, finishLesson, isLessonDone, LANGS } from '../state.js';
import { loadCourse, mySide, sideOf } from '../content.js';
import { say, sayLines, stopSpeaking } from '../speech.js';
import { makeExercises, runExercises } from '../exercise.js';
import { mountChat } from '../chat.js';
import { icon, escapeHtml, phrase, speakBtn, LANG_TAG } from '../ui.js';
import { lessonKey, rateHtml, wireRate } from '../ratings.js';

const STEPS = { listen: 'Ouvir', words: 'Palavras', drill: 'Treinar', chat: 'Conversar', end: 'Pronto' };

export async function renderLesson(root, route) {
  const { lang, id } = route;
  const course = await loadCourse(lang);
  const lesson = course.byId.get(id);
  if (!lesson) throw new Error('Não encontrei esta lição.');
  const tag = LANG_TAG[lang];
  const drills = makeExercises(lesson, lang, { pool: course.lessons.filter((l) => l.unit === lesson.unit).flatMap((l) => l.vocab) });
  const steps = ['listen', ...(lesson.vocab.length ? ['words'] : []), ...(drills.length ? ['drill'] : []), 'chat', 'end'];
  let at = 0;
  let cleanup = null;
  let drillScore = null;
  let chat = null;

  root.innerHTML = `
    <section class="player">
      <div class="player-top">
        <a class="icon-btn" href="#/${lang}/learn" aria-label="Sair da lição">${icon('close')}</a>
        <div class="player-bar" role="progressbar" aria-label="Andamento da lição" aria-valuemin="0" aria-valuemax="100"><i></i></div>
        <span class="player-step" aria-live="polite"></span>
      </div>
      <div class="player-body"></div>
    </section>`;
  const body = root.querySelector('.player-body');
  const bar = root.querySelector('.player-bar');

  function progress(part = 0) {
    const pct = Math.round(((at + part) / (steps.length - 1)) * 100);
    bar.firstElementChild.style.width = `${Math.min(100, pct)}%`;
    bar.setAttribute('aria-valuenow', Math.min(100, pct));
  }
  function show(i) {
    cleanup?.();
    cleanup = null;
    stopSpeaking();
    at = i;
    root.querySelector('.player-step').textContent = STEPS[steps[at]];
    progress();
    body.className = `player-body step-${steps[at]}`;
    ({ listen, words, drill, chat: talk, end })[steps[at]]();
    window.scrollTo({ top: 0 });
  }
  const next = () => show(at + 1);
  const footer = (label = 'Continuar') => `<div class="player-foot"><button type="button" class="btn btn-primary btn-wide" data-next>${label}</button></div>`;
  const wireNext = () => body.querySelector('[data-next]').addEventListener('click', next);

  function listen() {
    let pt = lesson.level === 'A1';
    let playing = false;
    body.innerHTML = `
      <div class="step-head">
        <h1>${escapeHtml(lesson.title)}</h1>
        <p>Ouça a conversa. Toque em uma fala para repetir.</p>
      </div>
      <div class="listen-tools">
        <button type="button" class="btn btn-soft" data-all>${icon('play_arrow')} <span>Ouvir tudo</span></button>
        <button type="button" class="chip" data-slow aria-pressed="false">Devagar</button>
        <button type="button" class="chip" data-pt aria-pressed="${pt}">Tradução</button>
      </div>
      <div class="script ${pt ? 'with-pt' : ''}">
        ${lesson.lines.map((l, i) => `
          <button type="button" class="bubble line ${sideOf(lesson, i) === mySide(lesson) ? 'mine' : 'theirs'}" data-i="${i}">
            <span class="native" lang="${tag}">${escapeHtml(l.native)}</span>
            ${l.roman ? `<span class="roman">${escapeHtml(l.roman)}</span>` : ''}
            <span class="pt">${escapeHtml(l.pt)}</span>
          </button>`).join('')}
      </div>
      ${lesson.tip ? `<aside class="tip">${icon('lightbulb')}<p>${escapeHtml(lesson.tip)}</p></aside>` : ''}
      ${lesson.note ? `<aside class="tip">${icon('edit_note')}<p>${escapeHtml(lesson.note)}</p></aside>` : ''}
      ${footer()}`;
    wireNext();
    const rows = [...body.querySelectorAll('.line')];
    const mark = (i) => rows.forEach((r, k) => r.classList.toggle('now', k === i));
    const allBtn = body.querySelector('[data-all]');
    const slow = body.querySelector('[data-slow]');
    const rate = () => (slow.getAttribute('aria-pressed') === 'true' ? 0.65 : null);
    const setAll = (on) => { playing = on; allBtn.innerHTML = `${icon(on ? 'stop' : 'play_arrow')} <span>${on ? 'Parar' : 'Ouvir tudo'}</span>`; };
    allBtn.addEventListener('click', async () => {
      if (playing) { stopSpeaking(); return; }
      setAll(true);
      await sayLines(lesson.lines, lang, { rate: rate(), onLine: mark });
      setAll(false);
    });
    rows.forEach((r, i) => r.addEventListener('click', async () => {
      const p = say(lesson.lines[i].native, lang, { rate: rate(), part: sideOf(lesson, i) });
      mark(i);
      if (await p) mark(-1);
    }));
    slow.addEventListener('click', () => slow.setAttribute('aria-pressed', slow.getAttribute('aria-pressed') !== 'true'));
    body.querySelector('[data-pt]').addEventListener('click', (e) => {
      pt = !pt;
      e.currentTarget.setAttribute('aria-pressed', pt);
      body.querySelector('.script').classList.toggle('with-pt', pt);
    });
  }

  function words() {
    body.innerHTML = `
      <div class="step-head"><h1>${lesson.vocab.length === 1 ? 'Uma palavra' : `${lesson.vocab.length} palavras`} para levar</h1><p>Ouça e repita em voz alta.</p></div>
      <ul class="word-list">
        ${lesson.vocab.map((w) => `<li>${speakBtn(w.native)}<div class="grow">${phrase(w, lang)}${w.ex ? `<p class="ex"><span lang="${tag}">${escapeHtml(w.ex)}</span><br>${escapeHtml(w.exPt || '')}</p>` : ''}</div></li>`).join('')}
      </ul>
      ${footer()}`;
    wireNext();
  }

  function drill() {
    runExercises(body, drills, lang, {
      onStep: progress,
      onDone: (r) => { drillScore = r; next(); },
    });
  }

  function talk() {
    const el = document.createElement('div');
    body.innerHTML = `
      <div class="step-head center">
        <div class="avatar">${icon(lesson.icon || 'forum')}</div>
        <h1>Agora é com você</h1>
        <p>Converse com <strong>${escapeHtml(lesson.other)}</strong>. Responda falando, montando a frase ou digitando.</p>
      </div>
      ${handsFreeToggle()}
      <div class="player-foot"><button type="button" class="btn btn-primary btn-wide" data-start>${icon('forum')} Começar a conversa</button>
      <button type="button" class="link" data-next>Deixar para depois</button></div>`;
    wireHandsFree(body);
    wireNext();
    body.querySelector('[data-start]').addEventListener('click', () => {
      body.replaceChildren(el);
      body.classList.add('chatting');
      cleanup = mountChat(el, { lang, lesson, me: mySide(lesson), onDone: (r) => { chat = r; next(); } });
    });
  }

  function end() {
    const first = !isLessonDone(lang, lesson);
    const bits = [chat?.said ? chat.score : null, drillScore ? Math.round((drillScore.right / drillScore.total) * 100) : null].filter((x) => x !== null);
    const score = bits.length ? Math.round(bits.reduce((a, b) => a + b, 0) / bits.length) : 0;
    finishLesson(lang, lesson, score);
    const list = lesson.mine ? course.mine : course.lessons;
    const after = list[list.findIndex((l) => l.id === lesson.id) + 1];
    body.innerHTML = `
      <div class="step-head center">
        <div class="avatar done">${icon('check')}</div>
        <h1>${first ? 'Lição concluída' : 'Lição revista'}</h1>
        <p>${chat?.said ? `Você conversou em ${escapeHtml(LANGS[lang].name.toLowerCase())} do começo ao fim.` : 'As palavras novas já estão na sua revisão.'}</p>
      </div>
      ${chat?.weak.length ? `
        <h2 class="mini">Vale repetir</h2>
        <ul class="word-list">${chat.weak.slice(0, 3).map((l) => `<li>${speakBtn(l.native)}<div class="grow">${phrase(l, lang)}</div></li>`).join('')}</ul>` : ''}
      ${lesson.mine ? '' : rateHtml(lessonKey(lang, lesson.id), 'esta lição')}
      <div class="player-foot">
        ${after ? `<a class="btn btn-primary btn-wide" href="#/${lang}/lesson/${after.id}">Próxima: ${escapeHtml(after.title)}</a>` : `<a class="btn btn-primary btn-wide" href="#/${lang}/learn">Ver as lições</a>`}
        <a class="link" href="#/${lang}/talk/${lesson.id}/${mySide(lesson) ? 'a' : 'b'}">Repetir a conversa no papel de ${escapeHtml(lesson.other)}</a>
        <a class="link" href="#/${lang}">Voltar ao início</a>
      </div>`;
    wireRate(body);
  }

  show(0);
  return () => { cleanup?.(); stopSpeaking(); };
}

export function handsFreeToggle() {
  return `<label class="switch-row"><span><strong>Mãos livres</strong><small>O microfone abre sozinho quando for sua vez</small></span>
    <input type="checkbox" class="switch" data-hands ${state.handsFree ? 'checked' : ''}></label>`;
}
export function wireHandsFree(root) {
  root.querySelector('[data-hands]')?.addEventListener('change', (e) => { state.handsFree = e.target.checked; saveState(); });
}
