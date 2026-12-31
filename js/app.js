// PoliGlota Studio 5 — inicialização, navegação e cliques globais
import { state, saveState, applyThemeAndScale, LANGS } from './state.js';
import { loadShared } from './content.js';
import { speakText, speakSlow, stopSpeaking } from './speech.js';
import { initRadioBar } from './radio.js';
import { parseRoute } from './router.js';
import { icon, escapeHtml, initModal, initMagnifier, openMagnifier, openModal, closeAll, showToast, LANG_TAG } from './ui.js';
import { openA11y } from './a11y.js';
import { isApp } from './native.js';
import { sendPending } from './ratings.js';

const VIEWS = {
  home: () => import('./views/home.js').then((m) => m.renderHome),
  learn: () => import('./views/learn.js').then((m) => m.renderLearn),
  lesson: () => import('./views/lesson.js').then((m) => m.renderLesson),
  talk: () => import('./views/talk.js').then((m) => m.renderTalk),
  chat: () => import('./views/talk.js').then((m) => m.renderChat),
  practice: () => import('./views/practice.js').then((m) => m.renderPractice),
  quiz: () => import('./views/quiz.js').then((m) => m.renderQuiz),
  flashcards: () => import('./views/flashcards.js').then((m) => m.renderFlashcards),
  mine: () => import('./views/learn.js').then((m) => m.renderLearn),
  editor: () => import('./views/mine.js').then((m) => m.renderEditor),
  import: () => import('./views/mine.js').then((m) => m.renderImport),
  progress: () => import('./views/progress.js').then((m) => m.renderProgress),
  poly: () => import('./views/poly.js').then((m) => m.renderPoly),
  polylesson: () => import('./views/poly.js').then((m) => m.renderPolyLesson),
  apps: () => import('./views/apps.js').then((m) => m.renderApps),
  settings: () => import('./views/settings.js').then((m) => m.renderSettings),
  lab: () => import('./views/lab.js').then((m) => (el, r) => loadShared(`lab_${r.lang}`).then((d) => m.renderLab(el, r.lang, d))),
  readings: () => import('./views/readings.js').then((m) => (el, r) => Promise.all([loadShared('readings'), loadShared('cognates')]).then(([a, b]) => m.renderReadings(el, r.lang, a[r.lang] || [], b[r.lang] || []))),
  exams: () => import('./views/exams.js').then((m) => (el, r) => loadShared('exams').then((d) => m.renderExams(el, r.lang, d[r.lang]))),
  dictionary: () => import('./views/dictionary.js').then((m) => (el, r) => m.renderDictionary(el, r.lang)),
  media: () => import('./views/media.js').then((m) => (el) => loadShared('media').then((d) => m.renderMedia(el, d))),
};
const TITLES = {
  home: 'Início', learn: 'Lições', mine: 'Minhas lições', lesson: 'Lição', talk: 'Conversar', chat: 'Conversa', practice: 'Praticar',
  quiz: 'Treino rápido', flashcards: 'Revisão', editor: 'Criar lição', import: 'Incluir lições', progress: 'Progresso',
  settings: 'Ajustes', lab: 'Letras e sons', readings: 'Leituras', exams: 'Simulado', dictionary: 'Dicionário', media: 'Rádios e vídeos', apps: 'Aplicativos', poly: 'Poliglota', polylesson: 'Lição do Poliglota',
};
const NAV = [
  ['home', '', 'home', 'Início'],
  ['learn', '/learn', 'school', 'Lições'],
  ['talk', '/talk', 'forum', 'Conversar'],
  ['practice', '/practice', 'bolt', 'Praticar'],
  ['progress', '/progress', 'insights', 'Progresso'],
];
const GROUP = {
  home: 'home', learn: 'learn', lesson: 'learn', editor: 'learn', import: 'learn', mine: 'learn', talk: 'talk', chat: 'talk',
  practice: 'practice', quiz: 'practice', flashcards: 'practice', lab: 'practice', readings: 'practice', exams: 'practice',
  dictionary: 'practice', media: 'practice', apps: 'progress', poly: 'learn', polylesson: 'learn', progress: 'progress', settings: 'progress',
};
const FOCUSED = ['lesson', 'polylesson', 'chat', 'quiz', 'flashcards']; // telas sem menu, para não distrair

const GROUP_POLY = ['poly', 'polylesson'];

let lang = null;
let install = null;
let cleanup = null;
let visit = 0;
const app = document.getElementById('app');

