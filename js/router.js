import { LANG_META } from './state.js';

export function parseRoute(hashStr = window.location.hash) {
  const clean = (hashStr || '#/').replace(/^#\/?/, '').split('?')[0];
  const parts = clean.split('/').filter(Boolean);

  if (parts.length === 0) {
    return { view: 'dashboard' };
  }

  if (parts[0] === 'settings') {
    return { view: 'settings' };
  }

  const lang = parts[0];
  if (!LANG_META[lang]) {
    return { view: 'dashboard' };
  }

  if (parts.length === 1) {
    return { view: 'language', lang };
  }

  const section = parts[1];
  if (section === 'm' && parts[2]) {
    const unitNum = Math.max(1, parseInt(parts[2], 10) || 1);
    const allowedTabs = ['lesson', 'dialogue', 'grammar', 'practice'];
    const tab = allowedTabs.includes(parts[3]) ? parts[3] : 'lesson';
    return { view: 'unit', lang, unitNum, tab };
  }

  if (['roadmap', 'conversation', 'dialogues', 'dictionary', 'lab', 'flashcards', 'quiz', 'progress'].includes(section)) {
    return { view: section, lang };
  }

  return { view: 'language', lang };
}

export function navigate(hash) {
  if (window.location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = hash;
  }
}

export function startRouter(onRoute) {
  const handle = () => {
    const route = parseRoute(window.location.hash);
    onRoute(route);
  };
  window.addEventListener('hashchange', handle);
  handle();
}
