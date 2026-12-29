import { LANG_META, getAllItems } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb, shuffle } from '../ui.js';

export let quizState = {
  mode: 'choice',
  active: false,
  questions: [],
  current: 0,
  score: 0,
  answered: false,
  lastCorrect: false,
  selectedOptionId: null,
  builtTokens: [],
  poolTokens: []
};

export function createQuizSession(data, mode) {
  const allItems = getAllItems(data);
  let questions = [];

  if (mode === 'sentence') {
    questions = shuffle(data.sentences || []).slice(0, 6).map(s => ({
      type: 'sentence',
      pt: s.pt,
      tokens: s.tokens,
      answer: s.answer
    }));
  } else {
    const picked = shuffle(allItems).slice(0, 8);
    questions = picked.map(item => {
      const distractors = shuffle(allItems.filter(x => x.id !== item.id)).slice(0, 3);
      return {
        type: mode,
        item,
        options: shuffle([item, ...distractors])
      };
    });
  }

  quizState = {
    mode,
    active: true,
    questions,
    current: 0,
    score: 0,
    answered: false,
    lastCorrect: false,
    selectedOptionId: null,
    builtTokens: [],
    poolTokens:
      questions[0] && questions[0].type === 'sentence'
        ? shuffle(questions[0].tokens.map((t, idx) => ({ id: idx, text: t })))
        : []
  };
  return quizState;
}

