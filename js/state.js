export const STORAGE_KEY = 'poliglota_studio_v4';

export const LANG_META = {
  en: {
    id: 'en',
    iso: 'EN',
    name: 'Inglês',
    nativeName: 'English',
    speechLang: 'en-US',
    mymemoryPair: 'en|pt-BR',
    badgeBg: 'bg-indigo-600',
    softBg: 'bg-indigo-50',
    softBorder: 'border-indigo-200',
    textAccent: 'text-indigo-700',
    btnBg: 'bg-indigo-600 hover:bg-indigo-700',
    ring: 'ring-indigo-200',
    labTitle: 'Fonética & Phrasal Verbs',
    labIcon: 'record_voice_over'
  },
  zh: {
    id: 'zh',
    iso: 'ZH',
    name: 'Chinês',
    nativeName: '中文',
    speechLang: 'zh-CN',
    mymemoryPair: 'zh-CN|pt-BR',
    badgeBg: 'bg-rose-600',
    softBg: 'bg-rose-50',
    softBorder: 'border-rose-200',
    textAccent: 'text-rose-700',
    btnBg: 'bg-rose-600 hover:bg-rose-700',
    ring: 'ring-rose-200',
    labTitle: '4 Tons & Hanzi',
    labIcon: 'draw'
  },
  ko: {
    id: 'ko',
    iso: 'KO',
    name: 'Coreano',
    nativeName: '한국어',
    speechLang: 'ko-KR',
    mymemoryPair: 'ko|pt-BR',
    badgeBg: 'bg-teal-600',
    softBg: 'bg-teal-50',
    softBorder: 'border-teal-200',
    textAccent: 'text-teal-700',
    btnBg: 'bg-teal-600 hover:bg-teal-700',
    ring: 'ring-teal-200',
    labTitle: 'Hangul & Sílabas',
    labIcon: 'grid_view'
  },
  fr: {
    id: 'fr',
    iso: 'FR',
    name: 'Francês',
    nativeName: 'Français',
    speechLang: 'fr-FR',
    mymemoryPair: 'fr|pt-BR',
    badgeBg: 'bg-violet-600',
    softBg: 'bg-violet-50',
    softBorder: 'border-violet-200',
    textAccent: 'text-violet-700',
    btnBg: 'bg-violet-600 hover:bg-violet-700',
    ring: 'ring-violet-200',
    labTitle: 'Fonética & Verbos',
    labIcon: 'graphic_eq'
  }
};

export const LANG_ORDER = ['en', 'zh', 'ko', 'fr'];

export const defaultState = {
  activeLang: 'en',
  darkMode: true,
  wordScale: 1.25,     // 0.85 to 1.8
  xp: 0,
  dailyXp: 0,
  dailyGoal: 100,
  streak: 1,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  lastAccessed: null,
  speechRate: 1.0,     // 0.5, 0.7, 0.85, 1.0, 1.2
  slowRate: 0.58,      // Dedicated "Ler devagar" rate
  sfxEnabled: true,
  mastered: {},
  favorites: {},
  dialoguesDone: {},
  roadmapChecks: {},
  srsLevel: {},
  quizzesDone: 0,
  quizCorrectTotal: 0,
  quizAnsweredTotal: 0
};

let currentState = loadState();
const dataCache = {};
let labExtraCache = {};
let flashExtraCache = {};

export function applyPreferencesToDOM() {
  const html = document.documentElement;
  if (currentState.darkMode) {
    html.classList.add('dark');
  } else {
    html.classList.remove('dark');
  }
  const scale = Math.min(1.85, Math.max(0.85, Number(currentState.wordScale) || 1.25));
  html.style.setProperty('--word-scale', String(scale));
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('poliglota_studio_v3') || localStorage.getItem('poliglota_studio_v2');
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    const merged = { ...structuredClone(defaultState), ...parsed };
    const today = new Date().toISOString().slice(0, 10);
    if (merged.lastActiveDate !== today) {
      const last = new Date(merged.lastActiveDate);
      const now = new Date(today);
      const diffDays = Math.round((now - last) / 86400000);
      merged.streak = diffDays === 1 ? (merged.streak || 1) + 1 : 1;
      merged.dailyXp = 0;
      merged.lastActiveDate = today;
    }
    return merged;
  } catch {
    return structuredClone(defaultState);
  }
}

export function getState() {
  return currentState;
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
  } catch {
    // Ignore storage errors
  }
  applyPreferencesToDOM();
}

export function resetState() {
  currentState = structuredClone(defaultState);
  saveState();
}

export function importState(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('JSON inválido');
  currentState = { ...structuredClone(defaultState), ...obj };
  saveState();
}

export function addXp(amount, label = '') {
  currentState.xp += amount;
  currentState.dailyXp += amount;
  saveState();
  if (label) {
    import('./ui.js').then(m => m.showToast(`+${amount} XP · ${label}`, 'success'));
  }
}

export function setLastAccessed(lang, unitId, unitTitle, tab = 'lesson') {
  currentState.activeLang = lang;
  currentState.lastAccessed = { lang, unitId, unitTitle, tab };
  saveState();
}

export async function loadLanguageData(langId) {
  if (!LANG_META[langId]) return null;
  if (dataCache[langId]) return dataCache[langId];
  const res = await fetch(`js/data/${langId}.json`);
  if (!res.ok) throw new Error(`Falha ao carregar dados de ${langId}`);
  const json = await res.json();
  dataCache[langId] = json;
  return json;
}

export async function loadAllLanguagesData() {
  await Promise.all(LANG_ORDER.map(id => loadLanguageData(id)));
  return dataCache;
}

export function getCachedData(langId) {
  return dataCache[langId] || null;
}


export async function loadExtras() {
  try {
    const [labRes, flashRes] = await Promise.all([
      fetch('js/data/lab_extra.json'),
      fetch('js/data/flash_extra.json')
    ]);
    if (labRes.ok) labExtraCache = await labRes.json();
    if (flashRes.ok) flashExtraCache = await flashRes.json();
  } catch {
    // Extras optional fallback
  }
}

export async function loadLabBank(langId) {
  if (labExtraCache[langId] && labExtraCache[langId].length > 250) return labExtraCache[langId];
  try {
    const res = await fetch(`js/data/lab_${langId}.json`);
    if (res.ok) labExtraCache[langId] = await res.json();
  } catch {
    // Fallback to already cached labExtra
  }
  return labExtraCache[langId] || [];
}

export function getLabExtra(langId) {
  return labExtraCache[langId] || [];
}

export function getFlashExtra(langId) {
  return flashExtraCache[langId] || [];
}

export function getAllItems(langData) {
  if (!langData || !langData.units) return [];
  const unitItems = langData.units.flatMap(u =>
    u.items.map(it => ({ ...it, unitId: u.num, unitTitle: u.title }))
  );
  const extra = flashExtraCache[langData.id] || [];
  return [...unitItems, ...extra];
}

export function getLangProgress(langId) {
  const data = dataCache[langId];
  if (!data) return { masteredCount: 0, total: 0, pct: 0, dialoguesCount: 0, dialoguesTotal: 0 };
  const items = getAllItems(data);
  const masteredCount = items.filter(it => currentState.mastered[it.id]).length;
  const pct = items.length ? Math.round((masteredCount / items.length) * 100) : 0;
  const dialogues = data.dialogues || [];
  const dialoguesCount = dialogues.filter(d => currentState.dialoguesDone[d.id]).length;
  return { masteredCount, total: items.length, pct, dialoguesCount, dialoguesTotal: dialogues.length };
}
