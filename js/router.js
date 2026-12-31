// PoliGlota Studio — rotas por hash (funciona no GitHub Pages e em WebView)
import { state, LANGS } from './state.js';

const PAGES = ['learn', 'talk', 'practice', 'progress', 'lab', 'readings', 'flashcards', 'quiz', 'exams', 'dictionary', 'mine'];
// Endereços da versão 4 continuam valendo.
const OLD = { roadmap: 'learn', conversation: 'talk', dialogues: 'talk' };

export function parseRoute(hash = window.location.hash) {
  const parts = String(hash || '').replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean).map((p) => {
    try { return decodeURIComponent(p); } catch { return p; }
  });
  const [first, second, third, fourth] = parts;
  if (first === 'settings') return { name: 'settings' };
  if (first === 'apps') return { name: 'apps' };
  if (first === 'poly') return second ? { name: 'polylesson', id: second } : { name: 'poly' };
  if (first === 'media') return { name: 'media' };
  if (!first || !Object.hasOwn(LANGS, first)) return { name: 'home', lang: state.lang };
  const lang = first;
  if (!second) return { name: 'home', lang };
  if (second === 'm' && third) return { name: 'lesson', lang, id: `m${Number(third) || 1}` };
  if (second === 'lesson' && third) return { name: 'lesson', lang, id: third };
  if (second === 'talk' && third) return { name: 'chat', lang, id: third, role: fourth || '' };
  if (second === 'mine' && third === 'add') return { name: 'import', lang, code: fourth || '' };
  if (second === 'mine' && third) return { name: 'editor', lang, id: third === 'new' ? null : third };
  const page = OLD[second] || second;
  return PAGES.includes(page) ? { name: page, lang } : { name: 'home', lang };
}
export const go = (hash) => { window.location.hash = hash; };
