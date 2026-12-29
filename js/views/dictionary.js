import { LANG_META } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export const dictViewState = {
  query: '',
  loading: false,
  result: null,
  error: '',
  history: []
};

export function renderDictionary(langId) {
  const meta = LANG_META[langId];
  const r = dictViewState.result;

  const suggestions = {
    en: ['hello', 'coffee', 'journey', 'schedule', 'knowledge', 'curiosity'],
    zh: ['你好', '谢谢', '茶', '水', '好', '学习'],
    ko: ['안녕하세요', '사랑', '커피', '물', '친구', '감사합니다'],
    fr: ['bonjour', 'merci', 'croissant', 'voyage', 'musique', 'lumière']
  };

  return `
    <div class="max-w-3xl mx-auto space-y-5 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: meta.name, href: `#/${langId}` },
        { label: 'Dicionário Ao Vivo' }
      ])}

      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h1 class="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              ${icon('menu_book', `ms-lg ${meta.textAccent}`)}
              <span>Dicionário &amp; Pronúncia — ${meta.name}</span>
            </h1>
            <p class="text-xs sm:text-sm text-slate-500 mt-1">
              Consulta gratuita via Free Dictionary API, Wiktionary, Datamuse e MyMemory com áudio garantido em modo normal e lento.
            </p>
          </div>
          <span class="px-2.5 py-1 rounded-lg ${meta.badgeBg} text-white lang-iso-badge">${meta.iso}</span>
        </div>

        <form id="dict-search-form" class="flex flex-col sm:flex-row gap-2.5">
          <div class="relative flex-1">
            <input id="dict-input" type="text" value="${escapeHtml(dictViewState.query)}"
              placeholder="Digite uma palavra ou expressão em ${meta.name}..."
              class="w-full pl-4 pr-10 py-3 rounded-2xl border border-slate-200 text-base font-native font-semibold focus:border-indigo-500" />
            <span class="ms ms-sm text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
          </div>
          <button type="submit" class="px-6 py-3 rounded-2xl text-sm font-bold text-white ${meta.btnBg} transition inline-flex items-center justify-center gap-1.5 shrink-0">
            ${icon('search', 'ms-sm')}
            <span>Pesquisar</span>
          </button>
        </form>

        <div class="mt-4 flex flex-wrap items-center gap-2">
          <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sugestões:</span>
          ${(suggestions[langId] || [])
            .map(
              w => `
            <button type="button" data-dict-quick="${escapeHtml(w)}"
              class="dict-quick-btn font-native px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition">
              ${escapeHtml(w)}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      ${
        dictViewState.loading
          ? `
            <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
              <div class="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
                ${icon('progress_activity', 'ms-md animate-spin')}
                <span>Consultando dicionários open source...</span>
              </div>
            </div>
          `
          : ''
      }

      ${
        !dictViewState.loading && r && r.langId === langId
          ? `
            <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5 animate-pop">
              <div class="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div class="font-native word-display-lg font-extrabold text-slate-900">${escapeHtml(r.word)}</div>
                  ${r.phonetic ? `<div class="text-base font-semibold ${meta.textAccent} mt-1">${escapeHtml(r.phonetic)}</div>` : ''}
                  ${
                    r.translationPt
                      ? `<div class="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
                          ${icon('translate', 'ms-sm')}
                          <span>${escapeHtml(r.translationPt)}</span>
                        </div>`
                      : ''
                  }
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" data-mag-native="${escapeHtml(r.word)}" data-mag-roman="${escapeHtml(r.phonetic || '')}" data-mag-pt="${escapeHtml(r.translationPt || '')}"
                    class="mag-btn p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition" title="Abrir na Lupa">
                    ${icon('zoom_in', 'ms-md')}
                  </button>
                  <button type="button" data-slow="${escapeHtml(r.word)}"
                    class="slow-btn inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:opacity-90 transition" title="Ler devagar">
                    ${icon('slow_motion_video', 'ms-sm')}
                    <span>Lento</span>
                  </button>
                  ${
                    r.audioUrl
                      ? `<button type="button" data-audio-url="${escapeHtml(r.audioUrl)}" data-audio-fallback="${escapeHtml(r.word)}"
                          class="audio-url-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white ${meta.btnBg} transition">
                          ${icon('volume_up', 'ms-sm')}
                          <span>Ouvir MP3</span>
                        </button>`
                      : `<button type="button" data-speak="${escapeHtml(r.word)}"
                          class="speak-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white ${meta.btnBg} transition">
                          ${icon('volume_up', 'ms-sm')}
                          <span>Ouvir voz</span>
                        </button>`
                  }
                </div>
              </div>

              ${
                r.meanings.length
                  ? `
                    <div class="space-y-4 pt-4 border-t border-slate-100">
                      ${r.meanings
                        .map(
                          m => `
                        <div>
                          <span class="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${meta.softBg} ${meta.textAccent}">${escapeHtml(m.partOfSpeech)}</span>
                          <ul class="mt-2.5 space-y-2">
                            ${m.definitions
                              .map(
                                d => `
                              <li class="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-800">
                                <p class="font-medium">${escapeHtml(d.text)}</p>
                                ${
                                  d.example
                                    ? `<div class="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                                        <span class="italic font-native">"${escapeHtml(d.example)}"</span>
                                        <button type="button" data-speak="${escapeHtml(d.example)}" class="speak-btn p-1 rounded-lg hover:bg-slate-200 text-slate-600 shrink-0" title="Ouvir exemplo">
                                          ${icon('volume_up', 'ms-sm')}
                                        </button>
                                      </div>`
                                    : ''
                                }
                              </li>
                            `
                              )
                              .join('')}
                          </ul>
                        </div>
                      `
                        )
                        .join('')}
                    </div>
                  `
                  : `<p class="text-xs text-slate-500 pt-3 border-t border-slate-100">Nenhuma definição extra encontrada nas APIs externas para este termo, mas você pode ouvir a pronúncia e abrir na Lupa acima.</p>`
              }

              ${
                r.related && r.related.length
                  ? `
                    <div class="pt-4 border-t border-slate-100">
                      <div class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Palavras relacionadas (Datamuse)</div>
                      <div class="flex flex-wrap gap-2">
                        ${r.related
                          .map(
                            w => `
                          <button type="button" data-dict-quick="${escapeHtml(w)}" class="dict-quick-btn px-3 py-1 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition">
                            ${escapeHtml(w)}
                          </button>
                        `
                          )
                          .join('')}
                      </div>
                    </div>
                  `
                  : ''
              }

              <div class="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>Fontes: ${r.sourcesUsed.length ? r.sourcesUsed.map(escapeHtml).join(' · ') : 'Web Speech API'}</span>
                <div class="flex items-center gap-3">
                  ${r.sourceLinks
                    .map(
                      s => `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="font-bold ${meta.textAccent} hover:underline inline-flex items-center gap-1">${escapeHtml(s.label)} ${icon('open_in_new', 'ms-sm')}</a>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
          `
          : ''
      }
    </div>
  `;
}
