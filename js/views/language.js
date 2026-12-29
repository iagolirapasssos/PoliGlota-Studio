import { getState, LANG_META, getLangProgress } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb, renderPagination } from '../ui.js';

const UNITS_PER_PAGE = 4;
const pageByLang = { en: 1, zh: 1, ko: 1, fr: 1 };

export function setLanguagePage(langId, page) {
  pageByLang[langId] = page;
}

export function renderLanguage(langId, data) {
  const state = getState();
  const meta = LANG_META[langId];
  const prog = getLangProgress(langId);
  const units = data.units || [];
  const totalPages = Math.max(1, Math.ceil(units.length / UNITS_PER_PAGE));
  const currentPage = Math.min(totalPages, Math.max(1, pageByLang[langId] || 1));
  pageByLang[langId] = currentPage;

  const start = (currentPage - 1) * UNITS_PER_PAGE;
  const pageUnits = units.slice(start, start + UNITS_PER_PAGE);

  return `
    <div class="space-y-6 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: `${meta.name} (${meta.iso})` }
      ])}

      <!-- Language Hero -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div class="flex items-center gap-2 mb-2">
            <span class="px-2.5 py-1 rounded-lg ${meta.badgeBg} text-white lang-iso-badge">${meta.iso}</span>
            <span class="text-xs font-bold ${meta.textAccent}">${escapeHtml(meta.nativeName)}</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">${meta.name}</h1>
          <p class="text-sm text-slate-500 mt-1 max-w-xl">${escapeHtml(data.tagline)}</p>
        </div>

        <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 min-w-[230px] shrink-0">
          <div class="flex items-center justify-between text-xs font-bold text-slate-600 mb-1.5">
            <span>Progresso geral</span>
            <span class="${meta.textAccent}">${prog.pct}%</span>
          </div>
          <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div class="h-full ${meta.badgeBg} rounded-full transition-all duration-300" style="width:${prog.pct}%"></div>
          </div>
          <div class="mt-2.5 flex items-center justify-between text-xs text-slate-500">
            <span>${prog.masteredCount}/${prog.total} expressões</span>
            <span>${units.length} módulos</span>
          </div>
        </div>
      </div>

      <!-- Paginated Modules Grid -->
      <section>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 class="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            ${icon('menu_book', `ms-md ${meta.textAccent}`)}
            <span>Módulos de Estudo</span>
          </h2>
          <span class="text-xs font-semibold text-slate-500">
            Página ${currentPage} de ${totalPages} · ${units.length} módulos
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${pageUnits
            .map(u => {
              const doneCount = u.items.filter(it => state.mastered[it.id]).length;
              const pct = u.items.length ? Math.round((doneCount / u.items.length) * 100) : 0;
              return `
                <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition flex flex-col justify-between">
                  <div>
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${meta.softBg} ${meta.textAccent}">
                        ${escapeHtml(u.level)}
                      </span>
                      <span class="text-xs font-bold ${pct === 100 ? 'text-emerald-700' : 'text-slate-500'}">
                        ${doneCount}/${u.items.length} (${pct}%)
                      </span>
                    </div>
                    <h3 class="text-base sm:text-lg font-extrabold text-slate-900 mt-3">
                      Módulo ${u.num}: ${escapeHtml(u.title)}
                    </h3>
                    <p class="text-xs sm:text-sm text-slate-500 mt-1">${escapeHtml(u.desc)}</p>

                    <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-4">
                      <div class="h-full ${pct === 100 ? 'bg-emerald-500' : meta.badgeBg} rounded-full transition-all" style="width:${pct}%"></div>
                    </div>
                  </div>

                  <div class="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
                      <span class="inline-flex items-center gap-1">${icon('list_alt', 'ms-sm')} ${u.items.length} termos</span>
                      <span class="inline-flex items-center gap-1">${icon('forum', 'ms-sm')} ${u.dialogue ? u.dialogue.length : 0} falas</span>
                    </div>
                    <a href="#/${langId}/m/${u.num}/lesson"
                      class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.btnBg} transition">
                      <span>${pct === 100 ? 'Revisar módulo' : doneCount > 0 ? 'Continuar' : 'Abrir módulo'}</span>
                      ${icon('arrow_forward', 'ms-sm')}
                    </a>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        ${renderPagination(currentPage, totalPages, 'data-unit-page')}
      </section>

      <!-- Section Links -->
      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
        <a href="#/${langId}/roadmap" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center shrink-0">${icon('route', 'ms-md')}</div>
          <div>
            <div class="text-sm font-bold text-slate-900">Trilha até a Fluência</div>
            <div class="text-xs text-slate-500">Etapas A1–C1 e pós-módulos</div>
          </div>
        </a>
        <a href="#/${langId}/conversation" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center shrink-0">${icon('mic', 'ms-md')}</div>
          <div>
            <div class="text-sm font-bold text-slate-900">Conversar Grátis</div>
            <div class="text-xs text-slate-500">Simulador por voz nativo</div>
          </div>
        </a>
        <a href="#/${langId}/dialogues" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center shrink-0">${icon('headphones', 'ms-md')}</div>
          <div>
            <div class="text-sm font-bold text-slate-900">Diálogos</div>
            <div class="text-xs text-slate-500">${(data.dialogues || []).length} conversas</div>
          </div>
        </a>
        <a href="#/${langId}/lab" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center shrink-0">${icon(meta.labIcon, 'ms-md')}</div>
          <div>
            <div class="text-sm font-bold text-slate-900">Laboratório</div>
            <div class="text-xs text-slate-500">${meta.labTitle}</div>
          </div>
        </a>
        <a href="#/${langId}/flashcards" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center shrink-0">${icon('style', 'ms-md')}</div>
          <div>
            <div class="text-sm font-bold text-slate-900">Flashcards SRS</div>
            <div class="text-xs text-slate-500">Revisão inteligente</div>
          </div>
        </a>
        <a href="#/${langId}/quiz" class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center shrink-0">${icon('emoji_events', 'ms-md')}</div>
          <div>
            <div class="text-sm font-bold text-slate-900">Quiz Arena</div>
            <div class="text-xs text-slate-500">Desafios rápidos</div>
          </div>
        </a>
      </section>
    </div>
  `;
}
