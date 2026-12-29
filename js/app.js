import {
  getState,
  saveState,
  applyPreferencesToDOM,
  addXp,
  setLastAccessed,
  resetState,
  importState,
  LANG_META,
  LANG_ORDER,
  loadAllLanguagesData,
  loadLanguageData,
  getCachedData,
  loadExtras,
  loadLabBank
} from './state.js';
import { startRouter, navigate } from './router.js';
import { speakText, speakSlow, speakDialogue, playAudioUrl, stopSpeech, playSfx } from './audio.js';
import { lookupWord } from './dictionary.js';
import {
  icon,
  escapeHtml,
  showToast,
  initModal,
  openModal,
  closeModal,
  initMagnifier,
  openMagnifier,
  shuffle
} from './ui.js';

import { renderDashboard } from './views/dashboard.js';
import { renderLanguage, setLanguagePage } from './views/language.js';
import { renderUnit, resetUnitQuickQuiz, getUnitQuickQuizState } from './views/unit.js';
import { renderDialogues, getDialoguesFilterState } from './views/dialogues.js';
import { renderDictionary, dictViewState } from './views/dictionary.js';
import { renderLab, labState, labFilterState, initWritingCanvas } from './views/lab.js';
import { renderFlashcards, flashcardState, getFilteredFlashcards } from './views/flashcards.js';
import { renderQuiz, quizState, createQuizSession } from './views/quiz.js';
import { renderProgress } from './views/progress.js';
import { renderSettings } from './views/settings.js';
import { renderRoadmap } from './views/roadmap.js';
import { renderConversation, convState, initConversationScenario, getActiveScenario, getActiveConversation, loadConversationBank, getConversationBank, scoreReply } from './views/conversation.js';

let currentRoute = { view: 'dashboard' };
let activeDialogueLineIdx = -1;
let activeSpeechRec = null;
let deferredInstallPrompt = null;

function adjustWordScale(delta) {
  const state = getState();
  const next = Math.round(Math.min(1.8, Math.max(0.85, (Number(state.wordScale) || 1.25) + delta)) * 100) / 100;
  state.wordScale = next;
  saveState();
  showToast(`Tamanho da fonte: ${Math.round(next * 100)}%`, 'info');
  renderCurrentView();
}

function toggleDarkMode() {
  const state = getState();
  state.darkMode = !state.darkMode;
  saveState();
  renderCurrentView();
}