export function renderQuiz(langId) {
  const meta = LANG_META[langId];
  const header = renderBreadcrumb([
    { label: 'Dashboard', href: '#/' },
    { label: meta.name, href: `#/${langId}` },
    { label: 'Quiz Arena' }
  ]);

  if (!quizState.active) {
    return `
      <div class="max-w-3xl mx-auto space-y-6 animate-pop">
        ${header}
        <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs text-center">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${meta.softBg} ${meta.textAccent} mb-3">
            ${icon('emoji_events', 'ms-sm')}
            <span>Quiz Arena · ${meta.name}</span>
          </span>
          <h1 class="text-2xl font-extrabold text-slate-900">Escolha seu modo de desafio</h1>
          <p class="text-sm text-slate-500 mt-1">Treine leitura, compreensão auditiva e construção gramatical de frases.</p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button type="button" data-start-quiz="choice" class="start-quiz-btn text-left bg-white rounded-2xl border border-slate-200 hover:border-slate-400 p-5 shadow-xs transition flex flex-col justify-between gap-4">
            <div>
              <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center mb-3">${icon('check_box', 'ms-md')}</div>
              <h2 class="font-extrabold text-slate-900">Múltipla escolha</h2>
              <p class="text-xs text-slate-500 mt-1">Associe a escrita nativa ao significado correto em português.</p>
            </div>
            <span class="text-xs font-bold ${meta.textAccent}">Iniciar 8 perguntas</span>
          </button>

          <button type="button" data-start-quiz="listening" class="start-quiz-btn text-left bg-white rounded-2xl border border-slate-200 hover:border-slate-400 p-5 shadow-xs transition flex flex-col justify-between gap-4">
            <div>
              <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center mb-3">${icon('headphones', 'ms-md')}</div>
              <h2 class="font-extrabold text-slate-900">Desafio de escuta</h2>
              <p class="text-xs text-slate-500 mt-1">Ouça o áudio sem ver o texto e identifique a tradução correta.</p>
            </div>
            <span class="text-xs font-bold ${meta.textAccent}">Treinar ouvido</span>
          </button>

          <button type="button" data-start-quiz="sentence" class="start-quiz-btn text-left bg-white rounded-2xl border border-slate-200 hover:border-slate-400 p-5 shadow-xs transition flex flex-col justify-between gap-4">
            <div>
              <div class="w-10 h-10 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center mb-3">${icon('view_module', 'ms-md')}</div>
              <h2 class="font-extrabold text-slate-900">Montar frases</h2>
              <p class="text-xs text-slate-500 mt-1">Organize os blocos na ordem correta da gramática de ${meta.name}.</p>
            </div>
            <span class="text-xs font-bold ${meta.textAccent}">Construir frases</span>
          </button>
        </div>
      </div>
    `;
  }

  if (quizState.current >= quizState.questions.length) {
    const total = quizState.questions.length;
    const acc = total ? Math.round((quizState.score / total) * 100) : 0;
    return `
      <div class="max-w-lg mx-auto space-y-4 animate-pop">
        ${header}
        <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
          <div class="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4">
            ${icon('workspace_premium', 'ms-xl ms-filled')}
          </div>
          <h2 class="text-2xl font-extrabold text-slate-900">Desafio concluído</h2>
          <p class="text-sm text-slate-500 mt-1">Sessão finalizada em ${meta.name}.</p>
          <div class="grid grid-cols-2 gap-3 my-6">
            <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div class="text-2xl font-extrabold text-slate-900">${quizState.score}/${total}</div>
              <div class="text-xs text-slate-500 font-semibold">Acertos</div>
            </div>
            <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div class="text-2xl font-extrabold text-emerald-700">${acc}%</div>
              <div class="text-xs text-emerald-700 font-semibold">Precisão</div>
            </div>
          </div>
          <div class="flex items-center justify-center gap-3">
            <button type="button" id="btn-quiz-menu" class="px-4 py-2.5 rounded-xl text-sm font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 transition">Outros modos</button>
            <button type="button" data-start-quiz="${quizState.mode}" class="start-quiz-btn px-5 py-2.5 rounded-xl text-sm font-bold text-white ${meta.btnBg} transition">Jogar novamente</button>
          </div>
        </div>
      </div>
    `;
  }

  const q = quizState.questions[quizState.current];
  const progressPct = Math.round((quizState.current / quizState.questions.length) * 100);

  return `
    <div class="max-w-2xl mx-auto space-y-5 animate-pop">
      ${header}
      <div class="flex items-center gap-3">
        <button type="button" id="btn-quiz-menu" class="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 transition" title="Voltar ao menu">
          ${icon('close', 'ms-sm')}
        </button>
        <div class="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
          <div class="h-full ${meta.badgeBg} transition-all duration-300" style="width:${progressPct}%"></div>
        </div>
        <span class="text-xs font-bold text-slate-600">${quizState.current + 1}/${quizState.questions.length}</span>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        ${
          q.type === 'sentence'
            ? `
              <span class="text-xs font-bold uppercase tracking-wider ${meta.textAccent}">Monte a frase em ${meta.name}</span>
              <h3 class="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">${escapeHtml(q.pt)}</h3>
              <div class="min-h-[68px] mt-5 p-3 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-wrap gap-2 items-center">
                ${
                  quizState.builtTokens.length === 0
                    ? `<span class="text-xs text-slate-400 px-2">Selecione os blocos abaixo na ordem correta...</span>`
                    : quizState.builtTokens
                        .map(
                          (t, i) => `
                  <button type="button" data-remove-token="${i}" ${quizState.answered ? 'disabled' : ''} class="token-remove font-native px-3.5 py-2 rounded-xl bg-white border border-slate-300 font-bold text-slate-900 shadow-2xs hover:bg-rose-50 transition">
                    ${escapeHtml(t.text)}
                  </button>
                `
                        )
                        .join('')
                }
              </div>
              <div class="mt-4 flex flex-wrap gap-2">
                ${quizState.poolTokens
                  .map(
                    (t, i) => `
                  <button type="button" data-add-token="${i}" ${quizState.answered ? 'disabled' : ''} class="token-add font-native px-3.5 py-2 rounded-xl ${meta.softBg} border ${meta.softBorder} font-bold ${meta.textAccent} hover:opacity-85 transition">
                    ${escapeHtml(t.text)}
                  </button>
                `
                  )
                  .join('')}
              </div>
              ${
                !quizState.answered
                  ? `
                <div class="mt-6 flex justify-end">
                  <button type="button" id="btn-check-sentence" ${quizState.builtTokens.length === 0 ? 'disabled' : ''} class="px-5 py-2.5 rounded-xl text-sm font-bold text-white ${meta.btnBg} disabled:opacity-40 transition">
                    Verificar frase
                  </button>
                </div>
              `
                  : ''
              }
            `
            : `
              <div class="text-center">
                <span class="text-xs font-bold uppercase tracking-wider ${meta.textAccent}">
                  ${q.type === 'listening' ? 'Ouça e escolha o significado' : 'Qual é a tradução correta?'}
                </span>
                ${
                  q.type === 'listening'
                    ? `
                      <div class="my-6 flex flex-col items-center">
                        <button type="button" data-speak="${escapeHtml(q.item.native)}" class="speak-btn w-20 h-20 rounded-full ${meta.badgeBg} text-white flex items-center justify-center shadow-md hover:scale-105 transition">
                          ${icon('volume_up', 'ms-xl')}
                        </button>
                        <span class="text-xs text-slate-400 mt-3">Clique para ouvir novamente</span>
                      </div>
                    `
                    : `
                      <div class="my-5">
                        <div class="font-native text-3xl sm:text-4xl font-extrabold text-slate-900">${escapeHtml(q.item.native)}</div>
                        <div class="text-sm font-semibold ${meta.textAccent} mt-1">${escapeHtml(q.item.roman)}</div>
                        <button type="button" data-speak="${escapeHtml(q.item.native)}" class="speak-btn mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition">
                          ${icon('volume_up', 'ms-sm')}
                          <span>Ouvir</span>
                        </button>
                      </div>
                    `
                }
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                ${q.options
                  .map(opt => {
                    let cls = 'bg-white border-slate-200 hover:border-slate-400 text-slate-800';
                    if (quizState.answered) {
                      if (opt.id === q.item.id) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                      else if (opt.id === quizState.selectedOptionId) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                      else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                    }
                    return `
                      <button type="button" data-opt="${opt.id}" ${quizState.answered ? 'disabled' : ''} class="quiz-opt-btn text-left p-4 rounded-2xl border-2 font-bold text-sm transition ${cls}">
                        ${escapeHtml(opt.pt)}
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            `
        }

        ${
          quizState.answered
            ? `
              <div class="mt-6 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${quizState.lastCorrect ? 'bg-emerald-50 border border-emerald-200' : 'bg-rose-50 border border-rose-200'}">
                <div>
                  <div class="font-extrabold text-sm ${quizState.lastCorrect ? 'text-emerald-800' : 'text-rose-800'}">
                    ${quizState.lastCorrect ? 'Correto! +20 XP' : 'Resposta correta:'}
                  </div>
                  <div class="font-native text-xs font-semibold text-slate-700 mt-0.5">
                    ${q.type === 'sentence' ? escapeHtml(q.answer) : `${escapeHtml(q.item.native)} (${escapeHtml(q.item.roman)}) — ${escapeHtml(q.item.pt)}`}
                  </div>
                </div>
                <button type="button" id="btn-next-q" class="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 transition">
                  Próxima
                </button>
              </div>
            `
            : ''
        }
      </div>
    </div>
  `;
}
