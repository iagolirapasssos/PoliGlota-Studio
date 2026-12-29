import { getState, LANG_META } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb, shuffle } from '../ui.js';

let quickQuiz = {
  key: '',
  idx: 0,
  answered: false,
  selectedId: null,
  score: 0,
  questions: []
};

export function resetUnitQuickQuiz() {
  quickQuiz = { key: '', idx: 0, answered: false, selectedId: null, score: 0, questions: [] };
}

export function getUnitQuickQuizState() {
  return quickQuiz;
}

function ensureQuickQuiz(langId, unit) {
  const key = `${langId}-u${unit.num}`;
  if (quickQuiz.key === key && quickQuiz.questions.length > 0) return;
  const items = unit.items;
  const questions = shuffle(items).slice(0, Math.min(5, items.length)).map(item => {
    const distractors = shuffle(items.filter(x => x.id !== item.id)).slice(0, 3);
    return {
      item,
      options: shuffle([item, ...distractors])
    };
  });
  quickQuiz = { key, idx: 0, answered: false, selectedId: null, score: 0, questions };
}

export function renderUnit(langId, data, unitNum, tab = 'lesson', activeLineIdx = -1) {
  const state = getState();
  const meta = LANG_META[langId];
  const units = data.units || [];
  const unit = units.find(u => u.num === unitNum) || units[0];
  if (!unit) return `<div class="p-8 bg-white rounded-2xl border border-slate-200 text-center">Módulo não encontrado.</div>`;

  const doneCount = unit.items.filter(it => state.mastered[it.id]).length;
  const pct = unit.items.length ? Math.round((doneCount / unit.items.length) * 100) : 0;

  const subTabs = [
    { id: 'lesson', label: 'Lição', ic: 'menu_book' },
    { id: 'dialogue', label: 'Diálogo', ic: 'forum' },
    { id: 'grammar', label: 'Gramática & Cultura', ic: 'lightbulb' },
    { id: 'practice', label: 'Prática rápida', ic: 'quiz' }
  ];

  const prevUnit = units.find(u => u.num === unit.num - 1);
  const nextUnit = units.find(u => u.num === unit.num + 1);

  let bodyHtml = '';

  if (tab === 'lesson') {
    bodyHtml = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${unit.items
          .map(item => {
            const isMastered = !!state.mastered[item.id];
            const isFav = !!state.favorites[item.id];
            return `
              <div class="bg-white rounded-2xl border ${isMastered ? 'border-emerald-300' : 'border-slate-200'} p-5 shadow-xs flex flex-col justify-between gap-3 transition">
                <div>
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0 flex-1">
                      <div class="font-native word-display font-extrabold text-slate-900 break-words">${escapeHtml(item.native)}</div>
                      <div class="word-roman font-semibold ${meta.textAccent} mt-1">${escapeHtml(item.roman)}</div>
                    </div>
                    <div class="flex flex-wrap items-center justify-end gap-1 shrink-0">
                      <button type="button" data-mag-native="${escapeHtml(item.native)}" data-mag-roman="${escapeHtml(item.roman)}" data-mag-pt="${escapeHtml(item.pt)}" title="Ampliar na Lupa"
                        class="mag-btn p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition">
                        ${icon('zoom_in', 'ms-sm')}
                      </button>
                      <button type="button" data-slow="${escapeHtml(item.native)}" title="Ler devagar"
                        class="slow-btn p-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:opacity-85 transition">
                        ${icon('slow_motion_video', 'ms-sm')}
                      </button>
                      <button type="button" data-speak="${escapeHtml(item.native)}" title="Ouvir pronúncia"
                        class="speak-btn p-2 rounded-xl ${meta.softBg} ${meta.textAccent} hover:opacity-85 transition">
                        ${icon('volume_up', 'ms-sm')}
                      </button>
                      <button type="button" data-fav="${item.id}" title="Salvar nos favoritos"
                        class="fav-btn p-2 rounded-xl ${isFav ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400 hover:text-amber-500'} transition">
                        ${icon('star', `ms-sm ${isFav ? 'ms-filled' : ''}`)}
                      </button>
                    </div>
                  </div>
                  <p class="text-base font-bold text-slate-800 mt-3">${escapeHtml(item.pt)}</p>
                  <p class="text-xs text-slate-600 mt-1.5 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                    <span class="font-bold text-slate-700">Dica:</span> ${escapeHtml(item.tip)}
                  </p>
                  <div class="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div class="text-xs">
                      <div class="font-native font-semibold text-slate-800 text-sm">${escapeHtml(item.example)}</div>
                      <div class="text-slate-500 mt-0.5">${escapeHtml(item.examplePt)}</div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      <button type="button" data-slow="${escapeHtml(item.example)}" title="Ouvir exemplo devagar"
                        class="slow-btn p-1.5 rounded-lg bg-amber-50 text-amber-800 hover:opacity-85 transition">
                        ${icon('slow_motion_video', 'ms-sm')}
                      </button>
                      <button type="button" data-speak="${escapeHtml(item.example)}" title="Ouvir exemplo"
                        class="speak-btn p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition">
                        ${icon('play_arrow', 'ms-sm')}
                      </button>
                    </div>
                  </div>
                </div>
                <div class="pt-2 flex items-center justify-between gap-2">
                  <button type="button" data-dict-jump="${escapeHtml(item.native)}"
                    class="dict-jump-btn inline-flex items-center gap-1 text-[11px] font-bold ${meta.textAccent} hover:underline">
                    ${icon('search', 'ms-sm')}
                    <span>Ver no dicionário</span>
                  </button>
                  <button type="button" data-master="${item.id}"
                    class="master-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      isMastered ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-900 text-white hover:bg-slate-800'
                    }">
                    ${icon(isMastered ? 'check_circle' : 'task_alt', 'ms-sm')}
                    <span>${isMastered ? 'Dominado' : 'Dominar (+15 XP)'}</span>
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  } else if (tab === 'dialogue') {
    bodyHtml = `
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 class="text-lg font-extrabold text-slate-900">Conversa completa do módulo</h2>
            <p class="text-xs text-slate-500 mt-0.5">Ouça cada fala em velocidade normal ou lenta, ou reproduza o diálogo inteiro.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="btn-play-unit-dialogue-slow" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:opacity-90 transition">
              ${icon('slow_motion_video', 'ms-sm')}
              <span>Ouvir devagar</span>
            </button>
            <button type="button" id="btn-play-unit-dialogue" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.btnBg} transition">
              ${icon('headphones', 'ms-sm')}
              <span>Ouvir conversa</span>
            </button>
            <button type="button" id="btn-stop-speech" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition">
              ${icon('stop', 'ms-sm')}
              <span>Parar</span>
            </button>
          </div>
        </div>
        <div class="space-y-3">
          ${(unit.dialogue || [])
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
                      <button type="button" data-slow="${escapeHtml(line.native)}" class="slow-btn p-1 rounded-md hover:bg-white/70 text-amber-700 transition" title="Ouvir devagar">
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
    `;
  } else if (tab === 'grammar') {
    const g = unit.grammar || { title: 'Nota de Gramática', points: [], culture: '' };
    bodyHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <div class="flex items-center gap-2 mb-3">
            <div class="w-9 h-9 rounded-xl ${meta.softBg} ${meta.textAccent} flex items-center justify-center">${icon('school', 'ms-md')}</div>
            <h2 class="text-lg font-extrabold text-slate-900">${escapeHtml(g.title)}</h2>
          </div>
          <ul class="space-y-3 mt-4">
            ${(g.points || [])
              .map(
                pt => `
                <li class="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-700">
                  ${icon('check_circle', `ms-sm mt-0.5 ${meta.textAccent}`)}
                  <span>${escapeHtml(pt)}</span>
                </li>
              `
              )
              .join('')}
          </ul>
        </div>
        <div class="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <div class="flex items-center gap-2 mb-3">
            <div class="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">${icon('public', 'ms-md')}</div>
            <h2 class="text-lg font-extrabold text-slate-900">Nota Cultural</h2>
          </div>
          <p class="text-sm text-slate-600 leading-relaxed mt-3">${escapeHtml(g.culture)}</p>
        </div>
      </div>
    `;
  } else if (tab === 'practice') {
    ensureQuickQuiz(langId, unit);
    if (quickQuiz.idx >= quickQuiz.questions.length) {
      bodyHtml = `
        <div class="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-xs">
          <div class="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
            ${icon('workspace_premium', 'ms-xl ms-filled')}
          </div>
          <h2 class="text-xl font-extrabold text-slate-900">Prática rápida concluída</h2>
          <p class="text-sm text-slate-500 mt-1">Você acertou ${quickQuiz.score} de ${quickQuiz.questions.length} questões deste módulo.</p>
          <div class="mt-5 flex items-center justify-center gap-2">
            <button type="button" id="btn-unit-quiz-restart" class="px-4 py-2 rounded-xl text-sm font-bold text-white ${meta.btnBg} transition">Refazer prática</button>
            <a href="#/${langId}/m/${unit.num}/lesson" class="px-4 py-2 rounded-xl text-sm font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 transition">Voltar à lição</a>
          </div>
        </div>
      `;
    } else {
      const q = quickQuiz.questions[quickQuiz.idx];
      bodyHtml = `
        <div class="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <div class="flex items-center justify-between text-xs font-bold text-slate-500 mb-4">
            <span>Prática do Módulo ${unit.num}</span>
            <span>Questão ${quickQuiz.idx + 1} de ${quickQuiz.questions.length}</span>
          </div>
          <div class="text-center my-4">
            <div class="font-native word-display-lg font-extrabold text-slate-900">${escapeHtml(q.item.native)}</div>
            <div class="word-roman font-semibold ${meta.textAccent} mt-1">${escapeHtml(q.item.roman)}</div>
            <div class="mt-3 flex items-center justify-center gap-2">
              <button type="button" data-slow="${escapeHtml(q.item.native)}" class="slow-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:opacity-90 transition">
                ${icon('slow_motion_video', 'ms-sm')}
                <span>Lento</span>
              </button>
              <button type="button" data-speak="${escapeHtml(q.item.native)}" class="speak-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition">
                ${icon('volume_up', 'ms-sm')}
                <span>Ouvir</span>
              </button>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
            ${q.options
              .map(opt => {
                let cls = 'bg-white border-slate-200 hover:border-slate-400 text-slate-800';
                if (quickQuiz.answered) {
                  if (opt.id === q.item.id) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                  else if (opt.id === quickQuiz.selectedId) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                  else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                }
                return `
                  <button type="button" data-uq-opt="${opt.id}" ${quickQuiz.answered ? 'disabled' : ''}
                    class="uq-opt-btn text-left p-4 rounded-2xl border-2 font-bold text-sm transition ${cls}">
                    ${escapeHtml(opt.pt)}
                  </button>
                `;
              })
              .join('')}
          </div>
          ${
            quickQuiz.answered
              ? `
                <div class="mt-5 flex justify-end">
                  <button type="button" id="btn-uq-next" class="px-5 py-2 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 transition">
                    Próxima
                  </button>
                </div>
              `
              : ''
          }
        </div>
      `;
    }
  }

  return `
    <div class="space-y-5 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: meta.name, href: `#/${langId}` },
        { label: `Módulo ${unit.num}` }
      ])}

      <div class="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${meta.softBg} ${meta.textAccent}">${escapeHtml(unit.level)}</span>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">Módulo ${unit.num}: ${escapeHtml(unit.title)}</h1>
            <p class="text-sm text-slate-500 mt-1">${escapeHtml(unit.desc)}</p>
          </div>
          <div class="shrink-0 min-w-[180px]">
            <div class="flex justify-between text-xs font-bold text-slate-600 mb-1">
              <span>Progresso</span>
              <span class="${meta.textAccent}">${pct}%</span>
            </div>
            <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full ${pct === 100 ? 'bg-emerald-500' : meta.badgeBg} rounded-full transition-all" style="width:${pct}%"></div>
            </div>
            <div class="text-[11px] text-slate-500 mt-1">${doneCount} de ${unit.items.length} expressões</div>
          </div>
        </div>

        <div class="mt-5 pt-4 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${subTabs
            .map(st => {
              const active = st.id === tab;
              return `
                <a href="#/${langId}/m/${unit.num}/${st.id}"
                  class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                    active ? `${meta.badgeBg} text-white shadow-xs` : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }">
                  ${icon(st.ic, 'ms-sm')}
                  <span>${st.label}</span>
                </a>
              `;
            })
            .join('')}
        </div>
      </div>

      ${bodyHtml}

      <div class="flex items-center justify-between pt-3">
        ${
          prevUnit
            ? `<a href="#/${langId}/m/${prevUnit.num}/lesson" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition">
                ${icon('arrow_back', 'ms-sm')}
                <span>Módulo ${prevUnit.num}</span>
              </a>`
            : `<span></span>`
        }
        ${
          nextUnit
            ? `<a href="#/${langId}/m/${nextUnit.num}/lesson" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition">
                <span>Módulo ${nextUnit.num}</span>
                ${icon('arrow_forward', 'ms-sm')}
              </a>`
            : `<span></span>`
        }
      </div>
    </div>
  `;
}