function renderHeader(route) {
  const state = getState();
  const activeLang = route.lang || state.activeLang || 'en';
  const meta = LANG_META[activeLang];
  const dailyPct = Math.min(100, Math.round((state.dailyXp / Math.max(1, state.dailyGoal)) * 100));
  const scalePct = Math.round((Number(state.wordScale) || 1.25) * 100);

  const subNavHtml =
    route.lang && route.view !== 'dashboard' && route.view !== 'settings'
      ? `
        <div class="border-t border-slate-100 bg-white">
          <div class="max-w-6xl mx-auto px-4 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            <nav class="flex items-center gap-1 py-1.5" aria-label="Navegação do idioma">
              ${[
                { href: `#/${route.lang}/roadmap`, key: 'roadmap', label: 'Trilha', ic: 'route', match: route.view === 'roadmap' },
                { href: `#/${route.lang}`, key: 'language', label: 'Módulos', ic: 'menu_book', match: route.view === 'language' || route.view === 'unit' },
                { href: `#/${route.lang}/conversation`, key: 'conversation', label: 'Conversar', ic: 'mic', match: route.view === 'conversation' },
                { href: `#/${route.lang}/dialogues`, key: 'dialogues', label: 'Diálogos', ic: 'forum', match: route.view === 'dialogues' },
                { href: `#/${route.lang}/dictionary`, key: 'dictionary', label: 'Dicionário', ic: 'dictionary', match: route.view === 'dictionary' },
                { href: `#/${route.lang}/lab`, key: 'lab', label: 'Laboratório', ic: meta.labIcon, match: route.view === 'lab' },
                { href: `#/${route.lang}/flashcards`, key: 'flashcards', label: 'Flashcards', ic: 'style', match: route.view === 'flashcards' },
                { href: `#/${route.lang}/quiz`, key: 'quiz', label: 'Quiz Arena', ic: 'emoji_events', match: route.view === 'quiz' },
                { href: `#/${route.lang}/progress`, key: 'progress', label: 'Progresso', ic: 'monitoring', match: route.view === 'progress' }
              ]
                .map(
                  t => `
                <a href="${t.href}"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                    t.match ? `${meta.softBg} ${meta.textAccent}` : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }">
                  ${icon(t.ic, 'ms-sm')}
                  <span>${t.label}</span>
                </a>
              `
                )
                .join('')}
            </nav>
            <div class="hidden lg:flex items-center gap-2 text-xs text-slate-500 py-1.5 shrink-0">
              <span>Meta:</span>
              <div class="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-full bg-emerald-500 rounded-full transition-all" style="width:${dailyPct}%"></div>
              </div>
              <span class="font-bold text-slate-700">${state.dailyXp}/${state.dailyGoal}</span>
            </div>
          </div>
        </div>
      `
      : '';

  document.getElementById('app-header').innerHTML = `
    <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
      <a href="#/" class="flex items-center gap-2.5 group">
        <div class="w-9 h-9 rounded-xl ${meta.badgeBg} text-white flex items-center justify-center shadow-sm transition-colors">
          ${icon('translate', 'ms-md')}
        </div>
        <div>
          <div class="text-base font-extrabold tracking-tight text-slate-900 leading-none group-hover:text-indigo-600 transition">PoliGlota Studio</div>
          <div class="text-[11px] text-slate-500 font-medium mt-0.5">EN · ZH · KO · FR</div>
        </div>
      </a>

      <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
        ${LANG_ORDER.map(id => {
          const lm = LANG_META[id];
          const active = route.lang === id;
          return `
            <a href="#/${id}"
              class="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                active ? `${lm.badgeBg} text-white shadow-xs` : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }">
              <span class="lang-iso-badge opacity-85">${lm.iso}</span>
              <span class="hidden sm:inline">${lm.name}</span>
            </a>
          `;
        }).join('')}
      </div>

      <!-- Accessibility & Global Controls -->
      <div class="flex items-center gap-1.5">
        <!-- Font size A- / A+ -->
        <div class="flex items-center bg-slate-100 rounded-lg p-0.5" title="Ajustar tamanho das palavras (${scalePct}%)">
          <button id="btn-header-scale-dec" type="button" class="px-2 py-1 rounded-md text-xs font-bold text-slate-700 hover:bg-white transition" aria-label="Diminuir fonte">A-</button>
          <span class="hidden xl:inline text-[10px] font-bold text-slate-500 px-1">${scalePct}%</span>
          <button id="btn-header-scale-inc" type="button" class="px-2 py-1 rounded-md text-xs font-bold text-slate-700 hover:bg-white transition" aria-label="Aumentar fonte">A+</button>
        </div>

        ${deferredInstallPrompt ? `<button id="btn-install-pwa" type="button" title="Instalar PoliGlota Studio" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition">${icon('install_desktop', 'ms-sm')}<span class="hidden md:inline">Instalar</span></button>` : ''}
        <!-- Dark Mode Toggle -->
        <button id="btn-theme-header" type="button" title="${state.darkMode ? 'Modo claro' : 'Modo escuro'}"
          class="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition" aria-label="Alternar tema escuro">
          ${icon(state.darkMode ? 'light_mode' : 'dark_mode', 'ms-sm')}
        </button>

        <div class="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold" title="XP total">
          ${icon('bolt', 'ms-sm text-amber-500 ms-filled')}
          <span>${state.xp}</span>
        </div>

        <a href="#/settings" title="Configurações"
          class="p-2 rounded-lg transition ${route.view === 'settings' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
          ${icon('settings', 'ms-sm')}
        </a>
      </div>
    </div>
    ${subNavHtml}
  `;
}

async function runDictionaryLookup(langId, word) {
  const clean = String(word || '').trim();
  if (!clean) return;
  dictViewState.query = clean;
  dictViewState.loading = true;
  dictViewState.result = null;
  renderCurrentView();
  const res = await lookupWord(langId, clean);
  dictViewState.loading = false;
  dictViewState.result = res;
  renderCurrentView();
}

function submitConversationReply(langId, text) {
  const clean = String(text || '').trim();
  if (!clean) return;
  const active = getActiveScenario(langId);
  if (!active || convState.completed) return;
  const activeConv = getActiveConversation(langId);
  if (!activeConv) return;
  const step = activeConv.steps[convState.stepIdx];
  const score = scoreReply(clean, step.hint, langId);
  convState.lastError = '';
  convState.messages.push({ role: 'user', text: clean, score });
  playSfx(score >= 60 ? 'correct' : 'click');

  if (convState.stepIdx + 1 < activeConv.steps.length) {
    convState.stepIdx += 1;
    const next = activeConv.steps[convState.stepIdx];
    convState.messages.push({ role: 'bot', text: next.bot, roman: next.roman || '', pt: next.pt });
    renderCurrentView();
    setTimeout(() => {
      speakText(next.bot, LANG_META[langId].speechLang);
      const box = document.getElementById('conv-messages');
      if (box) box.scrollTop = box.scrollHeight;
    }, 250);
  } else {
    convState.completed = true;
    addXp(20, 'Conversação concluída');
    renderCurrentView();
    const box = document.getElementById('conv-messages');
    if (box) box.scrollTop = box.scrollHeight;
  }
}

function toggleConversationMic(langId) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    convState.lastError = 'Reconhecimento de voz não suportado neste navegador. Use Chrome/Edge ou digite sua resposta.';
    renderCurrentView();
    return;
  }
  if (convState.isListening && activeSpeechRec) {
    try { activeSpeechRec.stop(); } catch {}
    convState.isListening = false;
    renderCurrentView();
    return;
  }
  stopSpeech();
  const rec = new SR();
  activeSpeechRec = rec;
  rec.lang = LANG_META[langId].speechLang;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  convState.isListening = true;
  convState.lastError = '';
  renderCurrentView();

  rec.onresult = (ev) => {
    const transcript = ev.results?.[0]?.[0]?.transcript || '';
    convState.isListening = false;
    activeSpeechRec = null;
    if (transcript) {
      submitConversationReply(langId, transcript);
    } else {
      convState.lastError = 'Não entendi o áudio. Tente falar novamente mais perto do microfone.';
      renderCurrentView();
    }
  };
  rec.onerror = (ev) => {
    convState.isListening = false;
    activeSpeechRec = null;
    convState.lastError = ev.error === 'not-allowed'
      ? 'Permissão de microfone negada. Libere o acesso ou digite sua resposta abaixo.'
      : 'Não foi possível capturar o áudio. Tente novamente ou digite sua resposta.';
    renderCurrentView();
  };
  rec.onend = () => {
    if (convState.isListening) {
      convState.isListening = false;
      activeSpeechRec = null;
      renderCurrentView();
    }
  };
  try {
    rec.start();
  } catch {
    convState.isListening = false;
    activeSpeechRec = null;
    convState.lastError = 'Falha ao iniciar o microfone.';
    renderCurrentView();
  }
}

function renderCurrentView() {
  const appEl = document.getElementById('app');
  const route = currentRoute;
  renderHeader(route);

  if (route.view === 'dashboard') {
    appEl.innerHTML = renderDashboard();
    return;
  }

  if (route.view === 'settings') {
    appEl.innerHTML = renderSettings();
    const scaleRange = document.getElementById('settings-scale-range');
    const scaleLabel = document.getElementById('settings-scale-label');
    if (scaleRange && scaleLabel) {
      scaleRange.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        getState().wordScale = val;
        scaleLabel.textContent = `${Math.round(val * 100)}%`;
        saveState();
      });
    }
    return;
  }

  const data = getCachedData(route.lang);
  if (!data) {
    appEl.innerHTML = `<div class="p-10 text-center text-sm text-slate-500">Carregando conteúdo de ${LANG_META[route.lang]?.name || route.lang}...</div>`;
    return;
  }

  if (route.view === 'language') {
    appEl.innerHTML = renderLanguage(route.lang, data);
  } else if (route.view === 'unit') {
    appEl.innerHTML = renderUnit(route.lang, data, route.unitNum, route.tab, activeDialogueLineIdx);
  } else if (route.view === 'dialogues') {
    appEl.innerHTML = renderDialogues(route.lang, data, activeDialogueLineIdx);
    const searchInput = document.getElementById('dlg-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const fs = getDialoguesFilterState();
        fs.query = e.target.value;
        fs.page = 1;
        renderCurrentView();
        const fresh = document.getElementById('dlg-search');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
    const levelSel = document.getElementById('dlg-level');
    if (levelSel) {
      levelSel.addEventListener('change', (e) => {
        const fs = getDialoguesFilterState();
        fs.level = e.target.value;
        fs.page = 1;
        renderCurrentView();
      });
    }
    const themeSel = document.getElementById('dlg-theme');
    if (themeSel) {
      themeSel.addEventListener('change', (e) => {
        const fs = getDialoguesFilterState();
        fs.theme = e.target.value;
        fs.page = 1;
        renderCurrentView();
      });
    }
  } else if (route.view === 'dictionary') {
    appEl.innerHTML = renderDictionary(route.lang);
    const form = document.getElementById('dict-search-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('dict-input');
        runDictionaryLookup(route.lang, inp ? inp.value : '');
      });
    }
  } else if (route.view === 'lab') {
    appEl.innerHTML = renderLab(route.lang, data);
    const labSearch = document.getElementById('lab-search');
    if (labSearch) {
      labSearch.addEventListener('input', (e) => {
        labFilterState.query = e.target.value;
        labFilterState.page = 1;
        renderCurrentView();
        const fresh = document.getElementById('lab-search');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
    if (route.lang === 'zh' || route.lang === 'ko') {
      requestAnimationFrame(initWritingCanvas);
    }
  } else if (route.view === 'flashcards') {
    appEl.innerHTML = renderFlashcards(route.lang, data);
  } else if (route.view === 'quiz') {
    appEl.innerHTML = renderQuiz(route.lang);
  } else if (route.view === 'roadmap') {
    appEl.innerHTML = renderRoadmap(route.lang, data);
  } else if (route.view === 'conversation') {
    appEl.innerHTML = renderConversation(route.lang);
    const form = document.getElementById('conv-reply-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('conv-text-input');
        submitConversationReply(route.lang, inp ? inp.value : '');
      });
    }
  } else if (route.view === 'progress') {
    appEl.innerHTML = renderProgress(route.lang);
  }
}

async function handleRoute(route) {
  stopSpeech();
  activeDialogueLineIdx = -1;
  currentRoute = route;

  if (route.lang && route.view !== 'dashboard') {
    const state = getState();
    state.activeLang = route.lang;
    saveState();
    if (!getCachedData(route.lang)) {
      renderHeader(route);
      document.getElementById('app').innerHTML = `<div class="p-10 text-center text-sm text-slate-500">Carregando ${LANG_META[route.lang].name}...</div>`;
      await loadLanguageData(route.lang);
    }
    if (route.view === 'conversation') {
      await loadConversationBank(route.lang);
    }
    if (route.view === 'lab') {
      await loadLabBank(route.lang);
    }
    if (route.view === 'conversation') {
      await loadConversationBank(route.lang);
    }
    if (route.view === 'lab') {
      await loadLabBank(route.lang);
    }
    if (route.view === 'unit') {
      const data = getCachedData(route.lang);
      const u = data?.units?.find(x => x.num === route.unitNum);
      if (u) setLastAccessed(route.lang, u.num, `Módulo ${u.num}: ${u.title}`, route.tab);
    }
  }

  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function bindGlobalEvents() {
  document.addEventListener('click', (e) => {
    const state = getState();
    const langId = currentRoute.lang || state.activeLang || 'en';
    const data = getCachedData(langId);

    // Roadmap post-module confidence checklist
    const rmCheck = e.target.closest('[data-roadmap-check]');
    if (rmCheck) {
      const key = rmCheck.dataset.roadmapCheck;
      if (!state.roadmapChecks) state.roadmapChecks = {};
      state.roadmapChecks[key] = !state.roadmapChecks[key];
      if (state.roadmapChecks[key]) addXp(10, 'Hábito de confiança concluído');
      else saveState();
      renderCurrentView();
      return;
    }

    // Conversation scenario switch / restart / mic
    const convScen = e.target.closest('[data-conv-scenario]');
    if (convScen) {
      stopSpeech();
      if (activeSpeechRec) { try { activeSpeechRec.stop(); } catch {} activeSpeechRec = null; }
      initConversationScenario(langId, convScen.dataset.convScenario);
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-conv-restart')) {
      stopSpeech();
      if (activeSpeechRec) { try { activeSpeechRec.stop(); } catch {} activeSpeechRec = null; }
      initConversationScenario(langId, convState.scenarioId, convState.convIdx);
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-conv-mic')) {
      toggleConversationMic(langId);
      return;
    }

    // PWA Install
    if (e.target.closest('#btn-install-pwa') && deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.finally(() => {
        deferredInstallPrompt = null;
        renderHeader(currentRoute);
      });
      return;
    }

    // Lab Extra Group & Page
    const labGrp = e.target.closest('[data-lab-group]');
    if (labGrp) {
      labFilterState.group = labGrp.dataset.labGroup;
      labFilterState.page = 1;
      renderCurrentView();
      return;
    }
    const labPg = e.target.closest('[data-lab-page]');
    if (labPg && !labPg.disabled) {
      labFilterState.page = Number(labPg.dataset.labPage) || 1;
      renderCurrentView();
      return;
    }

    // Conversation Prev / Next / Random
    if (e.target.closest('#btn-conv-prev')) {
      stopSpeech();
      initConversationScenario(langId, convState.scenarioId, convState.convIdx - 1);
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-conv-next') || e.target.closest('#btn-conv-next-complete')) {
      stopSpeech();
      initConversationScenario(langId, convState.scenarioId, convState.convIdx + 1);
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-conv-random') || e.target.closest('#btn-conv-random-complete')) {
      stopSpeech();
      const sc = getActiveScenario(langId);
      const nextIdx = sc ? Math.floor(Math.random() * sc.conversations.length) : 0;
      initConversationScenario(langId, convState.scenarioId, nextIdx);
      renderCurrentView();
      return;
    }

    // Header & Settings Dark Mode Toggle
    if (e.target.closest('#btn-theme-header') || e.target.closest('#btn-toggle-theme-settings')) {
      toggleDarkMode();
      return;
    }

    // Header & Settings Font Scale A- / A+
    if (e.target.closest('#btn-header-scale-dec') || e.target.closest('#btn-scale-dec')) {
      adjustWordScale(-0.1);
      return;
    }
    if (e.target.closest('#btn-header-scale-inc') || e.target.closest('#btn-scale-inc')) {
      adjustWordScale(0.1);
      return;
    }

    // Magnifier (Lupa)
    const magBtn = e.target.closest('.mag-btn');
    if (magBtn) {
      e.stopPropagation();
      openMagnifier({
        native: magBtn.dataset.magNative || '',
        roman: magBtn.dataset.magRoman || '',
        pt: magBtn.dataset.magPt || '',
        langCode: LANG_META[langId]?.speechLang
      });
      return;
    }

    // Slow Speech Button
    const slowBtn = e.target.closest('.slow-btn');
    if (slowBtn) {
      e.stopPropagation();
      speakSlow(slowBtn.dataset.slow, LANG_META[langId]?.speechLang);
      return;
    }

    // Audio MP3 URL Button (from Dictionary API)
    const audioUrlBtn = e.target.closest('.audio-url-btn');
    if (audioUrlBtn) {
      e.stopPropagation();
      playAudioUrl(audioUrlBtn.dataset.audioUrl, audioUrlBtn.dataset.audioFallback, LANG_META[langId]?.speechLang);
      return;
    }

    // Speak single phrase
    const speakBtn = e.target.closest('.speak-btn');
    if (speakBtn) {
      e.stopPropagation();
      speakText(speakBtn.dataset.speak, LANG_META[langId]?.speechLang);
      return;
    }

    // Stop speech
    if (e.target.closest('#btn-stop-speech')) {
      stopSpeech();
      activeDialogueLineIdx = -1;
      renderCurrentView();
      return;
    }

    // Jump to dictionary from lesson
    const dictJump = e.target.closest('.dict-jump-btn');
    if (dictJump) {
      const word = dictJump.dataset.dictJump;
      navigate(`#/${langId}/dictionary`);
      setTimeout(() => runDictionaryLookup(langId, word), 60);
      return;
    }

    // Dictionary quick suggestion / related word
    const dictQuick = e.target.closest('.dict-quick-btn');
    if (dictQuick) {
      runDictionaryLookup(langId, dictQuick.dataset.dictQuick);
      return;
    }

    // Language Modules Pagination
    const unitPageBtn = e.target.closest('[data-unit-page]');
    if (unitPageBtn) {
      setLanguagePage(langId, Number(unitPageBtn.dataset.unitPage));
      renderCurrentView();
      return;
    }

    // Unit Master / Favorite
    const masterBtn = e.target.closest('.master-btn');
    if (masterBtn) {
      const id = masterBtn.dataset.master;
      if (!state.mastered[id]) {
        state.mastered[id] = true;
        playSfx('success');
        addXp(15, 'Expressão dominada');
      } else {
        delete state.mastered[id];
        saveState();
      }
      renderCurrentView();
      return;
    }

    const favBtn = e.target.closest('.fav-btn');
    if (favBtn) {
      const id = favBtn.dataset.fav;
      state.favorites[id] = !state.favorites[id];
      if (!state.favorites[id]) delete state.favorites[id];
      saveState();
      renderCurrentView();
      return;
    }

    // Play unit dialogue (normal & slow)
    if (e.target.closest('#btn-play-unit-dialogue') && data) {
      const unit = data.units.find(u => u.num === currentRoute.unitNum);
      if (unit && unit.dialogue) {
        speakDialogue(unit.dialogue, LANG_META[langId].speechLang, (idx) => {
          activeDialogueLineIdx = idx;
          renderCurrentView();
        });
      }
      return;
    }
    if (e.target.closest('#btn-play-unit-dialogue-slow') && data) {
      const unit = data.units.find(u => u.num === currentRoute.unitNum);
      if (unit && unit.dialogue) {
        speakDialogue(unit.dialogue, LANG_META[langId].speechLang, (idx) => {
          activeDialogueLineIdx = idx;
          renderCurrentView();
        }, Number(state.slowRate) || 0.58);
      }
      return;
    }

    // Unit quick quiz
    const uqOpt = e.target.closest('.uq-opt-btn');
    if (uqOpt) {
      const uq = getUnitQuickQuizState();
      if (!uq.answered) {
        const q = uq.questions[uq.idx];
        uq.selectedId = uqOpt.dataset.uqOpt;
        uq.answered = true;
        if (uq.selectedId === q.item.id) {
          uq.score += 1;
          playSfx('success');
          addXp(15);
        } else {
          playSfx('error');
        }
        renderCurrentView();
      }
      return;
    }
    if (e.target.closest('#btn-uq-next')) {
      const uq = getUnitQuickQuizState();
      uq.idx += 1;
      uq.answered = false;
      uq.selectedId = null;
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-unit-quiz-restart')) {
      resetUnitQuickQuiz();
      renderCurrentView();
      return;
    }

    // Dialogues library interactions
    const openDlg = e.target.closest('.open-dlg-btn');
    if (openDlg) {
      const fs = getDialoguesFilterState();
      fs.openId = openDlg.dataset.openDlg;
      activeDialogueLineIdx = -1;
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-dlg-back')) {
      stopSpeech();
      const fs = getDialoguesFilterState();
      fs.openId = null;
      activeDialogueLineIdx = -1;
      renderCurrentView();
      return;
    }
    const dlgPageBtn = e.target.closest('[data-dlg-page]');
    if (dlgPageBtn) {
      const fs = getDialoguesFilterState();
      fs.page = Number(dlgPageBtn.dataset.dlgPage);
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-dlg-clear')) {
      const fs = getDialoguesFilterState();
      fs.level = 'all';
      fs.theme = 'all';
      fs.query = '';
      fs.page = 1;
      renderCurrentView();
      return;
    }
    const playDlg = e.target.closest('.play-dlg-btn');
    if (playDlg && data) {
      const dlg = data.dialogues.find(d => d.id === playDlg.dataset.playDlg);
      if (dlg) {
        speakDialogue(dlg.lines, LANG_META[langId].speechLang, (idx) => {
          activeDialogueLineIdx = idx;
          renderCurrentView();
        });
      }
      return;
    }
    const playDlgSlow = e.target.closest('.play-dlg-slow-btn');
    if (playDlgSlow && data) {
      const dlg = data.dialogues.find(d => d.id === playDlgSlow.dataset.playDlgSlow);
      if (dlg) {
        speakDialogue(dlg.lines, LANG_META[langId].speechLang, (idx) => {
          activeDialogueLineIdx = idx;
          renderCurrentView();
        }, Number(state.slowRate) || 0.58);
      }
      return;
    }
    const doneDlg = e.target.closest('.done-dlg-btn');
    if (doneDlg) {
      const id = doneDlg.dataset.doneDlg;
      if (!state.dialoguesDone[id]) {
        state.dialoguesDone[id] = true;
        playSfx('success');
        addXp(10, 'Diálogo concluído');
      } else {
        delete state.dialoguesDone[id];
        saveState();
      }
      renderCurrentView();
      return;
    }

    // Lab interactions
    const hanziBtn = e.target.closest('.hanzi-pick');
    if (hanziBtn) {
      labState.zhSelectedHanzi = Number(hanziBtn.dataset.hanzi);
      renderCurrentView();
      return;
    }
    const koC = e.target.closest('.ko-c-btn');
    if (koC) {
      labState.koConsonantIdx = Number(koC.dataset.koC);
      renderCurrentView();
      return;
    }
    const koV = e.target.closest('.ko-v-btn');
    if (koV) {
      labState.koVowelIdx = Number(koV.dataset.koV);
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-toggle-guide')) {
      labState.showGuide = !labState.showGuide;
      renderCurrentView();
      return;
    }

    // Flashcards interactions
    if (e.target.closest('#flashcard-el')) {
      flashcardState.flipped = !flashcardState.flipped;
      playSfx('click');
      renderCurrentView();
      return;
    }
    const fcFilter = e.target.closest('.fc-filter-btn');
    if (fcFilter) {
      flashcardState.filter = fcFilter.dataset.fcFilter;
      flashcardState.index = 0;
      flashcardState.flipped = false;
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-toggle-roman')) {
      flashcardState.showRoman = !flashcardState.showRoman;
      renderCurrentView();
      return;
    }
    const srsBtn = e.target.closest('.srs-btn');
    if (srsBtn && data) {
      const deck = getFilteredFlashcards(data);
      const card = deck[flashcardState.index];
      if (card) {
        const rating = Number(srsBtn.dataset.srs);
        const cur = state.srsLevel[card.id] || 0;
        state.srsLevel[card.id] = rating === 0 ? 0 : Math.min(4, cur + 1);
        if (rating > 0) {
          playSfx('success');
          addXp(rating * 5, 'Revisão de Flashcard');
        } else {
          playSfx('error');
          saveState();
        }
        flashcardState.flipped = false;
        flashcardState.index = (flashcardState.index + 1) % Math.max(1, deck.length);
        renderCurrentView();
      }
      return;
    }

    // Quiz Arena interactions
    const startQ = e.target.closest('.start-quiz-btn');
    if (startQ && data) {
      const qs = createQuizSession(data, startQ.dataset.startQuiz);
      renderCurrentView();
      if (qs.mode === 'listening' && qs.questions[0]) {
        setTimeout(() => speakText(qs.questions[0].item.native, LANG_META[langId].speechLang), 250);
      }
      return;
    }
    if (e.target.closest('#btn-quiz-menu')) {
      quizState.active = false;
      renderCurrentView();
      return;
    }
    const optBtn = e.target.closest('.quiz-opt-btn');
    if (optBtn && !quizState.answered) {
      const q = quizState.questions[quizState.current];
      quizState.selectedOptionId = optBtn.dataset.opt;
      quizState.answered = true;
      quizState.lastCorrect = quizState.selectedOptionId === q.item.id;
      state.quizAnsweredTotal += 1;
      if (quizState.lastCorrect) {
        quizState.score += 1;
        state.quizCorrectTotal += 1;
        playSfx('success');
        addXp(20);
      } else {
        playSfx('error');
        saveState();
      }
      renderCurrentView();
      return;
    }
    const addTok = e.target.closest('.token-add');
    if (addTok && !quizState.answered) {
      const [tok] = quizState.poolTokens.splice(Number(addTok.dataset.addToken), 1);
      quizState.builtTokens.push(tok);
      playSfx('click');
      renderCurrentView();
      return;
    }
    const remTok = e.target.closest('.token-remove');
    if (remTok && !quizState.answered) {
      const [tok] = quizState.builtTokens.splice(Number(remTok.dataset.removeToken), 1);
      quizState.poolTokens.push(tok);
      playSfx('click');
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-check-sentence') && !quizState.answered) {
      const q = quizState.questions[quizState.current];
      const sep = langId === 'zh' ? '' : ' ';
      const built = quizState.builtTokens.map(t => t.text).join(sep).trim();
      quizState.answered = true;
      quizState.lastCorrect = built === q.answer;
      state.quizAnsweredTotal += 1;
      if (quizState.lastCorrect) {
        quizState.score += 1;
        state.quizCorrectTotal += 1;
        playSfx('success');
        addXp(20);
      } else {
        playSfx('error');
        saveState();
      }
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-next-q')) {
      quizState.current += 1;
      quizState.answered = false;
      quizState.selectedOptionId = null;
      if (quizState.current >= quizState.questions.length) {
        state.quizzesDone += 1;
        saveState();
        if (window.confetti && quizState.score >= Math.ceil(quizState.questions.length * 0.6)) {
          window.confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        }
      } else {
        const nextQ = quizState.questions[quizState.current];
        if (nextQ.type === 'sentence') {
          quizState.builtTokens = [];
          quizState.poolTokens = shuffle(nextQ.tokens.map((t, idx) => ({ id: idx, text: t })));
        } else if (nextQ.type === 'listening') {
          setTimeout(() => speakText(nextQ.item.native, LANG_META[langId].speechLang), 200);
        }
      }
      renderCurrentView();
      return;
    }

    // Settings interactions
    const rateBtn = e.target.closest('.rate-btn');
    if (rateBtn) {
      state.speechRate = Number(rateBtn.dataset.rate);
      saveState();
      showToast(`Velocidade padrão: ${state.speechRate}x`, 'success');
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-toggle-sfx')) {
      state.sfxEnabled = !state.sfxEnabled;
      saveState();
      renderCurrentView();
      return;
    }
    const goalBtn = e.target.closest('.goal-btn');
    if (goalBtn) {
      state.dailyGoal = Number(goalBtn.dataset.goal);
      saveState();
      showToast(`Meta diária: ${state.dailyGoal} XP`, 'success');
      renderCurrentView();
      return;
    }
    if (e.target.closest('#btn-export-json')) {
      const jsonStr = JSON.stringify(state, null, 2);
      openModal({
        title: 'Exportar backup JSON',
        desc: 'Copie o conteúdo abaixo para salvar seu progresso.',
        extraHtml: `<textarea id="export-textarea" readonly class="w-full h-40 p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl">${escapeHtml(jsonStr)}</textarea>`,
        confirmText: 'Copiar JSON',
        onConfirm: () => {
          const ta = document.getElementById('export-textarea');
          if (ta) {
            ta.select();
            try {
              navigator.clipboard ? navigator.clipboard.writeText(ta.value) : document.execCommand('copy');
            } catch {
              document.execCommand('copy');
            }
            showToast('Backup copiado!', 'success');
          }
          closeModal();
        }
      });
      return;
    }
    if (e.target.closest('#btn-import-json')) {
      openModal({
        title: 'Importar backup JSON',
        desc: 'Cole um backup exportado anteriormente para restaurar seu progresso.',
        extraHtml: `<textarea id="import-textarea" placeholder='{"xp": 120, ...}' class="w-full h-40 p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl"></textarea>`,
        confirmText: 'Restaurar',
        onConfirm: () => {
          const ta = document.getElementById('import-textarea');
          try {
            const parsed = JSON.parse(ta.value);
            importState(parsed);
            closeModal();
            showToast('Backup restaurado com sucesso!', 'success');
            renderCurrentView();
          } catch {
            showToast('JSON inválido. Verifique o conteúdo colado.', 'error');
          }
        }
      });
      return;
    }
    if (e.target.closest('#btn-reset-progress')) {
      openModal({
        title: 'Resetar todo o progresso?',
        desc: 'Isso vai zerar seu XP, sequência, palavras dominadas, diálogos concluídos e favoritos.',
        confirmText: 'Sim, resetar',
        confirmClass: 'bg-rose-600 hover:bg-rose-700',
        onConfirm: () => {
          resetState();
          closeModal();
          showToast('Progresso reiniciado.', 'info');
          navigate('#/');
        }
      });
    }
  });

  // Keyboard shortcuts for flashcards (Space flip, A normal, S slow)
  document.addEventListener('keydown', (e) => {
    if (currentRoute.view !== 'flashcards') return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const data = getCachedData(currentRoute.lang);
    if (!data) return;
    if (e.code === 'Space') {
      e.preventDefault();
      flashcardState.flipped = !flashcardState.flipped;
      renderCurrentView();
    } else if (e.key.toLowerCase() === 'a') {
      const deck = getFilteredFlashcards(data);
      const card = deck[flashcardState.index];
      if (card) speakText(card.native, LANG_META[currentRoute.lang].speechLang);
    } else if (e.key.toLowerCase() === 's') {
      const deck = getFilteredFlashcards(data);
      const card = deck[flashcardState.index];
      if (card) speakSlow(card.native, LANG_META[currentRoute.lang].speechLang);
    }
  });
}

async function bootstrap() {
  applyPreferencesToDOM();
  initModal();
  initMagnifier();
  bindGlobalEvents();
  document.getElementById('app').innerHTML = `<div class="p-10 text-center text-sm text-slate-500">Carregando PoliGlota Studio...</div>`;
  try {
    await Promise.all([loadAllLanguagesData(), loadExtras()]);
  } catch (err) {
    console.error(err);
    showToast('Erro ao carregar dados de idiomas. Execute com um servidor local HTTP.', 'error');
  }
  startRouter(handleRoute);
}


  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    renderHeader(currentRoute);
  });

bootstrap();
