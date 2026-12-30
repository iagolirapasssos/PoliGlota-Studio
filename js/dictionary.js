// PoliGlota Studio v4.0 — Live Open Dictionary APIs (no API keys) + Cache
const DICT_CACHE_KEY = 'poliglota_dict_cache_v4';

function loadCache() {
  try {
    return JSON.parse(localStorage.getItem(DICT_CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveCache(cache) {
  try {
    const keys = Object.keys(cache);
    if (keys.length > 80) delete cache[keys[0]];
    localStorage.setItem(DICT_CACHE_KEY, JSON.stringify(cache));
  } catch {}
}

export async function lookupWord(word, lang = 'en') {
  const clean = String(word || '').trim();
  if (!clean) return { word: '', definitions: [], translation: '', synonyms: [], audioUrl: '' };

  const cache = loadCache();
  const cKey = `${lang}:${clean.toLowerCase()}`;
  if (cache[cKey]) return { ...cache[cKey], fromCache: true };

  const result = {
    word: clean,
    lang,
    phonetic: '',
    audioUrl: '',
    definitions: [],
    synonyms: [],
    translation: '',
    source: '',
  };

  // 1. Free translation via MyMemory (all 4 languages -> pt-BR)
  try {
    const pair = `${lang}|pt-BR`;
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${encodeURIComponent(pair)}`);
    if (r.ok) {
      const data = await r.json();
      if (data?.responseData?.translatedText) {
        result.translation = data.responseData.translatedText;
      }
    }
  } catch {}

  // 2. English rich definitions & MP3 audio via Free Dictionary API + Datamuse
  if (lang === 'en') {
    try {
      const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`);
      if (r.ok) {
        const arr = await r.json();
        const entry = arr[0];
        result.phonetic = entry.phonetic || (entry.phonetics || []).find((p) => p.text)?.text || '';
        result.audioUrl = (entry.phonetics || []).find((p) => p.audio)?.audio || '';
        result.definitions = (entry.meanings || []).flatMap((m) =>
          (m.definitions || []).slice(0, 2).map((d) => ({
            pos: m.partOfSpeech,
            def: d.definition,
            example: d.example || '',
          }))
        ).slice(0, 5);
        result.source = 'Free Dictionary API';
      }
    } catch {}
    try {
      const r = await fetch(`https://api.datamuse.com/words?ml=${encodeURIComponent(clean)}&max=8`);
      if (r.ok) {
        const arr = await r.json();
        result.synonyms = arr.map((x) => x.word);
      }
    } catch {}
  } else {
    // 3. Multi-language Wiktionary entries via FreeDictionaryAPI.com
    try {
      const r = await fetch(`https://freedictionaryapi.com/api/v1/entries/${encodeURIComponent(lang)}/${encodeURIComponent(clean)}`);
      if (r.ok) {
        const data = await r.json();
        const entries = data.entries || [];
        for (const e of entries.slice(0, 2)) {
          if (!result.phonetic && e.pronunciations?.[0]?.text) result.phonetic = e.pronunciations[0].text;
          for (const s of (e.senses || []).slice(0, 2)) {
            result.definitions.push({
              pos: e.partOfSpeech || '',
              def: s.definition || '',
              example: s.examples?.[0] || '',
            });
          }
        }
        if (result.definitions.length) result.source = 'FreeDictionaryAPI.com (Wiktionary)';
      }
    } catch {}
  }

  cache[cKey] = result;
  saveCache(cache);
  return result;
}
