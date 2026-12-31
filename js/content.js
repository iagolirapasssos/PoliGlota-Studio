// PoliGlota Studio — carrega o curso e junta lições novas, módulos da versão 4 e lições da própria pessoa
import { state, saveState, isLessonDone } from './state.js';
import { lessonKey, unitKey } from './ratings.js';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const LEVEL_NAMES = {
  A1: 'Primeiros passos',
  A2: 'Dia a dia',
  B1: 'Independência',
  B2: 'Fluência',
  C1: 'Domínio',
};

const cache = new Map();
export async function fetchJson(path) {
  if (!cache.has(path)) {
    cache.set(path, fetch(path).then((r) => {
      if (!r.ok) throw new Error(`Não consegui carregar ${path}`);
      return r.json();
    }));
    cache.get(path).catch(() => cache.delete(path));
  }
  return cache.get(path);
}
export const loadShared = (name) => fetchJson(`js/data/${name}.json`);

const row = ([native, roman, pt]) => ({ native, roman, pt });

function fromDialogue(base, lines) {
  const people = [...new Set(lines.map((l) => l.speaker))];
  const alternates = people.length === 2 && lines.every((l, i) => l.speaker === people[i % 2]);
  return {
    ...base,
    other: people[0],
    otherNative: true,
    first: 'other',
    lines: lines.map((l) => ({
      native: l.native,
      roman: l.roman || '',
      pt: l.pt,
      side: alternates ? undefined : people.indexOf(l.speaker) % 2,
    })),
  };
}

/** Módulos e diálogos da versão 4, no mesmo formato das lições novas. */
function legacyUnits(data) {
  return LEVELS.map((level) => {
    const lessons = data.modules.filter((m) => m.level === level).map((m) => fromDialogue({
      id: `m${m.num}`,
      legacy: m.num,
      level,
      title: m.title,
      tip: m.grammar,
      note: m.writingNote || '',
      vocab: m.expressions.map((e) => ({ native: e.native, roman: e.roman || '', pt: e.pt, ex: e.exNative, exPt: e.exPt })),
    }, m.dialogue));
    (data.dialogues || []).filter((d) => d.level === level).forEach((d) => lessons.push(fromDialogue({
      id: d.id, level, title: d.title, vocab: [], tip: '',
    }, d.lines)));
    return {
      id: `base-${level}`, level, title: 'Fundamentos', icon: 'menu_book',
      desc: 'Gramática explicada, expressões e diálogos', lessons,
    };
  }).filter((u) => u.lessons.length);
}

/** Curso completo de um idioma: { units, lessons, byId }. As lições próprias entram na hora. */
export async function loadCourse(lang) {
  const [course, old] = await Promise.all([loadShared(`course_${lang}`), loadShared(lang)]);
  const fresh = course.units.map((u) => ({
    ...u,
    lessons: u.lessons.map((l) => ({ ...l, level: u.level, icon: u.icon, lines: l.lines.map(row), vocab: l.vocab.map(row) })),
  }));
  const legacy = legacyUnits(old);
  const units = LEVELS.flatMap((lv) => [...fresh.filter((u) => u.level === lv), ...legacy.filter((u) => u.level === lv)]);
  const lessons = units.flatMap((u) => u.lessons.map((l) => Object.assign(l, { unit: u.id, icon: l.icon || u.icon })));
  const mine = customLessons(lang);
  const byId = new Map([...lessons, ...mine].map((l) => [l.id, l]));
  const rateKeys = new Set([...lessons.map((l) => lessonKey(lang, l.id)), ...units.map((u) => unitKey(lang, u.id))]);
  return { units, lessons, mine, byId, rateKeys, about: old.scriptNote || '' };
}

/** De quem é cada fala: 0 = quem abre a conversa, 1 = quem responde. */
export const sideOf = (lesson, i) => lesson.lines[i].side ?? i % 2;
/** Papel padrão do aluno, em número de lado. */
export const mySide = (lesson) => (lesson.first === 'me' ? 0 : 1);

/** Próxima lição: a primeira não feita depois da última concluída, senão a primeira pendente. */
export function nextLesson(course, lang) {
  let last = -1;
  let when = 0;
  course.lessons.forEach((l, i) => {
    const at = state.lessonsDone[`${lang}:${l.id}`]?.at || 0;
    if (at > when) { when = at; last = i; }
  });
  const after = course.lessons.slice(last + 1).find((l) => !isLessonDone(lang, l));
  return after || course.lessons.find((l) => !isLessonDone(lang, l)) || course.lessons[0];
}

