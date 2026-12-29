import { getState, LANG_META, LANG_ORDER, getLangProgress } from '../state.js';
import { icon, renderBreadcrumb } from '../ui.js';

export function renderProgress(langId) {
  const state = getState();
  const meta = LANG_META[langId];
  const acc = state.quizAnsweredTotal ? Math.round((state.quizCorrectTotal / state.quizAnsweredTotal) * 100) : 0;
  const dailyPct = Math.min(100, Math.round((state.dailyXp / Math.max(1, state.dailyGoal)) * 100));
  const favCount = Object.values(state.favorites).filter(Boolean).length;

  return `
    <div class="space-y-6 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: meta.name, href: `#/${langId}` },
        { label: 'Progresso' }
      ])}

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div class="text-xs font-bold text-slate-400 uppercase flex items-center gap-1">${icon('bolt', 'ms-sm text-amber-500 ms-filled')} XP total</div>
          <div class="text-3xl font-extrabold text-slate-900 mt-2">${state.xp}</div>
          <div class="text-xs text-slate-500 mt-1">Hoje: ${state.dailyXp} XP</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div class="text-xs font-bold text-slate-400 uppercase flex items-center gap-1">${icon('local_fire_department', 'ms-sm text-orange-500 ms-filled')} Sequência</div>
          <div class="text-3xl font-extrabold text-slate-900 mt-2">${state.streak}</div>
          <div class="text-xs text-slate-500 mt-1">${state.streak === 1 ? 'dia consecutivo' : 'dias consecutivos'}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div class="text-xs font-bold text-slate-400 uppercase flex items-center gap-1">${icon('emoji_events', 'ms-sm text-indigo-500')} Quizzes</div>
          <div class="text-3xl font-extrabold text-slate-900 mt-2">${state.quizzesDone}</div>
          <div class="text-xs text-slate-500 mt-1">Precisão média: ${acc}%</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div class="text-xs font-bold text-slate-400 uppercase flex items-center gap-1">${icon('star', 'ms-sm text-amber-500 ms-filled')} Favoritos</div>
          <div class="text-3xl font-extrabold text-slate-900 mt-2">${favCount}</div>
          <div class="text-xs text-slate-500 mt-1">Salvos nos módulos</div>
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-lg font-extrabold text-slate-900">Meta diária</h2>
          <span class="text-sm font-bold text-emerald-700">${dailyPct}%</span>
        </div>
        <div class="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
          <div class="h-full bg-emerald-500 rounded-full transition-all" style="width:${dailyPct}%"></div>
        </div>
        <p class="text-xs text-slate-500 mt-2">${state.dailyXp} de ${state.dailyGoal} XP conquistados hoje.</p>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
        <h2 class="text-lg font-extrabold text-slate-900 mb-4">Desempenho por idioma</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${LANG_ORDER.map(id => {
            const lm = LANG_META[id];
            const p = getLangProgress(id);
            return `
              <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2.5">
                    <span class="px-2 py-1 rounded-lg ${lm.badgeBg} text-white lang-iso-badge">${lm.iso}</span>
                    <div>
                      <div class="text-sm font-bold text-slate-900">${lm.name}</div>
                      <div class="text-xs text-slate-500">${p.masteredCount}/${p.total} termos · ${p.dialoguesCount}/${p.dialoguesTotal} diálogos</div>
                    </div>
                  </div>
                  <span class="text-sm font-extrabold ${lm.textAccent}">${p.pct}%</span>
                </div>
                <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mt-3">
                  <div class="h-full ${lm.badgeBg} rounded-full transition-all" style="width:${p.pct}%"></div>
                </div>
                <a href="#/${id}" class="inline-flex items-center gap-1 mt-3 text-xs font-bold ${lm.textAccent} hover:underline">
                  <span>Abrir ${lm.name}</span>
                  ${icon('arrow_forward', 'ms-sm')}
                </a>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}
