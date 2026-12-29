import { getState, LANG_META, getAllItems } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export const flashcardState = {
  filter: 'all',
  index: 0,
  flipped: false,
  showRoman: true
};

export function getFilteredFlashcards(data) {
  const state = getState();
  const all = getAllItems(data);
  if (flashcardState.filter === 'favorites') {
    return all.filter(it => state.favorites[it.id]);
  }
  if (flashcardState.filter === 'review') {
    return all.filter(it => (state.srsLevel[it.id] || 0) < 3);
  }
  return all;
}

export function renderFlashcards(langId, data) {
  const state = getState();
  const meta = LANG_META[langId];
  const deck = getFilteredFlashcards(data);
  if (flashcardState.index >= deck.length) flashcardState.index = 0;
  const card = deck[flashcardState.index];

  return `
    <div class="max-w-2xl mx-auto space-y-5 animate-pop">
      ${renderBreadcrumb([
        { label: 'Dashboard', href: '#/' },
        { label: meta.name, href: `#/${langId}` },
        { label: 'Flashcards SRS' }
      ])}

      <div class="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div class="flex items-center gap-1.5">
          ${[
            { id: 'all', label: 'Todos' },
            { id: 'review', label: 'Para revisar' },
            { id: 'favorites', label: 'Favoritos' }
          ]
            .map(
              f => `
            <button type="button" data-fc-filter="${f.id}" class="fc-filter-btn px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              flashcardState.filter === f.id
                ? `${meta.badgeBg} text-white`
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }">${f.label}</button>
          `
            )
            .join('')}
        </div>
        <button type="button" id="btn-toggle-roman" class="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 transition">
          ${flashcardState.showRoman ? 'Ocultar fonética' : 'Mostrar fonética'}
        </button>
      </div>

      ${
        !card
          ? `
            <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <p class="text-slate-600 font-semibold">Nenhum cartão encontrado neste filtro.</p>
              <button type="button" data-fc-filter="all" class="fc-filter-btn mt-3 px-4 py-2 rounded-xl text-xs font-bold text-white ${meta.btnBg}">
                Ver todos os cartões
              </button>
            </div>
          `
          : `
            <div class="flex items-center justify-between text-xs font-bold text-slate-500 px-1">
              <span>Cartão ${flashcardState.index + 1} de ${deck.length}</span>
              <span>Nível SRS: ${state.srsLevel[card.id] || 0}/4</span>
            </div>

            <div class="perspective-1000">
              <div id="flashcard-el" class="card-inner relative w-full min-h-[340px] cursor-pointer ${flashcardState.flipped ? 'is-flipped' : ''}">
                <div class="card-face absolute inset-0 bg-white rounded-3xl border border-slate-200 shadow-sm p-8 flex flex-col items-center justify-center text-center">
                  <span class="px-2.5 py-1 rounded-full text-xs font-bold ${meta.softBg} ${meta.textAccent} mb-5">${meta.iso} · ${meta.name}</span>
                  <div class="font-native word-display-lg font-extrabold text-slate-900">${escapeHtml(card.native)}</div>
                  ${flashcardState.showRoman ? `<div class="word-roman font-semibold ${meta.textAccent} mt-2">${escapeHtml(card.roman)}</div>` : ''}
                  <div class="mt-6 flex flex-wrap items-center justify-center gap-2">
                    <button type="button" data-mag-native="${escapeHtml(card.native)}" data-mag-roman="${escapeHtml(card.roman)}" data-mag-pt="${escapeHtml(card.pt)}"
                      class="mag-btn inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition">
                      ${icon('zoom_in', 'ms-sm')}
                      <span>Lupa</span>
                    </button>
                    <button type="button" data-slow="${escapeHtml(card.native)}"
                      class="slow-btn inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:opacity-90 transition">
                      ${icon('slow_motion_video', 'ms-sm')}
                      <span>Ler devagar</span>
                    </button>
                    <button type="button" data-speak="${escapeHtml(card.native)}"
                      class="speak-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl ${meta.softBg} ${meta.textAccent} text-xs font-bold hover:opacity-85 transition">
                      ${icon('volume_up', 'ms-sm')}
                      <span>Ouvir</span>
                    </button>
                  </div>
                  <p class="text-[11px] text-slate-400 mt-6">Clique ou Espaço para virar · A normal · S devagar</p>
                </div>

                <div class="card-face card-face-back absolute inset-0 bg-slate-900 text-white rounded-3xl shadow-md p-8 flex flex-col items-center justify-center text-center">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">Tradução &amp; Contexto</span>
                  <div class="text-2xl sm:text-3xl font-extrabold text-white">${escapeHtml(card.pt)}</div>
                  <p class="text-xs sm:text-sm text-slate-300 mt-3 max-w-md">${escapeHtml(card.tip)}</p>
                  <div class="mt-5 p-3.5 rounded-2xl bg-white/10 w-full max-w-md text-left flex items-center justify-between gap-3">
                    <div class="text-xs">
                      <div class="font-native font-bold text-white text-sm">${escapeHtml(card.example)}</div>
                      <div class="text-slate-300 mt-0.5">${escapeHtml(card.examplePt)}</div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      <button type="button" data-slow="${escapeHtml(card.example)}" class="slow-btn p-2 rounded-xl bg-amber-500/25 hover:bg-amber-500/40 text-amber-200 transition" title="Ler devagar">
                        ${icon('slow_motion_video', 'ms-sm')}
                      </button>
                      <button type="button" data-speak="${escapeHtml(card.example)}" class="speak-btn p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition" title="Ouvir exemplo">
                        ${icon('volume_up', 'ms-sm')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button type="button" data-srs="0" class="srs-btn p-3 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold transition">
                <div>Errei</div>
                <div class="text-[10px] font-medium opacity-75">Revisar logo</div>
              </button>
              <button type="button" data-srs="1" class="srs-btn p-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold transition">
                <div>Difícil</div>
                <div class="text-[10px] font-medium opacity-75">+5 XP</div>
              </button>
              <button type="button" data-srs="2" class="srs-btn p-3 rounded-2xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold transition">
                <div>Bom</div>
                <div class="text-[10px] font-medium opacity-75">+10 XP</div>
              </button>
              <button type="button" data-srs="3" class="srs-btn p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition">
                <div>Fácil</div>
                <div class="text-[10px] font-medium opacity-75">+15 XP</div>
              </button>
            </div>
          `
      }
    </div>
  `;
}
