import { LANG_META } from './state.js';

const memoryCache = new Map();

async function fetchJsonWithTimeout(url, timeoutMs = 6500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Consulta combinada em APIs gratuitas e open source (sem chave):
 * 1. Free Dictionary API (dictionaryapi.dev) -> EN com MP3 de pronúncia, IPA e exemplos
 * 2. FreeDictionaryAPI.com (Wiktionary / wiktextract) -> EN, ZH, KO, FR
 * 3. Datamuse API -> palavras relacionadas / sinônimos em inglês
 * 4. MyMemory API -> tradução rápida para pt-BR
 */
export async function lookupWord(langId, rawWord) {
  const word = String(rawWord || '').trim();
  if (!word) return null;

  const cacheKey = `${langId}:${word.toLowerCase()}`;
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey);
  }

  const meta = LANG_META[langId];
  const encoded = encodeURIComponent(word);

  const result = {
    word,
    langId,
    phonetic: '',
    audioUrl: '',
    translationPt: '',
    meanings: [],
    related: [],
    sourceLinks: [],
    sourcesUsed: []
  };

  // Run requests in parallel
  const tasks = [];

  // Translation to Portuguese via MyMemory
  tasks.push(
    fetchJsonWithTimeout(`https://api.mymemory.translated.net/get?q=${encoded}&langpair=${meta.mymemoryPair}`).then(data => {
      const tr = data?.responseData?.translatedText;
      if (tr && tr.toLowerCase() !== word.toLowerCase()) {
        result.translationPt = tr;
        result.sourcesUsed.push('MyMemory');
      }
    })
  );

  // English rich dictionary + audio MP3
  if (langId === 'en') {
    tasks.push(
      fetchJsonWithTimeout(`https://api.dictionaryapi.dev/api/v2/entries/en/${encoded}`).then(data => {
        if (!Array.isArray(data) || !data[0]) return;
        const entry = data[0];
        result.sourcesUsed.push('dictionaryapi.dev');
        if (entry.phonetic) result.phonetic = entry.phonetic;
        if (Array.isArray(entry.phonetics)) {
          const withAudio = entry.phonetics.find(p => p.audio);
          if (withAudio) result.audioUrl = withAudio.audio;
          if (!result.phonetic) {
            const withText = entry.phonetics.find(p => p.text);
            if (withText) result.phonetic = withText.text;
          }
        }
        if (Array.isArray(entry.meanings)) {
          entry.meanings.slice(0, 3).forEach(m => {
            const defs = (m.definitions || []).slice(0, 3).map(d => ({
              text: d.definition,
              example: d.example || ''
            }));
            if (defs.length) {
              result.meanings.push({
                partOfSpeech: m.partOfSpeech || 'termo',
                definitions: defs
              });
            }
          });
        }
        if (entry.sourceUrls && entry.sourceUrls[0]) {
          result.sourceLinks.push({ label: 'Wiktionary', url: entry.sourceUrls[0] });
        }
      })
    );

    tasks.push(
      fetchJsonWithTimeout(`https://api.datamuse.com/words?ml=${encoded}&max=8`).then(data => {
        if (Array.isArray(data) && data.length) {
          result.related = data.map(x => x.word).slice(0, 8);
          result.sourcesUsed.push('Datamuse');
        }
      })
    );
  }

  // Multilingual Wiktionary via FreeDictionaryAPI.com (EN, ZH, KO, FR)
  tasks.push(
    fetchJsonWithTimeout(`https://freedictionaryapi.com/api/v1/entries/${langId}/${encoded}`).then(data => {
      if (!data || !Array.isArray(data.entries) || !data.entries.length) return;
      const entry = data.entries[0];
      result.sourcesUsed.push('FreeDictionaryAPI.com');

      if (!result.phonetic && Array.isArray(entry.pronunciations) && entry.pronunciations.length) {
        const p = entry.pronunciations[0];
        result.phonetic = typeof p === 'string' ? p : (p.text || '');
      }

      if (result.meanings.length === 0 && Array.isArray(entry.senses)) {
        const defs = entry.senses.slice(0, 4).map(s => ({
          text: s.definition || '',
          example: Array.isArray(s.examples) && s.examples[0] ? s.examples[0] : ''
        })).filter(d => d.text);
        if (defs.length) {
          result.meanings.push({
            partOfSpeech: entry.partOfSpeech || 'definição',
            definitions: defs
          });
        }
      }

      if (data.source?.url) {
        const already = result.sourceLinks.some(s => s.url === data.source.url);
        if (!already) result.sourceLinks.push({ label: 'Wiktionary', url: data.source.url });
      }
    })
  );

  await Promise.all(tasks);
  memoryCache.set(cacheKey, result);
  return result;
}