// ---------- Lições da pessoa ----------
const clip = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Valida e limpa uma lição criada, importada de arquivo ou recebida por link. */
export function cleanLesson(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('O conteúdo não é uma lição do PoliGlota.');
  const title = clip(raw.title, 80);
  if (!title) throw new Error('Falta o título da lição.');
  const items = (list, max) => (Array.isArray(list) ? list : []).slice(0, max)
    .map((l) => ({ native: clip(l?.native, 300), roman: clip(l?.roman, 300), pt: clip(l?.pt, 300) }))
    .filter((l) => l.native && l.pt);
  const lines = items(raw.lines, 60);
  if (lines.length < 2) throw new Error('A conversa precisa de pelo menos duas falas, cada uma com a tradução.');
  return {
    title,
    level: LEVELS.includes(raw.level) ? raw.level : 'A1',
    other: clip(raw.other, 40) || 'Outra pessoa',
    first: raw.first === 'me' ? 'me' : 'other',
    tip: clip(raw.tip, 500),
    lines,
    vocab: items(raw.vocab, 60),
  };
}

export function customLessons(lang) {
  return (Array.isArray(state.custom?.[lang]) ? state.custom[lang] : [])
    .map((l) => { try { return { ...cleanLesson(l), id: String(l.id), mine: true, icon: 'edit_note' }; } catch { return null; } })
    .filter(Boolean);
}

export function saveCustom(lang, lesson, id = null) {
  const list = Array.isArray(state.custom[lang]) ? state.custom[lang] : (state.custom[lang] = []);
  const clean = { ...cleanLesson(lesson), id: id || `my-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` };
  const at = list.findIndex((l) => l.id === id);
  if (at >= 0) list[at] = clean;
  else list.push(clean);
  saveState();
  return clean.id;
}

export function deleteCustom(lang, id) {
  state.custom[lang] = (state.custom[lang] || []).filter((l) => l.id !== id);
  saveState();
}

/** Lê o texto colado, uma fala por linha: "Hello! = Olá!". Linhas com * são palavras-chave. */
export function parsePasted(text) {
  const lines = [];
  const vocab = [];
  const bad = [];
  String(text || '').split('\n').forEach((raw, i) => {
    const s = raw.trim();
    if (!s) return;
    const isWord = s.startsWith('*');
    const parts = s.replace(/^[*\-•]\s*/, '').split(/\s*(?:=|\t|\|)\s*/).filter(Boolean);
    if (parts.length < 2) { bad.push(i + 1); return; }
    const item = parts.length >= 3
      ? { native: parts[0], roman: parts[1], pt: parts.slice(2).join(' ') }
      : { native: parts[0], roman: '', pt: parts[1] };
    (isWord ? vocab : lines).push(item);
  });
  return { lines, vocab, bad };
}
export const toPasted = (l) => [
  ...l.lines.map((x) => [x.native, x.roman, x.pt].filter(Boolean).join(' = ')),
  ...(l.vocab.length ? ['', ...l.vocab.map((x) => `* ${[x.native, x.roman, x.pt].filter(Boolean).join(' = ')}`)] : []),
].join('\n');

const b64 = {
  enc: (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))),
};
export const shareCode = (lesson) => b64.enc(JSON.stringify(cleanLesson(lesson)));
export const readShareCode = (code) => cleanLesson(JSON.parse(b64.dec(code)));

// ---------- Revisão ----------
const NEW_PER_DAY = 12;

/** Palavras já vistas nas lições, mais qualquer cartão que a pessoa já revisou antes. */
export async function reviewDeck(lang) {
  const course = await loadCourse(lang);
  const deck = new Map(Object.entries(state.words[lang] || {}).map(([native, w]) => [native, { native, ...w }]));
  const lab = await loadShared(`lab_${lang}`);
  const known = [...course.lessons.flatMap((l) => l.vocab), ...lab];
  for (const w of known) {
    if (!deck.has(w.native) && state.srs[`${lang}:${w.native}`]) deck.set(w.native, { native: w.native, roman: w.roman || '', pt: w.pt });
  }
  return [...deck.values()];
}

export function dueCards(lang, deck) {
  const now = Date.now();
  const again = deck.filter((c) => state.srs[`${lang}:${c.native}`]?.due <= now);
  const fresh = deck.filter((c) => !state.srs[`${lang}:${c.native}`]).slice(0, NEW_PER_DAY);
  return [...again, ...fresh];
}

/** Baralho amplo para jogos: tudo o que está no curso. */
export async function fullDeck(lang) {
  const course = await loadCourse(lang);
  const seen = new Set();
  const out = [];
  for (const l of course.lessons) {
    for (const w of [...l.vocab, ...l.lines]) {
      if (seen.has(w.native)) continue;
      seen.add(w.native);
      out.push({ native: w.native, roman: w.roman, pt: w.pt, level: l.level });
    }
  }
  return out;
}
