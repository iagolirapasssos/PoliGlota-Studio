import { getState, LANG_META } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb, renderPagination } from '../ui.js';

const PER_PAGE = 6;
const filterState = {
  level: 'all',
  theme: 'all',
  query: '',
  page: 1,
  openId: null
};

export function getDialoguesFilterState() {
  return filterState;
}

export function renderDialogues(langId, data, activeLineIdx = -1) {
  const state = getState();
  const meta = LANG_META[langId];
  const all = data.dialogues || [];

  const levels = Array.from(new Set(all.map(d => d.level)));
  const themes = Array.from(new Set(all.map(d => d.theme)));

  const q = filterState.query.trim().toLowerCase();
  const filtered = all.filter(d => {
    if (filterState.level !== 'all' && d.level !== filterState.level) return false;
    if (filterState.theme !== 'all' && d.theme !== filterState.theme) return false;
    if (q) {
      const hay = `${d.title} ${d.situation} ${d.theme} ${d.level}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filterState.openId) {
    const dlg = all.find(d => d.id === filterState.openId);
    if (dlg) {
      const isDone = !!state.dialoguesDone[dlg.id];
      return `
        <div class="space-y-5 animate-pop">
          ${renderBreadcrumb([
            { label: 'Dashboard', href: '#/' },
            { label: meta.name, href: `#/${langId}` },
            { label: 'Biblioteca de Diálogos', href: `#/${langId}/dialogues` },
            { label: dlg.title }
          ])}

          <button type="button" id="btn-dlg-back" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition">
            ${icon('arrow_back', 'ms-sm')}
            <span>Voltar para a biblioteca</span>
          </button>

          <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div class="flex flex-wrap items-center gap-2 mb-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${meta.softBg} ${meta.textAccent}">${escapeHtml(dlg.level)}</span>
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">${escapeHtml(dlg.theme)}</span>
                  <span class="text-xs text-slate-500 font-semibold">${escapeHtml(dlg.situation)}</span>
                </div>
                <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">${escapeHtml(dlg.title)}</h1>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-play-dlg-slow="${dlg.id}" class="play-dlg-slow-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:opacity-90 transition">
                  ${icon('slow_motion_video', 'ms-sm')}
                  <span>Ouvir devagar</span>
                </button>
                <button type="button" data-play-dlg="${dlg.id}" class="play-dlg-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.btnBg} transition">
                  ${icon('headphones', 'ms-sm')}
                  <span>Ouvir tudo</span>
                </button>
                <button type="button" id="btn-stop-speech" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition">
                  ${icon('stop', 'ms-sm')}
                  <span>Parar</span>
                </button>
                <button type="button" data-done-dlg="${dlg.id}" class="done-dlg-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  isDone ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-900 text-white hover:bg-slate-800'
                }">
                  ${icon(isDone ? 'check_circle' : 'task_alt', 'ms-sm')}
                  <span>${isDone ? 'Concluído' : 'Marcar concluído (+10 XP)'}</span>
                </button>
              </div>
            </div>

            <div class="mt-6 space-y-3">
              ${dlg.lines
                .map((line, idx) => {
                  const isPlaying = idx === activeLineIdx;
                  return `
                    <div class="flex items-start gap-3 ${idx % 2 === 1 ? 'flex-row-reverse text-right' : ''}">
                      <div class="w-9 h-9 rounded-full ${idx % 2 === 0 ? meta.badgeBg + ' text-white' : 'bg-slate-200 text-slate-700'} flex items-center justify-center text-xs font-bold shrink-0">
                        ${escapeHtml(line.speaker.slice(0, 2).toUpperCase())}
                      </div>
                      <div class="max-w-xl rounded-2xl px-4 py-3 border transition ${
                        isPlaying
                          ? 'ring-2 ring-indigo-300 border-indigo-400 bg-indigo-50'
                          : idx % 2 === 0
                            ? 'bg-slate-50 border-slate-200'
                            : `${meta.softBg} ${meta.softBorder}`
                      }">
                        <div class="flex items-center gap-1.5 ${idx % 2 === 1 ? 'justify-end' : ''}">
                          <span class="text-[11px] font-bold text-slate-500">${escapeHtml(line.speaker)}</span>
                          <button type="button" data-mag-native="${escapeHtml(line.native)}" data-mag-roman="${escapeHtml(line.roman || '')}" data-mag-pt="${escapeHtml(line.pt)}" class="mag-btn p-1 rounded-md hover:bg-white/70 text-slate-500 transition" title="Ampliar na Lupa">
                            ${icon('zoom_in', 'ms-sm')}
                          </button>
                          <button type="button" data-slow="${escapeHtml(line.native)}" class="slow-btn p-1 rounded-md hover:bg-white/70 text-amber-700 transition" title="Ler devagar">
                            ${icon('slow_motion_video', 'ms-sm')}
                          </button>
                          <button type="button" data-speak="${escapeHtml(line.native)}" class="speak-btn p-1 rounded-md hover:bg-white/70 text-slate-600 transition" title="Ouvir fala">
                            ${icon('volume_up', 'ms-sm')}
                          </button>
                        </div>
                        <p class="font-native dialogue-display font-bold text-slate-900 mt-1">${escapeHtml(line.native)}</p>
                        ${line.roman ? `<p class="text-xs font-semibold ${meta.textAccent} mt-0.5">${escapeHtml(line.roman)}</p>` : ''}
                        <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(line.pt)}</p>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      `;
    }
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(totalPages, Math.max(1, filterState.page));
  filterState.page = currentPage;
  const pageItems = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  return `
    <div class="space-y-5 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: meta.name, href: `#/${langId}` },
        { label: 'Biblioteca de Diálogos' }
      ])}

      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            ${icon('forum', `ms-lg ${meta.textAccent}`)}
            <span>Biblioteca de Diálogos — ${meta.name}</span>
          </h1>
          <p class="text-sm text-slate-500 mt-1">${all.length} conversas reais organizadas por nível, tema e situação.</p>
        </div>
        <div class="text-xs font-bold px-3 py-1.5 rounded-xl ${meta.softBg} ${meta.textAccent} shrink-0">
          ${filtered.length} resultados
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label for="dlg-search" class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Situação ou título</label>
          <input id="dlg-search" type="text" value="${escapeHtml(filterState.query)}" placeholder="Ex: café, aeroporto, médico..."
            class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:border-indigo-400" />
        </div>
        <div>
          <label for="dlg-level" class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Nível</label>
          <select id="dlg-level" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="all" ${filterState.level === 'all' ? 'selected' : ''}>Todos os níveis</option>
            ${levels.map(lv => `<option value="${escapeHtml(lv)}" ${filterState.level === lv ? 'selected' : ''}>${escapeHtml(lv)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label for="dlg-theme" class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Tema</label>
          <select id="dlg-theme" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="all" ${filterState.theme === 'all' ? 'selected' : ''}>Todos os temas</option>
            ${themes.map(th => `<option value="${escapeHtml(th)}" ${filterState.theme === th ? 'selected' : ''}>${escapeHtml(th)}</option>`).join('')}
          </select>
        </div>
        <div class="flex items-end">
          <button type="button" id="btn-dlg-clear" class="w-full px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition inline-flex items-center justify-center gap-1">
            ${icon('filter_alt_off', 'ms-sm')}
            <span>Limpar filtros</span>
          </button>
        </div>
      </div>

      ${
        pageItems.length === 0
          ? `<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">Nenhum diálogo encontrado com os filtros atuais.</div>`
          : `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              ${pageItems
                .map(d => {
                  const isDone = !!state.dialoguesDone[d.id];
                  return `
                    <div class="bg-white rounded-2xl border ${isDone ? 'border-emerald-300' : 'border-slate-200'} p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition">
                      <div>
                        <div class="flex items-center justify-between gap-2 mb-2">
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.softBg} ${meta.textAccent}">${escapeHtml(d.level)}</span>
                          ${isDone ? `<span class="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-0.5">${icon('check_circle', 'ms-sm')} Concluído</span>` : `<span class="text-[11px] font-semibold text-slate-400">${d.lines.length} falas</span>`}
                        </div>
                        <h3 class="text-base font-extrabold text-slate-900 leading-snug">${escapeHtml(d.title)}</h3>
                        <p class="text-xs text-slate-500 mt-1">${escapeHtml(d.theme)} · ${escapeHtml(d.situation)}</p>
                        <div class="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-700 font-native line-clamp-2">
                          "${escapeHtml(d.lines[0]?.native || '')}"
                        </div>
                      </div>
                      <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <button type="button" data-open-dlg="${d.id}" class="open-dlg-btn inline-flex items-center gap-1.5 text-xs font-bold ${meta.textAccent} hover:underline">
                          <span>Abrir conversa</span>
                          ${icon('arrow_forward', 'ms-sm')}
                        </button>
                        <div class="flex items-center gap-1">
                          <button type="button" data-slow="${escapeHtml(d.lines[0]?.native || '')}" class="slow-btn p-1.5 rounded-lg bg-amber-50 text-amber-800 hover:opacity-85 transition" title="Ouvir devagar">
                            ${icon('slow_motion_video', 'ms-sm')}
                          </button>
                          <button type="button" data-speak="${escapeHtml(d.lines[0]?.native || '')}" class="speak-btn p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition" title="Ouvir abertura">
                            ${icon('volume_up', 'ms-sm')}
                          </button>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
            ${renderPagination(currentPage, totalPages, 'data-dlg-page')}
          `
      }
    </div>
  `;
}
