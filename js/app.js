// PoliGlota Studio v4.0 — Application Bootstrap, Header & Event Delegation
import { state, saveState, applyThemeAndScale, LANGS, loadLanguageData, loadConversationBank, loadLabBank, loadSharedJson, buildUnifiedDeck } from './state.js';
import { speakText, speakSlow } from './audio.js';
import { initRadioBar } from './radio.js';
import { parseRoute } from './router.js';
import { icon, initModal, initMagnifier, openMagnifier, showToast } from './ui.js';

import { renderDashboard, preloadDueCounts } from './views/dashboard.js';
import { renderLanguage } from './views/language.js';
import { renderUnit } from './views/unit.js';
import { renderDialogues } from './views/dialogues.js';
import { renderDictionary } from './views/dictionary.js';
import { renderLab } from './views/lab.js';
import { renderFlashcards } from './views/flashcards.js';
import { renderQuiz } from './views/quiz.js';
import { renderProgress } from './views/progress.js';
import { renderSettings } from './views/settings.js';
import { renderRoadmap } from './views/roadmap.js';
import { renderConversation } from './views/conversation.js';
import { renderReadings } from './views/readings.js';
import { renderExams } from './views/exams.js';
import { renderMedia } from './views/media.js';

let currentLang = 'en';
let deferredInstallPrompt = null;

function renderHeader(route) {
  const header = document.getElementById('app-header');
  if (!header) return;
  const activeLang = route.lang || null;
  if (activeLang) currentLang = activeLang;

  const subnav = activeLang
    ? `<div class="subnav-wrap"><div class="container"><nav class="subnav" aria-label="Seções do idioma">
        <a href="#/${activeLang}" class="${route.name === 'language' ? 'active' : ''}">${icon('menu_book', 'ms-sm')} Módulos</a>
        <a href="#/${activeLang}/roadmap" class="${route.name === 'roadmap' ? 'active' : ''}">${icon('route', 'ms-sm')} Trilha</a>
        <a href="#/${activeLang}/lab" class="${route.name === 'lab' ? 'active' : ''}">${icon('science', 'ms-sm')} Lab</a>
        <a href="#/${activeLang}/conversation" class="${route.name === 'conversation' ? 'active' : ''}">${icon('mic', 'ms-sm')} Conversar</a>
        <a href="#/${activeLang}/dialogues" class="${route.name === 'dialogues' ? 'active' : ''}">${icon('forum', 'ms-sm')} Diálogos</a>
        <a href="#/${activeLang}/readings" class="${route.name === 'readings' ? 'active' : ''}">${icon('article', 'ms-sm')} Leituras</a>
        <a href="#/${activeLang}/flashcards" class="${route.name === 'flashcards' ? 'active' : ''}">${icon('style', 'ms-sm')} SM-2</a>
        <a href="#/${activeLang}/quiz" class="${route.name === 'quiz' ? 'active' : ''}">${icon('quiz', 'ms-sm')} Quiz</a>
        <a href="#/${activeLang}/exams" class="${route.name === 'exams' ? 'active' : ''}">${icon('workspace_premium', 'ms-sm')} Simulado</a>
        <a href="#/${activeLang}/dictionary" class="${route.name === 'dictionary' ? 'active' : ''}">${icon('translate', 'ms-sm')} Dicionário</a>
        <a href="#/${activeLang}/progress" class="${route.name === 'progress' ? 'active' : ''}">${icon('insights', 'ms-sm')} Progresso</a>
      </nav></div></div>`
    : '';

  header.innerHTML = `
  <div class="container header-top">
    <a href="#/" class="brand">
      <div class="brand-badge">PG</div>
      <div>
        <div class="brand-title">PoliGlota Studio</div>
        <div class="brand-sub">v4.0 · Offline-First</div>
      </div>
    </a>

    <div class="lang-switcher" role="navigation" aria-label="Idiomas">
      ${Object.values(LANGS).map((lg) => `
        <a href="#/${lg.code}" class="lang-pill ${lg.code} ${activeLang === lg.code ? 'active' : ''}">
          <span>${lg.short}</span>
          <span class="hide-sm">${lg.name}</span>
        </a>`).join('')}
    </div>

    <div class="header-controls">
      <a href="#/media" class="btn btn-outline btn-sm" title="Rádios & Mídia">${icon('radio', 'ms-sm')}<span class="hide-sm">Rádios</span></a>
      <button type="button" id="hdr-font-dec" class="btn btn-outline btn-sm btn-icon" title="Diminuir letra">A-</button>
      <button type="button" id="hdr-font-inc" class="btn btn-outline btn-sm btn-icon" title="Aumentar letra">A+</button>
      <button type="button" id="hdr-theme" class="btn btn-outline btn-sm btn-icon" title="Alternar tema">${icon(state.darkMode ? 'light_mode' : 'dark_mode', 'ms-sm')}</button>
      ${deferredInstallPrompt ? `<button type="button" id="hdr-install" class="btn btn-primary btn-sm">${icon('install_mobile', 'ms-sm')} Instalar</button>` : ''}
      <a href="#/settings" class="btn btn-outline btn-sm btn-icon" title="Configurações">${icon('settings', 'ms-sm')}</a>
    </div>
  </div>
  ${subnav}`;

  header.querySelector('#hdr-theme')?.addEventListener('click', () => {
    state.darkMode = !state.darkMode;
    saveState();
    applyThemeAndScale();
    renderHeader(route);
  });
  header.querySelector('#hdr-font-dec')?.addEventListener('click', () => {
    state.fontScale = Math.max(0.9, +((state.fontScale || 1.25) - 0.1).toFixed(2));
    saveState();
    applyThemeAndScale();
  });
  header.querySelector('#hdr-font-inc')?.addEventListener('click', () => {
    state.fontScale = Math.min(1.9, +((state.fontScale || 1.25) + 0.1).toFixed(2));
    saveState();
    applyThemeAndScale();
  });
  header.querySelector('#hdr-install')?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    renderHeader(route);
  });
}

