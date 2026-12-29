import { LANG_META, getLabExtra } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export const labFilterState = { group: 'Todos', query: '', page: 1 };
export const labState = {
  zhSelectedHanzi: 0,
  koConsonantIdx: 0,
  koVowelIdx: 0,
  showGuide: true,
  penColor: '#0f172a',
  penWidth: 6
};

export function renderLab(langId, data) {
  const meta = LANG_META[langId];

  const header = `
    ${renderBreadcrumb([
      { label: 'Dashboard', href: '#/' },
      { label: meta.name, href: `#/${langId}` },
      { label: 'Laboratório' }
    ])}
  `;

  if (langId === 'zh') {
    const hanziList = data.hanziPractice || [];
    const selected = hanziList[labState.zhSelectedHanzi] || hanziList[0];
    return `
      <div class="space-y-6 animate-pop">
        ${header}
        <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <h1 class="text-xl font-extrabold text-slate-900">Os 4 Tons do Mandarim</h1>
          <p class="text-sm text-slate-500 mt-1">Em chinês, o contorno melódico da sílaba altera completamente o significado. Clique para ouvir.</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            ${(data.tones || [])
              .map(
                t => `
              <button type="button" data-speak="${escapeHtml(t.char)}" class="speak-btn text-left p-4 rounded-2xl border border-slate-200 hover:border-rose-300 hover:bg-rose-50/40 transition group">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-rose-700">${escapeHtml(t.num)}</span>
                  ${icon('volume_up', 'ms-sm text-slate-400 group-hover:text-rose-600')}
                </div>
                <div class="flex items-baseline gap-2 mt-2">
                  <span class="font-native text-3xl font-extrabold text-slate-900">${escapeHtml(t.char)}</span>
                  <span class="text-lg font-bold text-rose-600">${escapeHtml(t.mark)}</span>
                </div>
                <p class="text-xs font-bold text-slate-700 mt-0.5">${escapeHtml(t.meaning)}</p>
                <svg viewBox="0 0 120 96" class="w-full h-16 mt-2 bg-slate-50 rounded-xl border border-slate-100">
                  <line x1="10" y1="20" x2="110" y2="20" stroke="#e2e8f0" stroke-dasharray="3 3" />
                  <line x1="10" y1="50" x2="110" y2="50" stroke="#e2e8f0" stroke-dasharray="3 3" />
                  <line x1="10" y1="80" x2="110" y2="80" stroke="#e2e8f0" stroke-dasharray="3 3" />
                  <path d="${t.path}" fill="none" stroke="#e11d48" stroke-width="4" stroke-linecap="round" />
                </svg>
                <p class="text-[11px] text-slate-500 mt-2">${escapeHtml(t.desc)}</p>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 class="text-lg font-extrabold text-slate-900">Lousa de Caligrafia Hanzi</h2>
              <p class="text-sm text-slate-500">Pratique a escrita dos caracteres seguindo a grade guia.</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="btn-toggle-guide" class="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 transition">
                ${labState.showGuide ? 'Ocultar guia' : 'Mostrar guia'}
              </button>
              <button type="button" id="btn-clear-canvas" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition">
                Limpar lousa
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div class="lg:col-span-5 space-y-4">
              <div class="grid grid-cols-4 gap-2">
                ${hanziList
                  .map(
                    (h, i) => `
                  <button type="button" data-hanzi="${i}" class="hanzi-pick p-3 rounded-xl border text-center transition ${
                    i === labState.zhSelectedHanzi
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-slate-50 border-slate-200 hover:border-rose-300'
                  }">
                    <div class="font-native text-2xl font-bold">${escapeHtml(h.char)}</div>
                    <div class="text-[11px] font-semibold ${i === labState.zhSelectedHanzi ? 'text-rose-100' : 'text-slate-500'}">${escapeHtml(h.pinyin)}</div>
                  </button>
                `
                  )
                  .join('')}
              </div>

              ${
                selected
                  ? `
                <div class="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                  <div class="flex items-center justify-between">
                    <div>
                      <span class="font-native text-3xl font-extrabold text-slate-900">${escapeHtml(selected.char)}</span>
                      <span class="ml-2 text-base font-bold text-rose-700">${escapeHtml(selected.pinyin)}</span>
                      <span class="ml-2 text-sm text-slate-600">— ${escapeHtml(selected.meaning)}</span>
                    </div>
                    <button type="button" data-speak="${escapeHtml(selected.char)}" class="speak-btn p-2 rounded-xl bg-white text-rose-600 shadow-xs hover:bg-rose-100 transition">
                      ${icon('volume_up', 'ms-sm')}
                    </button>
                  </div>
                  <p class="text-xs text-slate-600 mt-2"><span class="font-bold">Ordem dos traços:</span> ${escapeHtml(selected.strokes)}</p>
                </div>
              `
                  : ''
              }
            </div>

            <div class="lg:col-span-7 flex flex-col items-center">
              <div class="relative w-full max-w-[340px] aspect-square rounded-2xl border-2 border-slate-300 overflow-hidden calligraphy-grid shadow-inner select-none">
                ${labState.showGuide && selected ? `<div class="pointer-events-none absolute inset-0 flex items-center justify-center font-native text-[210px] leading-none text-slate-200/80 select-none">${escapeHtml(selected.char)}</div>` : ''}
                <canvas id="writing-canvas" class="relative z-10 w-full h-full touch-none cursor-crosshair"></canvas>
              </div>
              <p class="text-xs text-slate-400 mt-2">Desenhe diretamente dentro da grade.</p>
            </div>
          </div>
        </div>
        ${renderLabExtraSection(langId, meta)}
    </div>
    `;
  }

  if (langId === 'ko') {
    const consonants = data.hangulConsonants || [];
    const vowels = data.hangulVowels || [];
    const cObj = consonants[labState.koConsonantIdx] || consonants[0];
    const vObj = vowels[labState.koVowelIdx] || vowels[0];
    const composed = cObj && vObj ? String.fromCharCode(0xAC00 + (cObj.idx * 21 + vObj.idx) * 28) : '가';
    const romPreview = cObj && vObj ? (cObj.rom === 'mudo' ? '' : cObj.rom.split('/')[0]) + vObj.rom : 'ga';

    return `
      <div class="space-y-6 animate-pop">
        ${header}
        <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <h1 class="text-xl font-extrabold text-slate-900">Montador Interativo de Sílabas Hangul</h1>
          <p class="text-sm text-slate-500 mt-1">Combine uma consoante e uma vogal para formar o bloco silábico e ouvir a pronúncia exata.</p>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-5 items-center">
            <div class="lg:col-span-7 space-y-4">
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">1. Consoante</h2>
                <div class="grid grid-cols-5 gap-2">
                  ${consonants
                    .map(
                      (c, i) => `
                    <button type="button" data-ko-c="${i}" class="ko-c-btn p-2.5 rounded-xl border text-center transition ${
                      i === labState.koConsonantIdx
                        ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                        : 'bg-slate-50 border-slate-200 hover:border-teal-300'
                    }">
                      <div class="font-native text-xl font-bold">${escapeHtml(c.jamo)}</div>
                      <div class="text-[10px] font-semibold ${i === labState.koConsonantIdx ? 'text-teal-100' : 'text-slate-500'}">${escapeHtml(c.rom)}</div>
                    </button>
                  `
                    )
                    .join('')}
                </div>
              </div>
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">2. Vogal</h2>
                <div class="grid grid-cols-6 gap-2">
                  ${vowels
                    .map(
                      (v, i) => `
                    <button type="button" data-ko-v="${i}" class="ko-v-btn p-2.5 rounded-xl border text-center transition ${
                      i === labState.koVowelIdx
                        ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                        : 'bg-slate-50 border-slate-200 hover:border-teal-300'
                    }">
                      <div class="font-native text-xl font-bold">${escapeHtml(v.jamo)}</div>
                      <div class="text-[10px] font-semibold ${i === labState.koVowelIdx ? 'text-teal-100' : 'text-slate-500'}">${escapeHtml(v.rom)}</div>
                    </button>
                  `
                    )
                    .join('')}
                </div>
              </div>
            </div>

            <div class="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-2xl bg-teal-50 border border-teal-200 text-center">
              <div class="text-xs font-bold text-teal-700 mb-2">${cObj?.jamo || ''} + ${vObj?.jamo || ''} =</div>
              <div class="font-native text-8xl font-extrabold text-slate-900 leading-none my-2">${composed}</div>
              <div class="text-base font-bold text-teal-700 mt-2">Som aproximado: "${escapeHtml(romPreview)}"</div>
              <button type="button" data-speak="${composed}" class="speak-btn mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold shadow-xs transition">
                ${icon('volume_up', 'ms-sm')}
                <span>Ouvir sílaba</span>
              </button>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 class="text-lg font-extrabold text-slate-900">Lousa de Escrita Hangul</h2>
              <p class="text-sm text-slate-500">Treine o traçado da sílaba ${composed} de cima para baixo e da esquerda para a direita.</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="btn-toggle-guide" class="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 transition">
                ${labState.showGuide ? 'Ocultar guia' : 'Mostrar guia'}
              </button>
              <button type="button" id="btn-clear-canvas" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition">
                Limpar lousa
              </button>
            </div>
          </div>
          <div class="flex flex-col items-center">
            <div class="relative w-full max-w-[300px] aspect-square rounded-2xl border-2 border-slate-300 overflow-hidden calligraphy-grid shadow-inner select-none">
              ${labState.showGuide ? `<div class="pointer-events-none absolute inset-0 flex items-center justify-center font-native text-[190px] leading-none text-slate-200/80 select-none">${composed}</div>` : ''}
              <canvas id="writing-canvas" class="relative z-10 w-full h-full touch-none cursor-crosshair"></canvas>
            </div>
          </div>
        </div>
        ${renderLabExtraSection(langId, meta)}
    </div>
    `;
  }

  // English & French Phonetics Lab
  return `
    <div class="space-y-5 animate-pop">
      ${header}
      <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900">${escapeHtml(meta.labTitle)} — ${meta.name}</h1>
        <p class="text-sm text-slate-500 mt-1">Clique em cada cartão para ouvir a pronúncia e praticar em voz alta.</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${(data.phonetics || [])
          .map(
            group => `
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h2 class="text-base font-extrabold text-slate-900">${escapeHtml(group.title)}</h2>
              <p class="text-xs text-slate-500 mt-1">${escapeHtml(group.desc)}</p>
            </div>
            <div class="grid grid-cols-2 gap-2.5 mt-4">
              ${group.pairs
                .map(
                  p => `
                <button type="button" data-speak="${escapeHtml(p.word)}"
                  class="speak-btn text-left p-3 rounded-xl border border-slate-200 hover:${meta.softBorder} hover:${meta.softBg} transition group">
                  <div class="flex items-center justify-between gap-1">
                    <span class="font-bold text-slate-900 text-sm">${escapeHtml(p.word)}</span>
                    ${icon('volume_up', `ms-sm text-slate-400 group-hover:${meta.textAccent}`)}
                  </div>
                  <div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(p.hint)}</div>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>
      ${renderLabExtraSection(langId, meta)}
    </div>
  `;
}


function renderLabExtraSection(langId, meta) {
  const all = getLabExtra(langId);
  if (!all.length) return '';
  const groups = ['Todos', ...Array.from(new Set(all.map(x => x.group)))];
  if (!groups.includes(labFilterState.group)) labFilterState.group = 'Todos';
  const q = (labFilterState.query || '').trim().toLowerCase();
  const filtered = all.filter(x => {
    if (labFilterState.group !== 'Todos' && x.group !== labFilterState.group) return false;
    if (!q) return true;
    return (x.text || '').toLowerCase().includes(q) || (x.roman || '').toLowerCase().includes(q) || (x.pt || '').toLowerCase().includes(q) || (x.group || '').toLowerCase().includes(q);
  });
  const perPage = 36;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  labFilterState.page = Math.min(totalPages, Math.max(1, labFilterState.page || 1));
  const slice = filtered.slice((labFilterState.page - 1) * perPage, labFilterState.page * perPage);

  return `
    <section class="mt-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            ${icon('science', `ms-md ${meta.textAccent}`)}
            <span>Banco Completo de Escrita & Fonética (${filtered.length} de ${all.length} itens)</span>
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">Ouça normal, devagar ou abra na Lupa para inspecionar cada caractere ou sílaba.</p>
        </div>
        <span class="text-xs font-bold text-slate-500">Página ${labFilterState.page}/${totalPages}</span>
      </div>

      <div class="relative">
        <span class="ms ms-sm text-slate-400 absolute left-3 top-1/2 -translate-y-1/2">search</span>
        <input id="lab-search" type="text" value="${escapeHtml(labFilterState.query || '')}"
          placeholder="Buscar alfabeto, fonética, radical, prefixo, sufixo ou tradução..."
          class="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>
      <div class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
        ${groups.map(g => `
          <button type="button" data-lab-group="${escapeHtml(g)}"
            class="px-3 py-1.5 rounded-full text-xs font-bold transition ${
              labFilterState.group === g
                ? `${meta.badgeBg} text-white`
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }">${escapeHtml(g)}</button>
        `).join('')}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        ${slice.map(item => `
          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2">
            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${escapeHtml(item.group)}</div>
              <div class="word-display font-extrabold text-slate-900 font-native mt-1">${escapeHtml(item.text)}</div>
              ${item.roman ? `<div class="text-xs font-semibold ${meta.textAccent}">${escapeHtml(item.roman)}</div>` : ''}
              <div class="text-xs text-slate-600 mt-0.5">${escapeHtml(item.pt)}</div>
            </div>
            <div class="flex items-center gap-1 pt-2 border-t border-slate-200/70">
              <button type="button" data-speak="${escapeHtml(item.text)}"
                class="speak-btn flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition">
                ${icon('volume_up', 'ms-sm')} Ouvir
              </button>
              <button type="button" data-slow="${escapeHtml(item.text)}"
                class="slow-btn p-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:opacity-90 transition" title="Ler devagar">
                ${icon('slow_motion_video', 'ms-sm')}
              </button>
              <button type="button" data-mag-native="${escapeHtml(item.text)}" data-mag-roman="${escapeHtml(item.roman || '')}" data-mag-pt="${escapeHtml(item.pt || '')}"
                class="mag-btn p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition" title="Lupa">
                ${icon('zoom_in', 'ms-sm')}
              </button>
            </div>
          </div>
        `).join('')}
      </div>

      ${totalPages > 1 ? `
        <div class="flex items-center justify-center gap-2 pt-2">
          <button type="button" data-lab-page="${Math.max(1, labFilterState.page - 1)}" ${labFilterState.page <= 1 ? 'disabled' : ''}
            class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 disabled:opacity-40 hover:bg-slate-200 transition">Anterior</button>
          <span class="text-xs font-bold text-slate-500">${labFilterState.page} / ${totalPages}</span>
          <button type="button" data-lab-page="${Math.min(totalPages, labFilterState.page + 1)}" ${labFilterState.page >= totalPages ? 'disabled' : ''}
            class="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 disabled:opacity-40 hover:bg-slate-200 transition">Próxima</button>
        </div>
      ` : ''}
    </section>
  `;
}

export function initWritingCanvas() {
  const canvas = document.getElementById('writing-canvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(240, Math.floor(rect.width * dpr));
  canvas.height = Math.max(240, Math.floor(rect.height * dpr));
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = labState.penColor;
  ctx.lineWidth = labState.penWidth;

  let drawing = false;
  let lastPos = null;

  const getPos = (e) => {
    const r = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - r.left, y: clientY - r.top };
  };

  const start = (e) => {
    e.preventDefault();
    drawing = true;
    lastPos = getPos(e);
  };

  const move = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(lastPos.x, lastPos.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    lastPos = pos;
  };

  const end = () => {
    drawing = false;
    lastPos = null;
  };

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', end);

  const clearBtn = document.getElementById('btn-clear-canvas');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    });
  }
}
