import { getState, LANG_META, LANG_ORDER, getLangProgress } from '../state.js';
import { icon, escapeHtml } from '../ui.js';

export function renderDashboard() {
  const state = getState();
  const dailyPct = Math.min(100, Math.round((state.dailyXp / Math.max(1, state.dailyGoal)) * 100));
  const last = state.lastAccessed;
  const lastMeta = last ? LANG_META[last.lang] : null;

  return `
    <div class="space-y-6 animate-pop">
      <!-- Welcome / Stats Strip -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold mb-3">
              ${icon('translate', 'ms-sm')}
              <span>PoliGlota Studio</span>
            </div>
            <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Seu painel de estudos em 4 idiomas
            </h1>
            <p class="text-sm text-slate-500 mt-1.5 max-w-xl">
              Escolha um idioma para explorar módulos organizados, centenas de conversas reais, laboratório de escrita/fonética, flashcards SRS e quizzes.
            </p>
          </div>

          <div class="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-4">
            <div class="flex items-center gap-2.5">
              <div class="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                ${icon('local_fire_department', 'ms-lg ms-filled')}
              </div>
              <div>
                <div class="text-xs font-semibold text-slate-500">Sequência</div>
                <div class="text-base font-extrabold text-slate-900">${state.streak} ${state.streak === 1 ? 'dia' : 'dias'}</div>
              </div>
            </div>
            <div class="flex items-center gap-2.5">
              <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                ${icon('bolt', 'ms-lg ms-filled')}
              </div>
              <div>
                <div class="text-xs font-semibold text-slate-500">XP Total</div>
                <div class="text-base font-extrabold text-slate-900">${state.xp} XP</div>
              </div>
            </div>
            <div class="flex-1 min-w-[160px]">
              <div class="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Meta diária</span>
                <span>${state.dailyXp}/${state.dailyGoal} XP</span>
              </div>
              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div class="h-full bg-emerald-500 rounded-full transition-all duration-300" style="width:${dailyPct}%"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Continue Studying Card -->
        <div class="lg:col-span-5 bg-slate-900 text-white rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              ${icon('play_circle', 'ms-sm')}
              <span>Continuar estudando</span>
            </div>
            ${
              last && lastMeta
                ? `
                  <div class="mt-4 flex items-center gap-3">
                    <span class="px-2.5 py-1 rounded-lg ${lastMeta.badgeBg} text-white lang-iso-badge">${lastMeta.iso}</span>
                    <span class="text-sm font-semibold text-slate-300">${escapeHtml(lastMeta.name)}</span>
                  </div>
                  <h2 class="text-xl font-extrabold mt-2 leading-snug">${escapeHtml(last.unitTitle || `Módulo ${last.unitId}`)}</h2>
                  <p class="text-xs text-slate-400 mt-1">Retome exatamente de onde você parou.</p>
                `
                : `
                  <h2 class="text-xl font-extrabold mt-4 leading-snug">Comece pelo Módulo 1</h2>
                  <p class="text-xs text-slate-400 mt-1">Inicie sua jornada em Inglês, Chinês, Coreano ou Francês e seu progresso aparecerá aqui.</p>
                `
            }
          </div>

          <div class="mt-6 flex flex-wrap items-center gap-2.5">
            <a href="${last && lastMeta ? `#/${last.lang}/m/${last.unitId}/${last.tab || 'lesson'}` : '#/en/m/1/lesson'}"
              class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-bold hover:bg-slate-100 transition">
              <span>${last ? 'Retomar módulo' : 'Começar agora'}</span>
              ${icon('arrow_forward', 'ms-sm')}
            </a>
            <a href="#/${last && lastMeta ? last.lang : 'en'}/dialogues"
              class="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition">
              ${icon('forum', 'ms-sm')}
              <span>Diálogos</span>
            </a>
          </div>
        </div>
      </section>

      <!-- 4 Language Cards -->
      <section>
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-lg font-extrabold text-slate-900">Idiomas disponíveis</h2>
          <a href="#/settings" class="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900 transition">
            ${icon('settings', 'ms-sm')}
            <span>Configurações</span>
          </a>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          ${LANG_ORDER.map(langId => {
            const meta = LANG_META[langId];
            const p = getLangProgress(langId);
            return `
              <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition">
                <div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="px-2.5 py-1 rounded-lg ${meta.badgeBg} text-white lang-iso-badge">${meta.iso}</span>
                    <span class="text-xs font-extrabold ${meta.textAccent}">${p.pct}%</span>
                  </div>
                  <h3 class="text-lg font-extrabold text-slate-900 mt-3">${meta.name}</h3>
                  <p class="font-native text-xs font-semibold text-slate-400">${meta.nativeName}</p>

                  <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-4">
                    <div class="h-full ${meta.badgeBg} rounded-full transition-all duration-300" style="width:${p.pct}%"></div>
                  </div>
                  <div class="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>${p.masteredCount}/${p.total} expressões</span>
                    <span>${p.dialoguesCount}/${p.dialoguesTotal} diálogos</span>
                  </div>
                </div>

                <div class="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                  <a href="#/${langId}" class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white ${meta.btnBg} transition">
                    <span>Abrir trilha</span>
                    ${icon('arrow_forward', 'ms-sm')}
                  </a>
                  <a href="#/${langId}/dialogues" title="Biblioteca de diálogos"
                    class="p-2 rounded-xl ${meta.softBg} ${meta.textAccent} hover:opacity-85 transition">
                    ${icon('headphones', 'ms-sm')}
                  </a>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Quick Study Shortcuts -->
      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <a href="#/${state.activeLang}/roadmap" class="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-slate-300 transition flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center shrink-0">
            ${icon('route', 'ms-lg')}
          </div>
          <div>
            <div class="text-sm font-extrabold text-slate-900">Trilha até a Fluência</div>
            <div class="text-xs text-slate-500">Ordem dos 10 módulos e plano pós-módulos.</div>
          </div>
        </a>

        <a href="#/${state.activeLang}/conversation" class="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-slate-300 transition flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            ${icon('mic', 'ms-lg')}
          </div>
          <div>
            <div class="text-sm font-extrabold text-slate-900">Conversar Grátis</div>
            <div class="text-xs text-slate-500">Prática por voz no navegador sem pagar nada.</div>
          </div>
        </a>
        <a href="#/${state.activeLang}/dialogues" class="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-slate-300 transition flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            ${icon('forum', 'ms-lg')}
          </div>
          <div>
            <div class="text-sm font-extrabold text-slate-900">Biblioteca de Diálogos</div>
            <div class="text-xs text-slate-500">Conversas filtradas por nível, tema e situação.</div>
          </div>
        </a>

        <a href="#/${state.activeLang}/flashcards" class="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-slate-300 transition flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            ${icon('style', 'ms-lg')}
          </div>
          <div>
            <div class="text-sm font-extrabold text-slate-900">Revisão com Flashcards SRS</div>
            <div class="text-xs text-slate-500">Pratique memória espaçada com áudio.</div>
          </div>
        </a>

        <a href="#/${state.activeLang}/quiz" class="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-slate-300 transition flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            ${icon('emoji_events', 'ms-lg')}
          </div>
          <div>
            <div class="text-sm font-extrabold text-slate-900">Quiz Arena</div>
            <div class="text-xs text-slate-500">Múltipla escolha, escuta e montagem de frases.</div>
          </div>
        </a>
      </section>
    </div>
  `;
}
