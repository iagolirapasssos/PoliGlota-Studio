// PoliGlota Studio v4.0 — State, SM-2 SRS, 7-day XP, Badges & Unified Data Loaders
const STORAGE_KEY = 'poliglota_studio_v4';

export const LANGS = {
  en: { code: 'en', name: 'Inglês', nativeName: 'English', short: 'EN', color: '#4f46e5', bcp47: 'en-US' },
  zh: { code: 'zh', name: 'Chinês', nativeName: '中文', short: 'ZH', color: '#e11d48', bcp47: 'zh-CN' },
  ko: { code: 'ko', name: 'Coreano', nativeName: '한국어', short: 'KO', color: '#0d9488', bcp47: 'ko-KR' },
  fr: { code: 'fr', name: 'Francês', nativeName: 'Français', short: 'FR', color: '#7c3aed', bcp47: 'fr-FR' },
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_STATE = {
  darkMode: true,
  fontScale: 1.25,
  speechRate: 0.95,
  accentEn: 'en-US',
  accentFr: 'fr-FR',
  xp: 0,
  xpHistory: {},
  streak: 0,
  lastActiveDate: null,
  completedModules: {}, // { en: [1, 2], ... }
  bookmarks: {}, // { en: [{ native, roman, pt }], ... }
  srs: {}, // { "en:expr": { interval, ease, reps, due } }
  convDone: {}, // { "en-cafe-1": true }
  convBest: {}, // { "en-cafe-1": 92 }
  convLast: {}, // { en: { scenario: 'cafe', index: 0 } }
  roadmapChecks: {}, // { "en-m1": true }
  examBest: {}, // { en: 80 }
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(DEFAULT_STATE), ...parsed };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export const state = loadState();

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('localStorage save error:', e);
  }
}

export function applyThemeAndScale() {
  document.documentElement.classList.toggle('dark', Boolean(state.darkMode));
  document.documentElement.style.setProperty('--word-scale', String(state.fontScale || 1.25));
}

export function addXP(amount = 10) {
  const today = todayKey();
  if (state.lastActiveDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    state.streak = state.lastActiveDate === yesterday ? (state.streak || 0) + 1 : 1;
    state.lastActiveDate = today;
  }
  state.xp = (state.xp || 0) + amount;
  state.xpHistory = state.xpHistory || {};
  state.xpHistory[today] = (state.xpHistory[today] || 0) + amount;
  saveState();
}

export function getLast7DaysXP() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    days.push({ key, label, xp: (state.xpHistory && state.xpHistory[key]) || 0 });
  }
  return days;
}

export function toggleModuleDone(lang, num) {
  state.completedModules[lang] = state.completedModules[lang] || [];
  const arr = state.completedModules[lang];
  const idx = arr.indexOf(num);
  if (idx >= 0) {
    arr.splice(idx, 1);
    saveState();
    return false;
  }
  arr.push(num);
  addXP(30);
  return true;
}

export function isModuleDone(lang, num) {
  return Boolean(state.completedModules[lang] && state.completedModules[lang].includes(num));
}

export function getLangProgress(lang, totalModules = 14) {
  const done = (state.completedModules[lang] || []).length;
  return { done, total: totalModules, pct: totalModules ? Math.round((done / totalModules) * 100) : 0 };
}

export function getActiveVoiceLang(lang) {
  if (lang === 'en') return state.accentEn || 'en-US';
  if (lang === 'fr') return state.accentFr || 'fr-FR';
  return LANGS[lang]?.bcp47 || 'en-US';
}

// SM-2 Spaced Repetition Algorithm
export function rateCardSM2(cardKey, quality) {
  // quality: 0 (Errei), 3 (Difícil), 4 (Bom), 5 (Fácil)
  const prev = state.srs[cardKey] || { interval: 0, ease: 2.5, reps: 0, due: 0 };
  let { interval, ease, reps } = prev;
  if (quality < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.round(interval * ease);
    reps += 1;
  }
  ease = Math.max(1.3, +(ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2));
  const due = Date.now() + interval * 86400000;
  state.srs[cardKey] = { interval, ease, reps, due };
  addXP(quality >= 3 ? 10 : 4);
  return state.srs[cardKey];
}

