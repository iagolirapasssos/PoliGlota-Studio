// PoliGlota Studio v4.0 — Flashcards with Real SM-2 Spaced Repetition
import { state, LANGS, rateCardSM2, getDueCardsCount } from '../state.js';
import { playSfx } from '../audio.js';
import { icon, escapeHtml, renderBreadcrumb, showToast } from '../ui.js';

export function renderFlashcards(container, lang, deck = []) {
  const lg = LANGS[lang];
  let onlyDue = true;
  let idx = 0;
  let flipped = false;

  function activeList() {
    if (!onlyDue) return deck;
    const now = Date.now();
    return deck.filter((c) => {
      const rec = state.srs?.[`${lang}:${c.native}`];
      return !rec || rec.due <= now;
    });
  }

  function render() {
    const list = activeList();
    const dueCount = getDueCardsCount(lang, deck);
    if (idx >= list.length) idx = 0;
    const card = list[idx];
    const rec = card ? state.srs?.[`${lang}:${card.native}`] : null;

    container.innerHTML = `
    <section class="stack">
      ${renderBreadcrumb([
        { label: 'Início', href: '#/' },
        { label: lg.name, href: `#/${lang}` },
        { label: 'Flashcards SM-2', href: `#/${lang}/flashcards` },
      ])}

      <div class="card row-between">
        <div>
          <h1 style="margin:0">${icon('style', 'ms-sm')} Flashcards SM-2 — ${escapeHtml(lg.name)}</h1>
          <p class="small text-muted" style="margin:4px 0 0">${deck.length} cards unificados · <strong>${dueCount}</strong> pendentes para revisão hoje.</p>
        </div>
        <div class="row">
          <button type="button" id="fc-due-toggle" class="chip ${onlyDue ? 'active' : ''}">Só pendentes (${dueCount})</button>
          <button type="button" id="fc-all-toggle" class="chip ${!onlyDue ? 'active' : ''}">Todos (${deck.length})</button>
        </div>
      </div>

      ${card ? `
      <div class="fc-scene" style="max-width:680px;margin:0 auto;width:100%">
        <div class="fc-card ${flipped ? 'flipped' : ''}" id="fc-flip-target">
          <div class="fc-face">
            <span class="badge badge-neutral">${escapeHtml(card.source || '')}</span>
            <div class="word-display-lg font-native mt-3" style="font-weight:800">${escapeHtml(card.native)}</div>
            <div class="tiny text-soft mt-3">Clique no card para revelar a resposta</div>
            <div class="row mt-3">
              <button type="button" class="btn btn-primary btn-sm speak-btn" data-speak="${escapeHtml(card.native)}">${icon('volume_up', 'ms-sm')} Ouvir</button>
              <button type="button" class="btn btn-warn btn-sm slow-btn" data-slow="${escapeHtml(card.native)}">${icon('slow_motion_video', 'ms-sm')} Devagar</button>
              <button type="button" class="btn btn-outline btn-sm mag-btn" data-mag-native="${escapeHtml(card.native)}" data-mag-roman="${escapeHtml(card.roman || '')}" data-mag-pt="${escapeHtml(card.pt)}">${icon('zoom_in', 'ms-sm')} Lupa</button>
            </div>
          </div>
          <div class="fc-face fc-back">
            <div class="word-display font-native" style="font-weight:800">${escapeHtml(card.native)}</div>
            ${card.roman ? `<div class="small mt-2" style="color:${lg.color};font-weight:700">${escapeHtml(card.roman)}</div>` : ''}
            <div style="font-size:1.25rem;font-weight:700;margin-top:10px">${escapeHtml(card.pt)}</div>
            ${rec ? `<div class="tiny text-soft mt-3">Intervalo atual: ${rec.interval}d · Fator SM-2: ${rec.ease}</div>` : `<div class="tiny text-soft mt-3">Card novo</div>`}
          </div>
        </div>
      </div>

      <div class="card" style="max-width:680px;margin:0 auto;width:100%">
        <div class="tiny text-soft text-center mb-2" style="font-weight:700">Avalie sua lembrança (Algoritmo SM-2):</div>
        <div class="grid grid-4" style="gap:8px">
          <button type="button" class="btn btn-outline sm2-btn" data-q="0" style="border-color:var(--err);color:var(--err)">Errei (1d)</button>
          <button type="button" class="btn btn-outline sm2-btn" data-q="3" style="border-color:var(--warn);color:var(--warn)">Difícil</button>
          <button type="button" class="btn btn-ok sm2-btn" data-q="4">Bom</button>
          <button type="button" class="btn btn-primary sm2-btn" data-q="5">Fácil</button>
        </div>
        <div class="row-between mt-3">
          <span class="tiny text-soft">Card ${idx + 1} de ${list.length}</span>
          <button type="button" id="fc-skip" class="btn btn-outline btn-sm">Pular ${icon('chevron_right', 'ms-sm')}</button>
        </div>
      </div>` : `
      <div class="card text-center stack-sm">
        <div style="font-size:2rem;color:var(--ok)">${icon('task_alt', 'ms-xl')}</div>
        <h3 style="margin:0">Tudo revisado por hoje!</h3>
        <p class="small text-muted" style="margin:0">Alterne para "Todos" para continuar praticando ou explore o Quiz Arena.</p>
      </div>`}
    </section>`;

    container.querySelector('#fc-due-toggle')?.addEventListener('click', () => { onlyDue = true; idx = 0; flipped = false; render(); });
    container.querySelector('#fc-all-toggle')?.addEventListener('click', () => { onlyDue = false; idx = 0; flipped = false; render(); });
    container.querySelector('#fc-flip-target')?.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      flipped = !flipped;
      e.currentTarget.classList.toggle('flipped', flipped);
    });
    container.querySelector('#fc-skip')?.addEventListener('click', () => { idx = (idx + 1) % Math.max(1, list.length); flipped = false; render(); });
    container.querySelectorAll('.sm2-btn').forEach((b) => b.addEventListener('click', () => {
      if (!card) return;
      const q = Number(b.dataset.q);
      const updated = rateCardSM2(`${lang}:${card.native}`, q);
      playSfx(q >= 3 ? 'ok' : 'err');
      showToast(`Próxima revisão em ${updated.interval} dia(s) · +${q >= 3 ? 10 : 4} XP`, q >= 3 ? 'ok' : 'warn');
      flipped = false;
      if (!onlyDue) idx = (idx + 1) % list.length;
      render();
    }));
  }

  render();
}
