import { LANG_META } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

const convCache = {};

export const convState = {
  lang: null,
  scenarioId: null,
  convIdx: 0,
  stepIdx: 0,
  messages: [],
  isListening: false,
  lastError: '',
  completed: false,
  loading: false
};

export async function loadConversationBank(langId) {
  if (convCache[langId]) return convCache[langId];
  const res = await fetch(`js/data/conv_${langId}.json`);
  if (!res.ok) throw new Error(`Falha ao carregar conversas de ${langId}`);
  const data = await res.json();
  convCache[langId] = data;
  return data;
}

export function getConversationBank(langId) {
  return convCache[langId] || [];
}

export function initConversationScenario(langId, scenarioId = null, convIdx = 0) {
  const list = getConversationBank(langId);
  if (!list.length) return null;
  const chosen = list.find(s => s.id === scenarioId) || list[0];
  const total = chosen.conversations.length;
  const safeIdx = ((convIdx % total) + total) % total;
  const activeConv = chosen.conversations[safeIdx];

  convState.lang = langId;
  convState.scenarioId = chosen.id;
  convState.convIdx = safeIdx;
  convState.stepIdx = 0;
  convState.completed = false;
  convState.isListening = false;
  convState.lastError = '';
  const first = activeConv.steps[0];
  convState.messages = [
    { role: 'bot', text: first.bot, roman: first.roman || '', pt: first.pt }
  ];
  return chosen;
}

export function getActiveScenario(langId) {
  const list = getConversationBank(langId);
  if (!list.length) return null;
  if (convState.lang !== langId || !convState.scenarioId || !list.some(s => s.id === convState.scenarioId)) {
    return initConversationScenario(langId, null, 0);
  }
  return list.find(s => s.id === convState.scenarioId);
}

export function getActiveConversation(langId) {
  const scenario = getActiveScenario(langId);
  if (!scenario) return null;
  return scenario.conversations[convState.convIdx] || scenario.conversations[0];
}

