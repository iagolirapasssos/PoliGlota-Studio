// Conversar: escolher um assunto e entrar na conversa
import { state } from '../state.js';
import { loadCourse, nextLesson, mySide, LEVELS } from '../content.js';
import { stopSpeaking } from '../speech.js';
import { mountChat } from '../chat.js';
import { icon, escapeHtml, pageHead, phrase, speakBtn } from '../ui.js';
import { handsFreeToggle, wireHandsFree } from './lesson.js';

const lastLevel = {};

export async function renderTalk(root, { lang }) {
  const course = await loadCourse(lang);
  let level = lastLevel[lang] || nextLesson(course, lang).level;
  root.innerHTML = `
    <section class="stack">
      ${pageHead({ title: 'Conversar', sub: 'Escolha uma situação e responda como se estivesse lá' })}
      <div class="levels" role="group" aria-label="Nível">${LEVELS.map((lv) => `<button type="button" data-level="${lv}">${lv}</button>`).join('')}</div>
      <div data-list></div>
    </section>`;
  const list = root.querySelector('[data-list]');
  const best = (l) => Math.max(0, ...['0', '1'].map((r) => state.chatDone[`${lang}:${l.id}:${r}`] || 0));
  function draw() {
    lastLevel[lang] = level;
    root.querySelectorAll('[data-level]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.level === level));
    const units = course.units.filter((u) => u.level === level);
    const mine = course.mine.filter((l) => l.level === level);
    const groups = [...units, ...(mine.length ? [{ title: 'Minhas', icon: 'edit_note', lessons: mine }] : [])];
    const fresh = units.flatMap((u) => u.lessons).filter((l) => !best(l));
    const pick = fresh[Math.floor(Math.random() * fresh.length)] || units[0].lessons[0];
    list.innerHTML = `
      <a class="row-link feature" href="#/${lang}/talk/${pick.id}">
        <span class="row-icon">${icon('casino')}</span>
        <span class="grow"><strong>Me surpreenda</strong><span>${escapeHtml(pick.title)} (com ${escapeHtml(pick.other)})</span></span>${icon('chevron_right')}
      </a>
      <div class="units">${groups.map((u) => `
        <details class="unit" name="talk">
          <summary><span class="row-icon">${icon(u.icon)}</span><span class="grow"><strong>${escapeHtml(u.title)}</strong><span>${u.lessons.length} conversas</span></span>${icon('expand_more')}</summary>
          <ol class="lesson-list">${u.lessons.map((l) => {
            const b = best(l);
            return `<li><a class="lesson-row ${b ? 'done' : ''}" href="#/${lang}/talk/${l.id}"><span class="tick">${icon(b ? 'check' : 'forum', 'ms-sm')}</span><span class="grow">${escapeHtml(l.title)}<small>com ${escapeHtml(l.other)}</small></span>${b ? `<span class="count">${b}%</span>` : ''}</a></li>`;
          }).join('')}</ol>
        </details>`).join('')}</div>`;
  }
  root.querySelectorAll('[data-level]').forEach((b) => b.addEventListener('click', () => { level = b.dataset.level; draw(); }));
  draw();
}

export async function renderChat(root, { lang, id, role }) {
  const course = await loadCourse(lang);
  const lesson = course.byId.get(id);
  if (!lesson) throw new Error('Não encontrei esta conversa.');
  // "a" abre a conversa, "b" responde; sem nada, o papel natural da lição.
  let me = role === 'a' ? 0 : role === 'b' ? 1 : mySide(lesson);
  let cleanup = null;
  let show = ['A1', 'A2'].includes(lesson.level);

  function intro() {
    cleanup?.();
    cleanup = null;
    const natural = me === mySide(lesson);
    const starts = me === 0;
    root.innerHTML = `
      <section class="player">
        <div class="player-top"><a class="icon-btn" href="#/${lang}/talk" aria-label="Voltar às conversas">${icon('arrow_back')}</a><span class="player-step">${lesson.level}</span></div>
        <div class="player-body">
          <div class="step-head center">
            <div class="avatar">${icon(lesson.icon || 'forum')}</div>
            <h1>${escapeHtml(lesson.title)}</h1>
            <p>${natural ? `Você fala com <strong>${escapeHtml(lesson.other)}</strong>.` : `Você faz o papel de <strong>${escapeHtml(lesson.other)}</strong>.`} ${starts ? 'Você começa.' : 'A outra pessoa começa.'}</p>
          </div>
          <div class="settings-list">
            ${handsFreeToggle()}
            <label class="switch-row"><span><strong>Mostrar a frase</strong><small>Desligue para lembrar sozinho, só com o português</small></span>
            <input type="checkbox" class="switch" data-show></label>
          </div>
          <div class="player-foot">
            <button type="button" class="btn btn-primary btn-wide" data-start>${icon('forum')} Começar</button>
            <button type="button" class="link" data-swap>${icon('swap_horiz', 'ms-sm')} Trocar de papel</button>
          </div>
        </div>
      </section>`;
    wireHandsFree(root);
    const box = root.querySelector('[data-show]');
    box.checked = show;
    box.addEventListener('change', () => { show = box.checked; });
    root.querySelector('[data-swap]').addEventListener('click', () => { me = 1 - me; intro(); root.querySelector('[data-swap]').focus(); });
    root.querySelector('[data-start]').addEventListener('click', start);
  }

  function start() {
    root.innerHTML = `
      <section class="player">
        <div class="player-top"><a class="icon-btn" href="#/${lang}/talk" aria-label="Sair da conversa">${icon('close')}</a><span class="player-name">${escapeHtml(lesson.title)}</span></div>
        <div class="player-body chatting"><div data-chat></div></div>
      </section>`;
    cleanup = mountChat(root.querySelector('[data-chat]'), { lang, lesson: me === mySide(lesson) ? lesson : { ...lesson, other: 'A outra pessoa' }, me, show, onDone: end });
  }

  function end(r) {
    cleanup?.();
    cleanup = null;
    const good = r.said && r.score >= 80;
    root.innerHTML = `
      <section class="player">
        <div class="player-top"><a class="icon-btn" href="#/${lang}/talk" aria-label="Voltar às conversas">${icon('close')}</a></div>
        <div class="player-body">
          <div class="step-head center">
            <div class="avatar done">${icon('check')}</div>
            <h1>${!r.said ? 'Conversa vista' : good ? 'Você se virou muito bem' : 'Boa conversa'}</h1>
            <p>${r.said ? `Você respondeu ${r.said} de ${r.total} falas, com ${r.score}% das palavras certas.` : 'Na próxima vez, tente responder uma ou duas falas.'}</p>
          </div>
          ${r.weak.length ? `<h2 class="mini">Vale repetir</h2><ul class="word-list">${r.weak.slice(0, 4).map((l) => `<li>${speakBtn(l.native)}<div class="grow">${phrase(l, lang)}</div></li>`).join('')}</ul>` : ''}
          <div class="player-foot">
            <button type="button" class="btn btn-primary btn-wide" data-again>${icon('swap_horiz')} De novo, no outro papel</button>
            <button type="button" class="link" data-hide>Repetir sem ver as frases</button>
            <a class="link" href="#/${lang}/talk">Outra conversa</a>
          </div>
        </div>
      </section>`;
    root.querySelector('[data-again]').addEventListener('click', () => { me = 1 - me; start(); });
    root.querySelector('[data-hide]').addEventListener('click', () => { show = false; start(); });
  }

  intro();
  return () => { cleanup?.(); stopSpeaking(); };
}
