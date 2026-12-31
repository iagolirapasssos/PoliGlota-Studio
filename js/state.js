// PoliGlota Studio — estado salvo no aparelho, revisão espaçada (SM-2), XP e conquistas
const STORAGE_KEY = 'poliglota_studio_v4';

export const LANGS = {
  en: { code: 'en', name: 'Inglês', nativeName: 'English', short: 'EN', color: 'var(--lang-en)', bcp47: 'en-US' },
  es: { code: 'es', name: 'Espanhol', nativeName: 'Español', short: 'ES', color: 'var(--lang-es)', bcp47: 'es-MX' },
  fr: { code: 'fr', name: 'Francês', nativeName: 'Français', short: 'FR', color: 'var(--lang-fr)', bcp47: 'fr-FR' },
  zh: { code: 'zh', name: 'Chinês', nativeName: '中文', short: 'ZH', color: 'var(--lang-zh)', bcp47: 'zh-CN' },
  ko: { code: 'ko', name: 'Coreano', nativeName: '한국어', short: 'KO', color: 'var(--lang-ko)', bcp47: 'ko-KR' },
};

// Dia no fuso da pessoa: às 21h no Brasil ainda é hoje, não amanhã.
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const todayKey = () => dayKey();
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

const DEFAULT_STATE = {
  theme: 'auto', // auto | light | dark
  lang: null, // idioma em estudo
  dailyGoal: 40,
  // Acessibilidade
  fontScale: 1,
  contrast: false,
  spacing: false,
  calm: false, // menos movimento
  soundOff: false,
  micOff: false,
  moreTime: false,
  showRoman: true,
  // Conversação
  handsFree: true,
  lessonsDone: {}, // { "en:comer-1": { best, at } }
  chatDone: {}, // { "en:comer-1:0": 92 }, um por papel
  poly: { langs: ['en', 'es'] }, // línguas do Poliglota, na ordem de aparecer
  polyDone: {}, // { "comer-1": { best, langs, at } }
  words: {}, // { en: { "coffee": { roman, pt } } } palavras já vistas
  custom: {}, // { en: [lição, ...] } criadas ou importadas
  ratings: {}, // { "en:l:comer-1": { value, at, sent } } notas dadas neste aparelho
  ratingsOff: false,
  raterSeed: '', // segredo que gera as chaves anônimas das notas
  speechRate: 0.95,
  accentEn: 'en-US',
  accentFr: 'fr-FR',
  accentEs: 'es-MX',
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
    return migrate({ ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) });
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