async function handleRoute() {
  const route = parseRoute();
  const app = document.getElementById('app');
  if (!app) return;
  renderHeader(route);
  window.scrollTo({ top: 0, behavior: 'instant' });

  try {
    if (route.name === 'dashboard') {
      const dueCounts = await preloadDueCounts();
      renderDashboard(app, { dueCounts });
    } else if (route.name === 'settings') {
      renderSettings(app);
    } else if (route.name === 'media') {
      const mediaData = await loadSharedJson('media');
      renderMedia(app, mediaData);
    } else if (route.name === 'language') {
      const data = await loadLanguageData(route.lang);
      renderLanguage(app, route.lang, data);
    } else if (route.name === 'unit') {
      const data = await loadLanguageData(route.lang);
      renderUnit(app, route.lang, data, route.num, route.tab);
    } else if (route.name === 'dialogues') {
      const data = await loadLanguageData(route.lang);
      renderDialogues(app, route.lang, data);
    } else if (route.name === 'dictionary') {
      renderDictionary(app, route.lang);
    } else if (route.name === 'roadmap') {
      renderRoadmap(app, route.lang);
    } else if (route.name === 'lab') {
      const labItems = await loadLabBank(route.lang);
      renderLab(app, route.lang, labItems);
    } else if (route.name === 'conversation') {
      const convBank = await loadConversationBank(route.lang);
      renderConversation(app, route.lang, convBank);
    } else if (route.name === 'flashcards') {
      const deck = await buildUnifiedDeck(route.lang);
      renderFlashcards(app, route.lang, deck);
    } else if (route.name === 'quiz') {
      const deck = await buildUnifiedDeck(route.lang);
      renderQuiz(app, route.lang, deck);
    } else if (route.name === 'readings') {
      const [readings, cognates] = await Promise.all([
        loadSharedJson('readings'),
        loadSharedJson('cognates'),
      ]);
      renderReadings(app, route.lang, readings[route.lang] || [], cognates[route.lang] || []);
    } else if (route.name === 'exams') {
      const exams = await loadSharedJson('exams');
      renderExams(app, route.lang, exams[route.lang]);
    } else if (route.name === 'progress') {
      renderProgress(app, route.lang);
    }
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="card"><h3>Erro ao carregar conteúdo</h3><p class="small text-muted">${err.message}</p><a href="#/" class="btn btn-primary btn-sm mt-2">Voltar ao início</a></div>`;
  }
}

// Global delegated handlers for speak / slow / magnifier buttons
document.addEventListener('click', (e) => {
  const speakBtn = e.target.closest('.speak-btn');
  if (speakBtn) {
    const ok = speakText(speakBtn.dataset.speak, currentLang);
    if (!ok) showToast('Áudio indisponível neste navegador.', 'warn');
    return;
  }
  const slowBtn = e.target.closest('.slow-btn');
  if (slowBtn) {
    const ok = speakSlow(slowBtn.dataset.slow, currentLang);
    if (!ok) showToast('Áudio indisponível neste navegador.', 'warn');
    return;
  }
  const magBtn = e.target.closest('.mag-btn');
  if (magBtn) {
    openMagnifier({
      native: magBtn.dataset.magNative || '',
      roman: magBtn.dataset.magRoman || '',
      pt: magBtn.dataset.magPt || '',
      lang: currentLang,
    });
  }
});

// PWA install prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  renderHeader(parseRoute());
});

// Boot
applyThemeAndScale();
initModal();
initMagnifier();
initRadioBar();
window.addEventListener('hashchange', handleRoute);
handleRoute();

// Register Service Worker for 100% offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
