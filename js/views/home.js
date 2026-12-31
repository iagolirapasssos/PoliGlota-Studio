// Início: uma coisa a fazer de cada vez
import { state, saveState, LANGS, todayXP, currentStreak, countLessons } from '../state.js';
import { loadCourse, nextLesson, reviewDeck, dueCards, mySide, sideOf } from '../content.js';
import { icon, escapeHtml, ring, LANG_TAG } from '../ui.js';
import { isApp } from '../native.js';

const appsLink = () => (isApp ? '' : `<a class="link apps-link" href="#/apps">${icon('install_mobile', 'ms-sm')} Baixar o aplicativo</a>`);

const HELLO = { en: 'Hello!', es: '¡Hola!', fr: 'Bonjour !', zh: '你好！', ko: '안녕하세요!' };

export async function renderHome(root, route) {
  if (!route.lang) return renderWelcome(root);
  const { lang } = route;
  const [course, deck] = await Promise.all([loadCourse(lang), reviewDeck(lang)]);
  const lesson = nextLesson(course, lang);
  const due = dueCards(lang, deck).length;
  const xp = todayXP();
  const streak = currentStreak();
  const started = countLessons(lang) > 0;
  const day = Math.floor(Date.now() / 864e5);
  const talkPool = course.lessons.filter((l) => l.level === lesson.level && l.id !== lesson.id && l.vocab.length);
  const talk = talkPool[day % talkPool.length];
  const [a, b] = lesson.lines;
  const tag = LANG_TAG[lang];
  const side = (i) => (sideOf(lesson, i) === mySide(lesson) ? 'mine' : 'theirs');

  root.innerHTML = `
    <section class="home">
      <a class="hero" href="#/${lang}/lesson/${lesson.id}">
        <span class="hero-kicker">${started ? 'Continue de onde parou' : 'Sua primeira lição'}</span>
        <h1>${escapeHtml(lesson.title)}</h1>
        <div class="hero-talk" aria-hidden="true">
          <div class="bubble ${side(0)}" lang="${tag}">${escapeHtml(a.native)}</div>
          <div class="bubble ${side(1)}" lang="${tag}">${escapeHtml(b.native)}</div>
        </div>
        <span class="btn btn-hero">${icon('play_arrow')} ${started ? 'Continuar' : 'Começar'}</span>
      </a>

      <div class="today">
        <div class="goal">
          ${ring(xp, state.dailyGoal, `${xp} de ${state.dailyGoal} pontos hoje`)}
          <div><strong>${xp >= state.dailyGoal ? 'Meta de hoje feita' : 'Meta de hoje'}</strong>
          <span>${xp} de ${state.dailyGoal} pontos${streak > 1 ? `, ${streak} dias seguidos` : ''}</span></div>
        </div>
        <a class="row-link" href="#/${lang}/talk/${talk.id}">
          <span class="row-icon">${icon('forum')}</span>
          <span class="grow"><strong>Conversa do dia</strong><span>${escapeHtml(talk.title)}</span></span>${icon('chevron_right')}
        </a>
        <a class="row-link" href="#/${lang}/${due ? 'flashcards' : 'learn'}">
          <span class="row-icon">${icon('style')}</span>
          <span class="grow"><strong>${due ? `Revisar ${due} ${due === 1 ? 'palavra' : 'palavras'}` : 'Revisão em dia'}</strong><span>${due ? 'Leva poucos minutos' : 'Faça uma lição para ganhar palavras novas'}</span></span>${icon('chevron_right')}
        </a>
        <a class="row-link" href="#/poly">
          <span class="row-icon">${icon('language')}</span>
          <span class="grow"><strong>Poliglota</strong><span>Estude várias línguas ao mesmo tempo</span></span>${icon('chevron_right')}
        </a>
        ${appsLink()}
      </div>
    </section>`;
}

function renderWelcome(root) {
  root.innerHTML = `
    <section class="welcome">
      <h1>Qual idioma você quer falar?</h1>
      <p>Lições curtas, com conversas de verdade. Dá para trocar quando quiser.</p>
      <div class="lang-grid">
        ${Object.values(LANGS).map((l) => `
          <a class="lang-card" data-lang="${l.code}" href="#/${l.code}" style="--accent:${l.color}">
            <span class="bubble theirs" lang="${LANG_TAG[l.code]}">${HELLO[l.code]}</span>
            <strong>${l.name}</strong>
          </a>`).join('')}
        <a class="lang-card" href="#/poly" style="--accent:var(--lang-poly)">
          <span class="bubble theirs">${icon('language')}</span>
          <strong>Poliglota<small>Várias ao mesmo tempo</small></strong>
        </a>
      </div>
      ${appsLink()}
    </section>`;
  root.querySelectorAll('[data-lang]').forEach((a) => a.addEventListener('click', () => { state.lang = a.dataset.lang; saveState(); }));
}
