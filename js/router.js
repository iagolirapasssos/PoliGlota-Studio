// PoliGlota Studio v4.0 — Hash Router (GitHub Pages compatible)
const VALID_LANGS = ['en', 'zh', 'ko', 'fr'];

export function parseRoute(hashStr = window.location.hash) {
  const clean = String(hashStr || '#/').replace(/^#/, '').split('?')[0];
  const parts = clean.split('/').filter(Boolean);

  if (parts.length === 0) return { name: 'dashboard' };
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'media') return { name: 'media' };

  const lang = parts[0];
  if (!VALID_LANGS.includes(lang)) return { name: 'dashboard' };
  if (parts.length === 1) return { name: 'language', lang };

  const section = parts[1];
  if (section === 'm' && parts[2]) {
    return { name: 'unit', lang, num: Number(parts[2]) || 1, tab: parts[3] || 'vocab' };
  }
  const map = {
    roadmap: 'roadmap',
    conversation: 'conversation',
    dialogues: 'dialogues',
    dictionary: 'dictionary',
    lab: 'lab',
    readings: 'readings',
    flashcards: 'flashcards',
    quiz: 'quiz',
    exams: 'exams',
    progress: 'progress',
  };
  if (map[section]) return { name: map[section], lang };
  return { name: 'language', lang };
}

export function navigate(hash) {
  window.location.hash = hash;
}