// Quem já usava a versão 4 mantém XP, módulos, cartões e conversas.
function migrate(s) {
  if ('darkMode' in s) {
    delete s.darkMode;
    s.fontScale = 1; // a escala antiga media outra coisa
  }
  return s;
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
  const root = document.documentElement;
  const dark = state.theme === 'dark' || (state.theme !== 'light' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', Boolean(dark));
  root.classList.toggle('contrast', Boolean(state.contrast));
  root.classList.toggle('spacing', Boolean(state.spacing));
  root.classList.toggle('calm', Boolean(state.calm));
  root.classList.toggle('no-roman', !state.showRoman);
  root.style.fontSize = `${Math.round((state.fontScale || 1) * 100)}%`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1716' : '#f2f5f1');
}

export function addXP(amount = 10) {
  const today = todayKey();
  if (state.lastActiveDate !== today) {
    const yesterday = dayKey(daysAgo(1));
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
    const d = daysAgo(i);
    const key = dayKey(d);
    const label = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    days.push({ key, label, xp: (state.xpHistory && state.xpHistory[key]) || 0 });
  }
  return days;
}

export function isModuleDone(lang, num) {
  return Boolean(state.completedModules[lang] && state.completedModules[lang].includes(num));
}

export function getActiveVoiceLang(lang) {
  if (lang === 'en') return state.accentEn || 'en-US';
  if (lang === 'fr') return state.accentFr || 'fr-FR';
  if (lang === 'es') return state.accentEs || 'es-MX';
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


export function todayXP() {
  return state.xpHistory?.[todayKey()] || 0;
}

/** A sequência só aparece se a pessoa estudou hoje ou ontem. */
export function currentStreak() {
  const last = state.lastActiveDate;
  return last === todayKey() || last === dayKey(daysAgo(1)) ? state.streak || 0 : 0;
}

export function isLessonDone(lang, lesson) {
  if (lesson.legacy) return isModuleDone(lang, lesson.legacy);
  return Boolean(state.lessonsDone[`${lang}:${lesson.id}`]);
}

export function finishLesson(lang, lesson, score = 0) {
  const already = isLessonDone(lang, lesson);
  if (lesson.legacy && !already) (state.completedModules[lang] ||= []).push(lesson.legacy);
  const key = `${lang}:${lesson.id}`;
  const prev = state.lessonsDone[key];
  state.lessonsDone[key] = { best: Math.max(prev?.best || 0, score), at: Date.now() };
  learnWords(lang, lesson.vocab);
  addXP(already ? 10 : 30);
  return !already;
}

/** Guarda palavras e frases para a revisão. */
export function learnWords(lang, items) {
  const bag = (state.words[lang] ||= {});
  for (const it of items) if (!bag[it.native]) bag[it.native] = { roman: it.roman || '', pt: it.pt };
  saveState();
}

/** Lição do Poliglota: as palavras vão para a revisão de cada língua. */
export function finishPoly(id, langs, items, score) {
  const already = Boolean(state.polyDone[id]);
  state.polyDone[id] = { best: Math.max(state.polyDone[id]?.best || 0, score), langs: [...langs], at: Date.now() };
  for (const l of langs) learnWords(l, items.map((w) => ({ ...w.all[l], pt: w.pt })));
  addXP(already ? 10 : 15 * langs.length);
  return !already;
}

export function recordChat(lang, lesson, role, score) {
  const key = `${lang}:${lesson.id}:${role}`;
  state.chatDone[key] = Math.max(state.chatDone[key] || 0, score);
  addXP(15);
}

export const countLessons = (lang) =>
  Object.keys(state.lessonsDone).filter((k) => !lang || k.startsWith(`${lang}:`)).length;
export const countChats = (lang) =>
  Object.keys(state.chatDone).filter((k) => !lang || k.startsWith(`${lang}:`)).length;

export function getUnlockedBadges() {
  const totalModulesDone = new Set([
    ...Object.keys(state.lessonsDone),
    ...Object.entries(state.completedModules).flatMap(([l, a]) => a.map((n) => `${l}:m${n}`)),
  ]).size;
  const convCount = countChats() + Object.keys(state.convDone || {}).length;
  const srsCount = Object.keys(state.srs || {}).length;
  const examCount = Object.keys(state.examBest || {}).length;
  return [
    { id: 'first_xp', icon: 'bolt', title: 'Primeiro passo', desc: 'Ganhe seus primeiros 10 XP', ok: state.xp >= 10 },
    { id: 'mod_5', icon: 'menu_book', title: 'Bom ritmo', desc: 'Conclua 5 lições', ok: totalModulesDone >= 5 },
    { id: 'conv_10', icon: 'mic', title: 'Boa conversa', desc: 'Termine 10 conversas', ok: convCount >= 10 },
    { id: 'srs_20', icon: 'style', title: 'Memória afiada', desc: 'Revise 20 palavras', ok: srsCount >= 20 },
    { id: 'streak_3', icon: 'local_fire_department', title: 'Três seguidos', desc: 'Estude 3 dias seguidos', ok: state.streak >= 3 },
    { id: 'exam_1', icon: 'workspace_premium', title: 'Prova feita', desc: 'Termine 1 simulado', ok: examCount >= 1 },
  ];
}

export function exportBackup() {
  return JSON.stringify(state, null, 2);
}

export function importBackup(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !('xp' in parsed)) throw new Error('Este arquivo não é uma cópia do PoliGlota.');
  const clean = structuredClone(DEFAULT_STATE);
  for (const k of [...Object.keys(DEFAULT_STATE), 'darkMode']) {
    if (!(k in parsed)) continue;
    const base = DEFAULT_STATE[k];
    const v = parsed[k];
    if (base && typeof base === 'object' && (!v || typeof v !== 'object' || Array.isArray(v))) continue;
    if (typeof base === 'number' && !Number.isFinite(v)) continue;
    clean[k] = v;
  }
  Object.assign(state, migrate(clean));
  delete state.darkMode;
  saveState();
  applyThemeAndScale();
}

/** Zera só o progresso: as lições criadas e as preferências ficam. */
export function resetProgress() {
  const zero = ['xp', 'xpHistory', 'streak', 'lastActiveDate', 'completedModules', 'srs', 'convDone', 'convBest',
    'convLast', 'roadmapChecks', 'examBest', 'lessonsDone', 'chatDone', 'polyDone', 'words'];
  for (const k of zero) state[k] = structuredClone(DEFAULT_STATE[k]);
  saveState();
}