function normalizeForScore(str, langId) {
  const lower = String(str || '').toLowerCase();
  if (langId === 'zh' || langId === 'ko') {
    return lower.replace(/[\s.,!?。，！？'"’~:;()\-]/g, '');
  }
  return lower
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function scoreReply(spoken, target, langId) {
  const sNorm = normalizeForScore(spoken, langId);
  const tNorm = normalizeForScore(target, langId);
  if (!sNorm) return 0;
  if (!tNorm) return 100;
  if (langId === 'zh' || langId === 'ko') {
    const tChars = new Set(tNorm.split(''));
    let hits = 0;
    for (const ch of tChars) {
      if (sNorm.includes(ch)) hits++;
    }
    return Math.min(100, Math.round((hits / Math.max(1, tChars.size)) * 100));
  }
  const sWords = new Set(sNorm.split(' ').filter(Boolean));
  const tWords = tNorm.split(' ').filter(Boolean);
  let hits = 0;
  for (const w of tWords) {
    if (sWords.has(w)) hits++;
  }
  return Math.min(100, Math.round((hits / Math.max(1, tWords.length)) * 100));
}

export function renderConversation(langId) {
  const meta = LANG_META[langId];
  const scenarios = getConversationBank(langId);
  const hasSpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  if (!scenarios.length) {
    return `
      <div class="p-10 text-center space-y-2">
        <div class="text-slate-400 flex justify-center">${icon('hourglass_top', 'ms-xl')}</div>
        <div class="text-sm font-semibold text-slate-500">Carregando banco de 1.200 conversações de ${meta.name}...</div>
      </div>
    `;
  }

  const active = getActiveScenario(langId);
  const activeConv = getActiveConversation(langId);
  const totalInScenario = active.conversations.length;
  const totalLangConvs = scenarios.reduce((acc, s) => acc + s.conversations.length, 0);
  const currentStep = activeConv ? activeConv.steps[convState.stepIdx] : null;

  return `
    <div class="space-y-6 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: meta.name, href: `#/${langId}` },
        { label: 'Conversação Gratuita' }
      ])}

      <!-- Header -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="max-w-2xl">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${meta.softBg} ${meta.textAccent} text-xs font-bold mb-2">
            ${icon('mic', 'ms-sm')}
            <span>100% Gratuito · ${totalLangConvs} conversações em ${scenarios.length} cenários</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Simulador de Conversação por Voz (${meta.name})
          </h1>
          <p class="text-sm text-slate-500 mt-1">
            Ouça seu parceiro (normal ou devagar), responda no microfone ou digitando e navegue por centenas de variações em cada cenário.
          </p>
        </div>

        <a href="#/${langId}/roadmap" class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition shrink-0">
          ${icon('route', 'ms-sm')}
          <span>Ver Trilha</span>
        </a>
      </div>

      ${
        !hasSpeechRec
          ? `
            <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
              ${icon('info', 'ms-md shrink-0')}
              <span>Seu navegador não oferece reconhecimento de voz nativo (Web Speech API). Use Google Chrome ou Edge para o microfone, ou digite sua resposta normalmente.</span>
            </div>
          `
          : ''
      }

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- Scenarios sidebar -->
        <aside class="lg:col-span-4 space-y-2 max-h-[680px] overflow-y-auto pr-1">
          <h2 class="text-xs font-extrabold text-slate-500 uppercase tracking-wider px-1 pb-1">
            ${scenarios.length} Cenários (${totalLangConvs} práticas)
          </h2>
          ${scenarios.map(s => {
            const isSel = active && s.id === active.id;
            return `
              <button type="button" data-conv-scenario="${s.id}"
                class="w-full text-left p-3.5 rounded-2xl border transition flex items-center gap-3 ${
                  isSel
                    ? `${meta.softBg} ${meta.softBorder} ring-2 ${meta.ring}`
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }">
                <div class="w-9 h-9 rounded-xl ${isSel ? `${meta.badgeBg} text-white` : 'bg-slate-100 text-slate-600'} flex items-center justify-center shrink-0">
                  ${icon(s.icon, 'ms-md')}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs sm:text-sm font-extrabold text-slate-900 truncate">${escapeHtml(s.title)}</span>
                    <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200 shrink-0">${s.level}</span>
                  </div>
                  <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(s.partner)} · ${s.conversations.length} conversas</div>
                </div>
              </button>
            `;
          }).join('')}
        </aside>

        <!-- Chat & voice area -->
        <section class="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <!-- Top bar with scenario + conversation switcher -->
          <div class="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl ${meta.badgeBg} text-white flex items-center justify-center shrink-0">
                ${icon(active.icon, 'ms-sm')}
              </div>
              <div class="min-w-0">
                <div class="text-sm font-extrabold text-slate-900 truncate">
                  ${escapeHtml(active.title)} — <span class="${meta.textAccent}">#${convState.convIdx + 1}/${totalInScenario}</span>
                </div>
                <div class="text-[11px] text-slate-500">Parceiro: ${escapeHtml(active.partner)}</div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" id="btn-conv-prev" title="Conversa anterior"
                class="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition">
                ${icon('chevron_left', 'ms-sm')}
              </button>
              <button type="button" id="btn-conv-next" title="Próxima conversa"
                class="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition">
                ${icon('chevron_right', 'ms-sm')}
              </button>
              <button type="button" id="btn-conv-random"
                class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition">
                ${icon('shuffle', 'ms-sm')}
                <span class="hidden sm:inline">Aleatória</span>
              </button>
              <button type="button" id="btn-conv-restart"
                class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition">
                ${icon('refresh', 'ms-sm')}
                <span class="hidden sm:inline">Reiniciar</span>
              </button>
            </div>
          </div>

          <!-- Messages -->
          <div id="conv-messages" class="p-5 space-y-4 max-h-[420px] overflow-y-auto">
            ${convState.messages.map(m => {
              if (m.role === 'bot') {
                return `
                  <div class="flex items-start gap-3">
                    <div class="w-8 h-8 rounded-lg ${meta.softBg} ${meta.textAccent} flex items-center justify-center shrink-0">
                      ${icon('support_agent', 'ms-sm')}
                    </div>
                    <div class="bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-sm p-3.5 max-w-[88%]">
                      <div class="dialogue-display font-bold text-slate-900 font-native">${escapeHtml(m.text)}</div>
                      ${m.roman ? `<div class="text-xs font-semibold ${meta.textAccent} mt-1">${escapeHtml(m.roman)}</div>` : ''}
                      <div class="text-xs text-slate-500 mt-1">${escapeHtml(m.pt)}</div>
                      <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <button type="button" data-speak="${escapeHtml(m.text)}"
                          class="speak-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition">
                          ${icon('volume_up', 'ms-sm')} Ouvir
                        </button>
                        <button type="button" data-slow="${escapeHtml(m.text)}"
                          class="slow-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800 hover:opacity-90 transition">
                          ${icon('slow_motion_video', 'ms-sm')} Ler devagar
                        </button>
                        <button type="button" data-mag-native="${escapeHtml(m.text)}" data-mag-roman="${escapeHtml(m.roman || '')}" data-mag-pt="${escapeHtml(m.pt || '')}"
                          class="mag-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition">
                          ${icon('zoom_in', 'ms-sm')} Lupa
                        </button>
                      </div>
                    </div>
                  </div>
                `;
              }
              const badgeCls = m.score >= 70 ? 'bg-emerald-100 text-emerald-800' : m.score >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800';
              return `
                <div class="flex justify-end">
                  <div class="${meta.badgeBg} text-white rounded-2xl rounded-tr-sm p-3.5 max-w-[85%]">
                    <div class="text-sm font-semibold font-native">${escapeHtml(m.text)}</div>
                    ${
                      typeof m.score === 'number'
                        ? `<div class="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeCls}">
                             ${icon(m.score >= 70 ? 'check_circle' : 'info', 'ms-sm')}
                             Semelhança com a dica: ${m.score}%
                           </div>`
                        : ''
                    }
                  </div>
                </div>
              `;
            }).join('')}

            ${
              convState.completed
                ? `
                  <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                    <div class="text-emerald-700 flex justify-center">${icon('emoji_events', 'ms-xl ms-filled')}</div>
                    <div class="text-sm font-extrabold text-emerald-900">Conversa #${convState.convIdx + 1} concluída! +20 XP</div>
                    <div class="flex flex-wrap items-center justify-center gap-2">
                      <button type="button" id="btn-conv-next-complete"
                        class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition">
                        <span>Próxima conversa</span>
                        ${icon('arrow_forward', 'ms-sm')}
                      </button>
                      <button type="button" id="btn-conv-random-complete"
                        class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-50 transition">
                        ${icon('shuffle', 'ms-sm')}
                        <span>Sortear outra</span>
                      </button>
                    </div>
                  </div>
                `
                : ''
            }
          </div>

          <!-- Active Hint & Controls -->
          ${
            !convState.completed && currentStep
              ? `
                <div class="p-5 border-t border-slate-100 bg-slate-50/70 space-y-3">
                  <div class="p-3.5 rounded-2xl bg-white border border-slate-200">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Dica de resposta sugerida</span>
                      <div class="flex items-center gap-1.5">
                        <button type="button" data-speak="${escapeHtml(currentStep.hint)}"
                          class="speak-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-[11px] font-bold text-slate-700 hover:bg-slate-200 transition">
                          ${icon('volume_up', 'ms-sm')} Ouvir dica
                        </button>
                        <button type="button" data-slow="${escapeHtml(currentStep.hint)}"
                          class="slow-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800 hover:opacity-90 transition">
                          ${icon('slow_motion_video', 'ms-sm')} Devagar
                        </button>
                        <button type="button" data-mag-native="${escapeHtml(currentStep.hint)}" data-mag-roman="${escapeHtml(currentStep.hintRoman || '')}" data-mag-pt="${escapeHtml(currentStep.hintPt || '')}"
                          class="mag-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-[11px] font-bold text-slate-700 hover:bg-slate-200 transition">
                          ${icon('zoom_in', 'ms-sm')} Lupa
                        </button>
                      </div>
                    </div>
                    <div class="word-display font-bold text-slate-900 font-native mt-1.5">${escapeHtml(currentStep.hint)}</div>
                    ${currentStep.hintRoman ? `<div class="text-xs font-semibold ${meta.textAccent} mt-0.5">${escapeHtml(currentStep.hintRoman)}</div>` : ''}
                    <div class="text-xs text-slate-500 mt-0.5">${escapeHtml(currentStep.hintPt)}</div>
                  </div>

                  ${
                    convState.lastError
                      ? `<div class="text-xs text-rose-500 font-semibold">${escapeHtml(convState.lastError)}</div>`
                      : ''
                  }

                  <form id="conv-reply-form" class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <button type="button" id="btn-conv-mic"
                      class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition shrink-0 ${
                        convState.isListening
                          ? 'bg-rose-600 text-white animate-pulse'
                          : `${meta.btnBg} text-white`
                      }">
                      ${icon(convState.isListening ? 'mic_off' : 'mic', 'ms-md')}
                      <span>${convState.isListening ? 'Ouvindo...' : 'Falar'}</span>
                    </button>

                    <input id="conv-text-input" type="text"
                      placeholder="Ou digite sua resposta em ${meta.name}..."
                      class="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />

                    <button type="submit"
                      class="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition shrink-0">
                      ${icon('send', 'ms-sm')}
                      <span>Enviar</span>
                    </button>
                  </form>
                </div>
              `
              : ''
          }
        </section>
      </div>
    </div>
  `;
}
