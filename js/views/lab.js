// PoliGlota Studio v4.0 — Lab View (Unified 3,779+ items + Hanzi Writer stroke order + Calligraphy Canvas)
import { LANGS } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb, renderPagination } from '../ui.js';

const PAGE_SIZE = 24;

export function renderLab(container, lang, labItems = []) {
  const lg = LANGS[lang];
  const cats = [...new Set(labItems.map((it) => it.cat))];
  let activeCat = 'todos';
  let search = '';
  let page = 1;
  let hanziWriterInstance = null;

  function filtered() {
    const q = search.trim().toLowerCase();
    return labItems.filter((it) => {
      if (activeCat !== 'todos' && it.cat !== activeCat) return false;
      if (!q) return true;
      return (it.native || '').toLowerCase().includes(q) ||
        (it.roman || '').toLowerCase().includes(q) ||
        (it.pt || '').toLowerCase().includes(q);
    });
  }

  function drawHanziWidget(char = '你') {
    const target = container.querySelector('#hanzi-writer-box');
    const status = container.querySelector('#hanzi-writer-status');
    if (!target) return;
    target.innerHTML = '';
    if (typeof window.HanziWriter === 'undefined') {
      target.innerHTML = `<div class="font-native" style="font-size:4.5rem;font-weight:800;line-height:1">${escapeHtml(char)}</div>`;
      if (status) status.textContent = 'Modo offline: ordem animada requer internet (Hanzi Writer CDN).';
      return;
    }
    try {
      hanziWriterInstance = window.HanziWriter.create('hanzi-writer-box', char, {
        width: 170,
        height: 170,
        padding: 10,
        showOutline: true,
        strokeColor: '#e11d48',
        outlineColor: '#475569',
        radicalColor: '#6366f1',
      });
      if (status) status.textContent = `Caractere: ${char}`;
    } catch {
      target.innerHTML = `<div class="font-native" style="font-size:4.5rem;font-weight:800">${escapeHtml(char)}</div>`;
    }
  }

  function renderExtraSection(listWrap) {
    const rows = filtered();
    const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    if (page > totalPages) page = totalPages;
    const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    listWrap.innerHTML = `
      <div class="row-between mb-2">
        <span class="small text-soft">Exibindo <strong>${slice.length}</strong> de <strong>${rows.length}</strong> itens</span>
      </div>
      <div class="grid grid-auto">
        ${slice.map((it) => `
          <div class="card-soft stack-sm" style="gap:6px">
            <div class="row-between">
              <span class="badge badge-neutral">${escapeHtml(it.cat)}</span>
              <div class="row" style="gap:4px">
                <button type="button" class="btn btn-outline btn-sm btn-icon speak-btn" data-speak="${escapeHtml(it.native)}" title="Ouvir">${icon('volume_up', 'ms-sm')}</button>
                <button type="button" class="btn btn-warn btn-sm btn-icon slow-btn" data-slow="${escapeHtml(it.native)}" title="Devagar">${icon('slow_motion_video', 'ms-sm')}</button>
                <button type="button" class="btn btn-outline btn-sm btn-icon mag-btn" data-mag-native="${escapeHtml(it.native)}" data-mag-roman="${escapeHtml(it.roman || '')}" data-mag-pt="${escapeHtml(it.pt || '')}" title="Lupa">${icon('zoom_in', 'ms-sm')}</button>
              </div>
            </div>
            <div class="word-display font-native" style="font-weight:800">${escapeHtml(it.native)}</div>
            ${it.roman ? `<div class="tiny" style="color:${lg.color};font-weight:700">${escapeHtml(it.roman)}</div>` : ''}
            <div class="tiny text-muted">${escapeHtml(it.pt)}</div>
            ${lang === 'zh' && [...String(it.native)].length === 1 ? `<button type="button" class="btn btn-outline btn-sm animate-hz-btn" data-hz="${escapeHtml(it.native)}">${icon('draw', 'ms-sm')} Ver traços</button>` : ''}
          </div>`).join('')}
      </div>
      ${renderPagination(page, totalPages)}`;

    listWrap.querySelector('.page-prev')?.addEventListener('click', () => { if (page > 1) { page--; renderExtraSection(listWrap); } });
    listWrap.querySelector('.page-next')?.addEventListener('click', () => { if (page < totalPages) { page++; renderExtraSection(listWrap); } });
    listWrap.querySelectorAll('.animate-hz-btn').forEach((b) => {
      b.addEventListener('click', () => {
        drawHanziWidget(b.dataset.hz);
        if (hanziWriterInstance && typeof hanziWriterInstance.animateCharacter === 'function') {
          hanziWriterInstance.animateCharacter();
        }
        container.querySelector('#hanzi-writer-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }

  function initCanvas() {
    const canvas = container.querySelector('#lab-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = lg.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    let drawing = false;

    const getPos = (e) => {
      const r = canvas.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      return { x: (pt.clientX - r.left) * (canvas.width / r.width), y: (pt.clientY - r.top) * (canvas.height / r.height) };
    };
    const start = (e) => { drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); e.preventDefault(); };
    const move = (e) => { if (!drawing) return; const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); e.preventDefault(); };
    const end = () => { drawing = false; };

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end);

    container.querySelector('#clear-canvas')?.addEventListener('click', () => ctx.clearRect(0, 0, canvas.width, canvas.height));
  }

  container.innerHTML = `
  <section class="stack">
    ${renderBreadcrumb([
      { label: 'Início', href: '#/' },
      { label: lg.name, href: `#/${lang}` },
      { label: 'Laboratório', href: `#/${lang}/lab` },
    ])}

    <div class="card">
      <div class="row-between">
        <div>
          <h1 style="margin:0">${icon('science', 'ms-sm')} Laboratório de ${escapeHtml(lg.name)}</h1>
          <p class="small text-muted" style="margin:4px 0 0">${labItems.length} itens unificados de alfabeto, fonética, formação de palavras, sílabas e escrita.</p>
        </div>
        <span class="badge" style="background:${lg.color};color:#fff">${lg.short} · ${labItems.length} itens</span>
      </div>
    </div>

    <div class="grid ${lang === 'zh' ? 'grid-2' : ''}">
      ${lang === 'zh' ? `
      <div class="card stack-sm" id="hanzi-writer-card">
        <div class="row-between">
          <h3 style="margin:0">${icon('draw', 'ms-sm')} Ordem de Traços (Hanzi Writer)</h3>
          <span id="hanzi-writer-status" class="tiny text-soft"></span>
        </div>
        <div class="row" style="justify-content:center">
          <div id="hanzi-writer-box" class="calligraphy-grid" style="width:170px;height:170px;display:flex;align-items:center;justify-content:center"></div>
        </div>
        <div class="row" style="justify-content:center">
          <input id="hz-input" class="input" style="width:90px;text-align:center;font-size:1.2rem" maxlength="1" value="你" aria-label="Hanzi" />
          <button type="button" id="hz-load" class="btn btn-outline btn-sm">Carregar</button>
          <button type="button" id="hz-animate" class="btn btn-primary btn-sm">${icon('play_arrow', 'ms-sm')} Animar</button>
          <button type="button" id="hz-quiz" class="btn btn-warn btn-sm">${icon('edit', 'ms-sm')} Treinar</button>
        </div>
      </div>` : ''}

      <div class="card stack-sm">
        <div class="row-between">
          <h3 style="margin:0">${icon('gesture', 'ms-sm')} Quadro de Caligrafia</h3>
          <button type="button" id="clear-canvas" class="btn btn-outline btn-sm">${icon('delete', 'ms-sm')} Limpar</button>
        </div>
        <canvas id="lab-canvas" class="calligraphy-grid" width="520" height="190" style="width:100%;height:190px;touch-action:none"></canvas>
      </div>
    </div>

    <div class="card stack-sm">
      <div class="row-between">
        <div class="row">
          <button type="button" class="chip lab-cat active" data-cat="todos">Todos (${labItems.length})</button>
          ${cats.map((c) => `<button type="button" class="chip lab-cat" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>
        <input id="lab-search" class="input" style="max-width:240px" placeholder="Buscar no laboratório..." />
      </div>
      <div id="lab-list-wrap" class="mt-2"></div>
    </div>
  </section>`;

  const listWrap = container.querySelector('#lab-list-wrap');
  renderExtraSection(listWrap);
  initCanvas();

  if (lang === 'zh') {
    setTimeout(() => drawHanziWidget('你'), 120);
    container.querySelector('#hz-load')?.addEventListener('click', () => {
      const ch = (container.querySelector('#hz-input').value || '你').trim()[0];
      drawHanziWidget(ch);
    });
    container.querySelector('#hz-animate')?.addEventListener('click', () => {
      if (hanziWriterInstance?.animateCharacter) hanziWriterInstance.animateCharacter();
    });
    container.querySelector('#hz-quiz')?.addEventListener('click', () => {
      if (hanziWriterInstance?.quiz) hanziWriterInstance.quiz();
    });
  }

  container.querySelectorAll('.lab-cat').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.cat;
      page = 1;
      container.querySelectorAll('.lab-cat').forEach((b) => b.classList.toggle('active', b === btn));
      renderExtraSection(listWrap);
    });
  });

  container.querySelector('#lab-search')?.addEventListener('input', (e) => {
    search = e.target.value;
    page = 1;
    renderExtraSection(listWrap);
  });
}
