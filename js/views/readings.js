// PoliGlota Studio v4.0 — Graded Readings (click-any-word lookup) & False Cognates
import { LANGS } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb, openMagnifier } from '../ui.js';
import { lookupWord } from '../dictionary.js';

export function renderReadings(container, lang, readings = [], cognates = []) {
  const lg = LANGS[lang];
  let tab = 'readings';

  function clickableText(txt) {
    if (lang === 'zh') {
      return [...txt].map((ch) =>
        /[\u4e00-\u9fff]/.test(ch)
          ? `<span class="read-word" data-w="${escapeHtml(ch)}">${escapeHtml(ch)}</span>`
          : escapeHtml(ch)
      ).join('');
    }
    return txt.split(/(\s+)/).map((tok) => {
      const clean = tok.replace(/[.,!?;:"'()]/g, '');
      return clean && !/^\s+$/.test(tok)
        ? `<span class="read-word" data-w="${escapeHtml(clean)}">${escapeHtml(tok)}</span>`
        : escapeHtml(tok);
    }).join('');
  }

  function render() {
    container.innerHTML = `
    <section class="stack">
      ${renderBreadcrumb([
        { label: 'Início', href: '#/' },
        { label: lg.name, href: `#/${lang}` },
        { label: 'Leituras & Falsos Cognatos', href: `#/${lang}/readings` },
      ])}

      <div class="card row-between">
        <div>
          <h1 style="margin:0">${icon('article', 'ms-sm')} Leituras Graduadas & Falsos Cognatos</h1>
          <p class="small text-muted" style="margin:4px 0 0">Clique em qualquer palavra do texto para abrir a Lupa e buscar a tradução.</p>
        </div>
        <div class="row">
          <button type="button" class="chip r-tab ${tab === 'readings' ? 'active' : ''}" data-t="readings">Leituras (${readings.length})</button>
          <button type="button" class="chip r-tab ${tab === 'cognates' ? 'active' : ''}" data-t="cognates">Falsos Cognatos (${cognates.length})</button>
        </div>
      </div>

      ${tab === 'readings' ? `
      <div class="stack">
        ${readings.map((r) => `
          <div class="card stack-sm">
            <div class="row-between">
              <div class="row">
                <span class="badge" style="background:${lg.color};color:#fff">${escapeHtml(r.level)}</span>
                <strong>${escapeHtml(r.title)}</strong>
              </div>
              <div class="row">
                <button type="button" class="btn btn-primary btn-sm speak-btn" data-speak="${escapeHtml(r.text)}">${icon('volume_up', 'ms-sm')} Ouvir</button>
                <button type="button" class="btn btn-warn btn-sm slow-btn" data-slow="${escapeHtml(r.text)}">${icon('slow_motion_video', 'ms-sm')} Devagar</button>
              </div>
            </div>
            <p class="dialogue-display font-native" style="line-height:1.85;margin:6px 0">${clickableText(r.text)}</p>
            <details class="card-soft">
              <summary class="small" style="cursor:pointer;font-weight:700">Ver tradução em português</summary>
              <p class="small text-muted" style="margin:8px 0 0">${escapeHtml(r.pt)}</p>
            </details>
          </div>`).join('')}
      </div>` : `
      <div class="grid grid-2">
        ${cognates.map((c) => `
          <div class="card stack-sm">
            <div class="row-between">
              <div class="word-display font-native" style="font-weight:800">${escapeHtml(c.word)}</div>
              <button type="button" class="btn btn-outline btn-sm btn-icon speak-btn" data-speak="${escapeHtml(c.word)}">${icon('volume_up', 'ms-sm')}</button>
            </div>
            <div class="small text-err"><strong>Parece:</strong> ${escapeHtml(c.looksLike)}</div>
            <div class="small text-ok"><strong>Na verdade significa:</strong> ${escapeHtml(c.real)}</div>
            <div class="tiny text-soft">${escapeHtml(c.correctPt)}</div>
          </div>`).join('')}
      </div>`}
    </section>`;

    container.querySelectorAll('.r-tab').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.t; render(); }));
    container.querySelectorAll('.read-word').forEach((el) => {
      el.addEventListener('click', async () => {
        const w = el.dataset.w;
        openMagnifier({ native: w, roman: 'Buscando tradução...', pt: '', lang });
        const res = await lookupWord(w, lang);
        openMagnifier({ native: w, roman: res.phonetic || '', pt: res.translation || 'Sem tradução offline', lang });
      });
    });
  }

  render();
}
