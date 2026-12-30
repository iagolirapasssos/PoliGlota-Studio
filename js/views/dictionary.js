// PoliGlota Studio v4.0 — Live Dictionary View
import { LANGS } from '../state.js';
import { lookupWord } from '../dictionary.js';
import { playAudioUrl } from '../audio.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export function renderDictionary(container, lang, initialWord = '') {
  const lg = LANGS[lang];

  container.innerHTML = `
  <section class="stack">
    ${renderBreadcrumb([
      { label: 'Início', href: '#/' },
      { label: lg.name, href: `#/${lang}` },
      { label: 'Dicionário', href: `#/${lang}/dictionary` },
    ])}

    <div class="card stack-sm">
      <h1 style="margin:0">${icon('translate', 'ms-sm')} Dicionário ao Vivo — ${escapeHtml(lg.name)}</h1>
      <p class="small text-muted" style="margin:0">Consulta APIs abertas gratuitas (Free Dictionary API, Wiktionary, Datamuse & MyMemory) com cache offline.</p>
      <form id="dict-form" class="row mt-2">
        <input id="dict-input" class="input" style="flex:1;min-width:220px" placeholder="Digite uma palavra em ${escapeHtml(lg.name)}..." value="${escapeHtml(initialWord)}" />
        <button type="submit" class="btn btn-primary">${icon('search', 'ms-sm')} Buscar</button>
      </form>
    </div>

    <div id="dict-result"></div>
  </section>`;

  const form = container.querySelector('#dict-form');
  const input = container.querySelector('#dict-input');
  const resEl = container.querySelector('#dict-result');

  async function doSearch(term) {
    if (!term.trim()) return;
    resEl.innerHTML = `<div class="card small text-soft">Consultando dicionário...</div>`;
    const r = await lookupWord(term, lang);
    resEl.innerHTML = `
    <div class="card stack-sm">
      <div class="row-between">
        <div>
          <div class="word-display-lg font-native" style="font-weight:800">${escapeHtml(r.word)}</div>
          ${r.phonetic ? `<div class="small" style="color:${lg.color};font-weight:700">${escapeHtml(r.phonetic)}</div>` : ''}
        </div>
        <div class="row">
          <button type="button" class="btn btn-primary btn-sm speak-btn" data-speak="${escapeHtml(r.word)}">${icon('volume_up', 'ms-sm')} Ouvir</button>
          <button type="button" class="btn btn-warn btn-sm slow-btn" data-slow="${escapeHtml(r.word)}">${icon('slow_motion_video', 'ms-sm')} Devagar</button>
          <button type="button" class="btn btn-outline btn-sm mag-btn" data-mag-native="${escapeHtml(r.word)}" data-mag-roman="${escapeHtml(r.phonetic || '')}" data-mag-pt="${escapeHtml(r.translation || '')}">${icon('zoom_in', 'ms-sm')} Lupa</button>
          ${r.audioUrl ? `<button type="button" class="btn btn-outline btn-sm" id="play-api-audio">${icon('graphic_eq', 'ms-sm')} MP3</button>` : ''}
        </div>
      </div>
      ${r.translation ? `<div class="card-soft"><strong>Tradução (PT-BR):</strong> ${escapeHtml(r.translation)}</div>` : ''}
      ${r.definitions.length ? `
        <div class="stack-sm">
          <div class="small" style="font-weight:800">Definições (${escapeHtml(r.source || 'API')})</div>
          ${r.definitions.map((d) => `
            <div class="card-soft small">
              ${d.pos ? `<span class="badge badge-neutral">${escapeHtml(d.pos)}</span> ` : ''}
              ${escapeHtml(d.def)}
              ${d.example ? `<div class="tiny text-soft mt-1">Ex.: ${escapeHtml(d.example)}</div>` : ''}
            </div>`).join('')}
        </div>` : `<div class="small text-soft">Sem definições extras retornadas (verifique a conexão ou tente outra palavra).</div>`}
      ${r.synonyms.length ? `
        <div class="row">
          <span class="small" style="font-weight:800">Relacionadas:</span>
          ${r.synonyms.map((s) => `<button type="button" class="chip dict-syn" data-word="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join('')}
        </div>` : ''}
    </div>`;

    resEl.querySelector('#play-api-audio')?.addEventListener('click', () => playAudioUrl(r.audioUrl));
    resEl.querySelectorAll('.dict-syn').forEach((b) => b.addEventListener('click', () => {
      input.value = b.dataset.word;
      doSearch(b.dataset.word);
    }));
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    doSearch(input.value);
  });
  if (initialWord) doSearch(initialWord);
}