export function getDueCardsCount(lang, cards) {
  const now = Date.now();
  return cards.filter((c) => {
    const rec = state.srs[`${lang}:${c.native}`];
    return !rec || rec.due <= now;
  }).length;
}

export function recordConversation(lang, id, score) {
  state.convDone[id] = true;
  const prev = state.convBest[id] || 0;
  if (score > prev) state.convBest[id] = score;
  addXP(score >= 70 ? 15 : 8);
}

export function getUnlockedBadges() {
  const totalModulesDone = Object.values(state.completedModules).reduce((s, a) => s + a.length, 0);
  const convCount = Object.keys(state.convDone || {}).length;
  const srsCount = Object.keys(state.srs || {}).length;
  const examCount = Object.keys(state.examBest || {}).length;
  return [
    { id: 'first_xp', icon: 'bolt', title: 'Primeiro Passo', desc: 'Ganhe seus primeiros 10 XP', ok: state.xp >= 10 },
    { id: 'mod_5', icon: 'menu_book', title: 'Estudante Dedicado', desc: 'Conclua 5 módulos', ok: totalModulesDone >= 5 },
    { id: 'conv_10', icon: 'mic', title: 'Boa Pronúncia', desc: 'Complete 10 conversas por voz', ok: convCount >= 10 },
    { id: 'srs_20', icon: 'style', title: 'Memória Afiada', desc: 'Revise 20 cards no SM-2', ok: srsCount >= 20 },
    { id: 'streak_3', icon: 'local_fire_department', title: 'Ritmo Constante', desc: 'Sequência de 3 dias', ok: state.streak >= 3 },
    { id: 'exam_1', icon: 'workspace_premium', title: 'Rumo à Certificação', desc: 'Finalize 1 simulado', ok: examCount >= 1 },
  ];
}

export function exportBackup() {
  return JSON.stringify(state, null, 2);
}

export function importBackup(jsonText) {
  const parsed = JSON.parse(jsonText);
  Object.assign(state, structuredClone(DEFAULT_STATE), parsed);
  saveState();
  applyThemeAndScale();
}

export function resetProgress() {
  Object.assign(state, structuredClone(DEFAULT_STATE));
  saveState();
  applyThemeAndScale();
}

// Unified Data Caches (in-memory)
const dataCache = {};
const convCache = {};
const labCache = {};

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Falha ao carregar ${path}`);
  return res.json();
}

export async function loadLanguageData(lang) {
  if (!dataCache[lang]) dataCache[lang] = await fetchJson(`js/data/${lang}.json`);
  return dataCache[lang];
}

export async function loadConversationBank(lang) {
  if (!convCache[lang]) convCache[lang] = await fetchJson(`js/data/conv_${lang}.json`);
  return convCache[lang];
}

export async function loadLabBank(lang) {
  if (!labCache[lang]) labCache[lang] = await fetchJson(`js/data/lab_${lang}.json`);
  return labCache[lang];
}

export async function loadSharedJson(name) {
  const key = `__shared_${name}`;
  if (!dataCache[key]) dataCache[key] = await fetchJson(`js/data/${name}.json`);
  return dataCache[key];
}

// Unified flashcard deck derived from module expressions + lab items (no duplicated files)
export async function buildUnifiedDeck(lang) {
  const langData = await loadLanguageData(lang);
  const labItems = await loadLabBank(lang);
  const deck = [];
  for (const mod of langData.modules) {
    for (const ex of mod.expressions) {
      deck.push({
        native: ex.native,
        roman: ex.roman || '',
        pt: ex.pt,
        source: `M${mod.num} · ${mod.level}`,
      });
    }
  }
  const seen = new Set(deck.map((d) => d.native));
  for (const it of labItems.slice(0, 260)) {
    if (!seen.has(it.native)) {
      seen.add(it.native);
      deck.push({
        native: it.native,
        roman: it.roman || '',
        pt: it.pt,
        source: `Lab · ${it.cat}`,
      });
    }
  }
  return deck;
}