function drawFrame(route) {
  const root = document.documentElement;
  root.style.setProperty('--accent', GROUP_POLY.includes(route.name) ? 'var(--lang-poly)' : LANGS[lang]?.color || 'var(--lang-en)');
  document.body.dataset.view = route.name;
  document.body.classList.toggle('focused', FOCUSED.includes(route.name));
  document.title = `${TITLES[route.name]}${lang && !['settings', 'apps', 'poly', 'polylesson'].includes(route.name) ? `, ${LANGS[lang].name}` : ''} | PoliGlota Studio`;
  const l = GROUP_POLY.includes(route.name) ? { name: 'Poliglota' } : LANGS[lang];
  document.getElementById('app-header').innerHTML = `
    <a class="brand" href="#/${lang || ''}" aria-label="PoliGlota Studio, início"><span class="logo" aria-hidden="true"></span><span class="brand-name">PoliGlota</span></a>
    <div class="top-actions">
      ${install ? `<button type="button" class="icon-btn" id="hdr-install" aria-label="Instalar aplicativo">${icon('install_mobile')}</button>` : ''}
      ${l ? `<button type="button" class="lang-btn" id="hdr-lang" aria-haspopup="dialog" aria-label="Idioma: ${l.name}. Trocar">${l.name}${icon('expand_more', 'ms-sm')}</button>` : ''}
      <button type="button" class="icon-btn" id="hdr-a11y" aria-label="Acessibilidade">${icon('accessibility_new')}</button>
    </div>`;
  const nav = document.getElementById('app-nav');
  nav.hidden = !lang;
  if (lang) {
    nav.innerHTML = NAV.map(([id, path, ic, name]) => `<a href="#/${lang}${path}" ${GROUP[route.name] === id ? 'aria-current="page"' : ''}>${icon(ic)}<span>${name}</span></a>`).join('');
  }
  document.getElementById('hdr-lang')?.addEventListener('click', pickLanguage);
  document.getElementById('hdr-a11y').addEventListener('click', openA11y);
  document.getElementById('hdr-install')?.addEventListener('click', async () => {
    const p = install;
    install = null;
    p.prompt();
    await p.userChoice;
    drawFrame(parseRoute());
  });
}

function pickLanguage() {
  const box = openModal({
    title: 'O que vamos estudar?', confirmText: 'Fechar', cancelText: '',
    extraHtml: `<div class="rows">${Object.values(LANGS).map((l) => `<a class="row-link" href="#/${l.code}" style="--accent:${l.color}" ${l.code === lang ? 'aria-current="true"' : ''}><span class="row-icon">${l.short}</span><span class="grow"><strong>${l.name}</strong><span lang="${LANG_TAG[l.code]}">${escapeHtml(l.nativeName)}</span></span>${l.code === lang ? icon('check') : ''}</a>`).join('')}<a class="row-link" href="#/poly" style="--accent:var(--lang-poly)"><span class="row-icon">${icon('language')}</span><span class="grow"><strong>Poliglota</strong><span>Várias línguas ao mesmo tempo</span></span></a></div>`,
  });
  box.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeAll));
}

async function render() {
  const route = parseRoute();
  const mine = ++visit;
  closeAll();
  cleanup?.();
  cleanup = null;
  stopSpeaking();
  if (route.lang && route.lang !== state.lang) { state.lang = route.lang; saveState(); }
  lang = route.lang || state.lang;
  drawFrame(route);
  const page = document.createElement('div');
  page.className = 'page';
  try {
    const view = await VIEWS[route.name]();
    const off = await view(page, { ...route, lang: route.lang || lang });
    if (mine !== visit) { off?.(); return; }
    cleanup = typeof off === 'function' ? off : null;
    app.replaceChildren(page);
  } catch (err) {
    if (mine !== visit) return;
    console.error(err);
    app.innerHTML = `<div class="page"><div class="empty">${icon('cloud_off', 'ms-xl')}<h1>Não deu para abrir</h1><p>${escapeHtml(err.message)}</p><a class="btn btn-primary" href="#/${lang || ''}">Voltar ao início</a></div></div>`;
  }
  window.scrollTo(0, 0);
  if (started) app.focus({ preventScroll: true });
  started = true;
}
let started = false;

document.addEventListener('click', (e) => {
  const speak = e.target.closest('.speak-btn');
  const slow = e.target.closest('.slow-btn');
  const mag = e.target.closest('.mag-btn');
  if (speak || slow) {
    const ok = speak ? speakText(speak.dataset.speak, speak.dataset.lang || lang) : speakSlow(slow.dataset.slow, lang);
    if (!ok) showToast('Este navegador não fala textos em voz alta.', 'warn');
  } else if (mag) {
    openMagnifier({ native: mag.dataset.magNative || '', roman: mag.dataset.magRoman || '', pt: mag.dataset.magPt || '', lang });
  }
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  install = e;
  drawFrame(parseRoute());
});
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', applyThemeAndScale);
window.addEventListener('hashchange', render);
window.addEventListener('pagehide', stopSpeaking);
window.addEventListener('online', sendPending);

applyThemeAndScale();
initModal();
initMagnifier();
initRadioBar();
render();
sendPending();

if (!isApp && 'serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
