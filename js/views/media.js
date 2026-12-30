// PoliGlota Studio v4.2 — Online Radios (Radio Browser API) & Audio/Video Conversation Hub
import { searchRadios, playStation, getCurrentStation, setRadioErrorHandler } from '../radio.js';
import { icon, escapeHtml, renderBreadcrumb, showToast } from '../ui.js';

export function renderMedia(container, mediaData = { radioPresets: [], resources: [] }) {
  let radioLang = 'english';
  let radioTag = 'pop';
  let stations = mediaData.radioPresets || [];
  let loading = false;
  let resFilter = 'all';

  async function loadLiveStations() {
    loading = true;
    render();
    const live = await searchRadios({ language: radioLang, tag: radioTag, limit: 18 });
    stations = live.length ? live : (mediaData.radioPresets || []);
    loading = false;
    render();
  }

  function render() {
    const active = getCurrentStation();
    const resources = (mediaData.resources || []).filter((r) => resFilter === 'all' || r.lang === resFilter);

    container.innerHTML = `
    <section class="stack">
      ${renderBreadcrumb([{ label: 'Início', href: '#/' }, { label: 'Rádios ao Vivo & Mídia', href: '#/media' }])}

      <div class="card-hero">
        <span class="badge" style="background:rgba(255,255,255,.15);color:#fff">${icon('radio', 'ms-sm')} Rádio ao Vivo · Radio Browser API</span>
        <h1 style="margin:8px 0 4px">Rádios Online & Conversação em Áudio e Vídeo</h1>
        <p class="small" style="color:rgba(255,255,255,.82);margin:0">Ouça estações ao vivo direto no navegador (com mini-player persistente no rodapé) enquanto estuda e explore canais gratuitos de conversação.</p>
      </div>

      <div class="card stack-sm">
        <div class="row-between">
          <h2 style="margin:0">${icon('music_note', 'ms-sm')} Estações de Rádio ao Vivo</h2>
          <div class="row">
            <select id="radio-lang-sel" class="input" style="width:auto">
              <option value="english" ${radioLang === 'english' ? 'selected' : ''}>Inglês</option>
              <option value="french" ${radioLang === 'french' ? 'selected' : ''}>Francês</option>
              <option value="korean" ${radioLang === 'korean' ? 'selected' : ''}>Coreano</option>
              <option value="chinese" ${radioLang === 'chinese' ? 'selected' : ''}>Chinês</option>
            </select>
            <select id="radio-tag-sel" class="input" style="width:auto">
              <option value="pop" ${radioTag === 'pop' ? 'selected' : ''}>Pop</option>
              <option value="rock" ${radioTag === 'rock' ? 'selected' : ''}>Rock</option>
              <option value="jazz" ${radioTag === 'jazz' ? 'selected' : ''}>Jazz</option>
              <option value="indie" ${radioTag === 'indie' ? 'selected' : ''}>Indie</option>
              <option value="news" ${radioTag === 'news' ? 'selected' : ''}>Notícias / Fala</option>
              <option value="chill" ${radioTag === 'chill' ? 'selected' : ''}>Chill / Lo-Fi</option>
            </select>
            <button type="button" id="radio-search-btn" class="btn btn-primary btn-sm">${icon('search', 'ms-sm')} Buscar ao vivo</button>
          </div>
        </div>

        ${loading ? `<div class="small text-soft mt-2">Buscando estações ao vivo na Radio Browser API...</div>` : `
        <div class="grid grid-3 mt-2">
          ${stations.map((s, idx) => {
            const isPlaying = active && active.url === s.url;
            return `
            <div class="card-soft stack-sm" style="gap:6px;border-color:${isPlaying ? 'var(--accent)' : ''}">
              <div class="row-between">
                <span class="badge ${isPlaying ? 'badge-accent' : 'badge-neutral'}">${escapeHtml(s.country || 'INTL')}</span>
                <span class="tiny text-soft">${escapeHtml(s.tag || 'música')}</span>
              </div>
              <div class="small" style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(s.name)}</div>
              <button type="button" class="btn ${isPlaying ? 'btn-ok' : 'btn-primary'} btn-sm play-st-btn" data-idx="${idx}">
                ${icon(isPlaying ? 'graphic_eq' : 'play_arrow', 'ms-sm')} ${isPlaying ? 'Tocando agora' : 'Ouvir rádio'}
              </button>
            </div>`;
          }).join('')}
        </div>`}
      </div>

      <div class="card stack-sm">
        <div class="row-between">
          <h2 style="margin:0">${icon('play_circle', 'ms-sm')} Conteúdos de Conversação (Áudio & Vídeo)</h2>
          <div class="row">
            ${[['all', 'Todos'], ['en', 'EN'], ['zh', 'ZH'], ['ko', 'KO'], ['fr', 'FR']].map(([k, lbl]) => `
              <button type="button" class="chip res-f-btn ${resFilter === k ? 'active' : ''}" data-k="${k}">${lbl}</button>
            `).join('')}
          </div>
        </div>
        <div class="grid grid-2 mt-2">
          ${resources.map((r) => `
            <a href="${escapeHtml(r.url)}" target="_blank" rel="noopener" class="card-soft row-between">
              <div style="flex:1;min-width:180px">
                <div class="row">
                  <span class="badge ${r.type === 'video' ? 'badge-warn' : 'badge-accent'}">${icon(r.type === 'video' ? 'videocam' : 'podcasts', 'ms-sm')} ${r.type === 'video' ? 'Vídeo' : 'Áudio'}</span>
                  <span class="badge badge-neutral">${r.lang.toUpperCase()}</span>
                </div>
                <div class="small mt-2" style="font-weight:800">${escapeHtml(r.title)}</div>
                <div class="tiny text-soft mt-1">${escapeHtml(r.desc)}</div>
              </div>
              ${icon('open_in_new', 'ms-sm')}
            </a>`).join('')}
        </div>
      </div>
    </section>`;

    container.querySelector('#radio-lang-sel')?.addEventListener('change', (e) => { radioLang = e.target.value; });
    container.querySelector('#radio-tag-sel')?.addEventListener('change', (e) => { radioTag = e.target.value; });
    container.querySelector('#radio-search-btn')?.addEventListener('click', loadLiveStations);
    container.querySelectorAll('.play-st-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const st = stations[Number(b.dataset.idx)];
        if (st) {
          playStation(st);
          render();
        }
      });
    });
    container.querySelectorAll('.res-f-btn').forEach((b) => {
      b.addEventListener('click', () => { resFilter = b.dataset.k; render(); });
    });
  }

  setRadioErrorHandler((msg) => showToast(msg, 'warn'));
  render();
  loadLiveStations();
}
