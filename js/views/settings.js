import { getState } from '../state.js';
import { icon, renderBreadcrumb } from '../ui.js';

export function renderSettings() {
  const state = getState();
  const goals = [50, 100, 150, 200, 300];
  const rates = [0.5, 0.7, 0.85, 1.0, 1.2];
  const scalePct = Math.round((Number(state.wordScale) || 1.25) * 100);

  return `
    <div class="max-w-3xl mx-auto space-y-6 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: 'Configurações' }
      ])}

      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
        <h1 class="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          ${icon('settings', 'ms-lg text-slate-700')}
          <span>Configurações &amp; Acessibilidade</span>
        </h1>
        <p class="text-sm text-slate-500 mt-1">Personalize tema escuro, tamanho das fontes, velocidade de leitura e backup do progresso.</p>
      </div>

      <!-- Appearance & Font Scale -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-extrabold text-slate-900">Tema de cores</h2>
            <p class="text-xs text-slate-500 mt-0.5">Alterne entre modo claro e modo escuro para estudar com mais conforto.</p>
          </div>
          <button type="button" id="btn-toggle-theme-settings" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200 transition">
            ${icon(state.darkMode ? 'light_mode' : 'dark_mode', 'ms-sm')}
            <span>${state.darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}</span>
          </button>
        </div>

        <div class="pt-5 border-t border-slate-100">
          <div class="flex items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-extrabold text-slate-900">Tamanho das fontes das palavras</h2>
              <p class="text-xs text-slate-500 mt-0.5">Ajuste manualmente a leitura de Inglês, Chinês, Coreano e Francês.</p>
            </div>
            <span id="settings-scale-label" class="text-sm font-extrabold text-indigo-600">${scalePct}%</span>
          </div>
          <div class="mt-3 flex items-center gap-3">
            <button type="button" id="btn-scale-dec" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 transition">A-</button>
            <input id="settings-scale-range" type="range" min="0.85" max="1.8" step="0.05" value="${state.wordScale}" class="flex-1 accent-indigo-600 cursor-pointer" />
            <button type="button" id="btn-scale-inc" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 transition">A+</button>
          </div>
          <div class="mt-3 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center">
            <div class="font-native word-display font-extrabold text-slate-900">你好 · 안녕하세요 · Bonjour · Hello</div>
          </div>
        </div>
      </div>

      <!-- Audio & SFX -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div>
          <h2 class="text-base font-extrabold text-slate-900">Velocidade padrão da pronúncia</h2>
          <p class="text-xs text-slate-500 mt-0.5">O botão "Ler devagar" usa sempre velocidade reduzida (${Number(state.slowRate || 0.58).toFixed(2)}x).</p>
          <div class="flex flex-wrap items-center gap-2 mt-3">
            ${rates
              .map(
                r => `
              <button type="button" data-rate="${r}" class="rate-btn px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                Number(state.speechRate) === r ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }">${r.toFixed(r === 0.85 ? 2 : 1)}x</button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-extrabold text-slate-900">Efeitos sonoros (SFX)</h2>
            <p class="text-xs text-slate-500 mt-0.5">Tons discretos ao acertar, errar ou virar flashcards.</p>
          </div>
          <button type="button" id="btn-toggle-sfx" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            state.sfxEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
          }">
            ${icon(state.sfxEnabled ? 'volume_up' : 'volume_off', 'ms-sm')}
            <span>${state.sfxEnabled ? 'Ativado' : 'Desativado'}</span>
          </button>
        </div>

        <div class="pt-5 border-t border-slate-100">
          <h2 class="text-base font-extrabold text-slate-900">Meta diária de XP</h2>
          <p class="text-xs text-slate-500 mt-0.5">Defina o ritmo ideal para manter sua sequência.</p>
          <div class="flex flex-wrap items-center gap-2 mt-3">
            ${goals
              .map(
                g => `
              <button type="button" data-goal="${g}" class="goal-btn px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                state.dailyGoal === g ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }">${g} XP</button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>

      <!-- Backup & Reset -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div>
          <h2 class="text-base font-extrabold text-slate-900">Backup local (JSON)</h2>
          <p class="text-xs text-slate-500 mt-0.5">Seu progresso é salvo automaticamente no navegador.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5">
          <button type="button" id="btn-export-json" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition">
            ${icon('download', 'ms-sm')}
            <span>Exportar backup JSON</span>
          </button>
          <button type="button" id="btn-import-json" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 transition">
            ${icon('upload', 'ms-sm')}
            <span>Importar JSON</span>
          </button>
          <button type="button" id="btn-reset-progress" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition">
            ${icon('delete_forever', 'ms-sm')}
            <span>Resetar progresso</span>
          </button>
        </div>
      </div>
    </div>
  `;
}
