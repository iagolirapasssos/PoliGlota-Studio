// PoliGlota Studio v4.1.3 — Online Radios + Live Whisper Captions (Fixed Scroll, Copy, Non-Blocking)
import { searchRadios, playStation, getCurrentStation, setRadioErrorHandler } from '../radio.js';
import { WHISPER_MODELS, isCaptureSupported, getTranscribeState, startTabTranscription, stopTabTranscription, transcribeLocalFile } from '../transcribe.js';
import { lookupWord } from '../dictionary.js';
import { icon, escapeHtml, renderBreadcrumb, openMagnifier, showToast } from '../ui.js';

function makeClickableWords(text) {
  return String(text || '')
    .split(/(\s+)/)
    .map((tok) => {
      const clean = tok.replace(/[.,!?;:"'()]/g, '');
      if (!clean || /^\s+$/.test(tok)) return escapeHtml(tok);
      return `<span class="read-word" data-w="${escapeHtml(clean)}">${escapeHtml(tok)}</span>`;
    })
    .join('');
}

async function copyTextToClipboard(text, okMsg) {
  if (!text || !text.trim()) {
    showToast('Nada para copiar ainda.', 'warn');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMsg || 'Texto copiado!', 'ok');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(okMsg || 'Texto copiado!', 'ok');
  }
}

export function renderMedia(container, mediaData = { radioPresets: [], resources: [] }) {
  let radioLang = 'english';
  let radioTag = 'pop';
  let stations = mediaData.radioPresets || [];
  let loading = false;
  let resFilter = 'all';

  let selectedModel = WHISPER_MODELS[0].id;
  let selectedLang = 'english';
  let statusMsg = 'Pronto para transcrever qualquer rádio (música ou conversa) direto no navegador.';
  let progressPct = 0;
  let progressLabel = '';
  let transcriptHistory = []; // capped at 80 entries
  let activeLine = '';

  function mapWhisperToDictLang() {
    const m = { english: 'en', french: 'fr', korean: 'ko', chinese: 'zh' };
    return m[selectedLang] || 'en';
  }

  function updateProgressOnly() {
    const progWrap = container.querySelector('#tr-prog-wrap');
    const progBar = container.querySelector('#tr-prog-bar');
    const progLbl = container.querySelector('#tr-prog-lbl');
    const progPctEl = container.querySelector('#tr-prog-pct');
    if (progWrap) progWrap.style.display = progressPct > 0 && progressPct < 100 ? 'block' : 'none';
    if (progBar) progBar.style.width = `${progressPct}%`;
    if (progLbl) progLbl.textContent = progressLabel;
    if (progPctEl) progPctEl.textContent = `${progressPct}%`;
  }

  function updateStatusAndButton() {
    const stEl = container.querySelector('#tr-status');
    const btnStart = container.querySelector('#tr-start-btn');
    const running = getTranscribeState().running;
    if (stEl) stEl.textContent = statusMsg;
    if (btnStart) {
      btnStart.innerHTML = running
        ? `${icon('stop_circle', 'ms-sm')} Parar legenda`
        : `${icon('subtitles', 'ms-sm')} Ativar legenda ao vivo`;
      btnStart.classList.toggle('btn-ok', running);
      btnStart.classList.toggle('btn-primary', !running);
    }
  }

  function updateTranscriptDOM() {
    const kLine = container.querySelector('#tr-karaoke-line');
    const histEl = container.querySelector('#tr-history');
    if (kLine) {
      kLine.innerHTML = activeLine
        ? makeClickableWords(activeLine)
        : `<span class="text-soft small">A legenda ao vivo aparecerá aqui em destaque (clique em qualquer palavra para traduzir).</span>`;
      kLine.scrollTop = 0;
    }
    if (histEl) {
      if (!transcriptHistory.length) {
        histEl.innerHTML = `<div class="tiny text-soft text-center" style="padding:10px">Sem transcrições ainda.</div>`;
      } else {
        histEl.innerHTML = transcriptHistory
          .slice(-40)
          .reverse()
          .map((row) => `
            <div class="card-soft row-between" style="padding:8px 12px;gap:8px">
              <div class="small" style="flex:1;line-height:1.45">${makeClickableWords(row.text)}</div>
              <span class="tiny text-soft" style="white-space:nowrap">${escapeHtml(row.time || '')}</span>
            </div>`)
          .join('');
      }
    }
  }

  function onWordClickDelegate(e) {
    const el = e.target.closest('.read-word');
    if (!el) return;
    const w = el.dataset.w;
    const dLang = mapWhisperToDictLang();
    openMagnifier({ native: w, roman: 'Buscando tradução...', pt: '', lang: dLang });
    lookupWord(w, dLang).then((res) => {
      openMagnifier({ native: w, roman: res.phonetic || '', pt: res.translation || 'Sem tradução offline', lang: dLang });
    });
  }

  async function loadLiveStations() {
    loading = true;
    render();
    const live = await searchRadios({ language: radioLang, tag: radioTag, limit: 16 });
    stations = live.length ? live : (mediaData.radioPresets || []);
    loading = false;
    render();
  }

  function render() {
    const active = getCurrentStation();
    const resources = (mediaData.resources || []).filter((r) => resFilter === 'all' || r.lang === resFilter);
    const running = getTranscribeState().running;
    const supported = isCaptureSupported();

    container.innerHTML = `
    <section class="stack">
      ${renderBreadcrumb([{ label: 'Início', href: '#/' }, { label: 'Rádios Online & Mídia', href: '#/media' }])}

      <div class="card-hero">
        <span class="badge" style="background:rgba(255,255,255,.15);color:#fff">${icon('radio', 'ms-sm')} Rádio ao Vivo + Whisper no Navegador</span>
        <h1 style="margin:8px 0 4px">Rádios Online com Legenda Automática (Karaokê)</h1>
        <p class="small" style="color:rgba(255,255,255,.82);margin:0">Ouça rádios ao vivo e ative a transcrição local com Whisper (blocos de 8s para manter a interface leve). Clique em qualquer palavra para abrir a Lupa e tradução.</p>
      </div>

      <div class="card stack-sm">
        <div class="row-between">
          <div>
            <h2 style="margin:0">${icon('subtitles', 'ms-sm')} Legenda Automática ao Vivo (Whisper Local)</h2>
            <p id="tr-status" class="small text-muted" style="margin:4px 0 0">${escapeHtml(statusMsg)}</p>
          </div>
          <div class="row">
            <select id="tr-model-sel" class="input" style="width:auto">
              ${WHISPER_MODELS.map((m) => `<option value="${m.id}" ${selectedModel === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
            </select>
            <select id="tr-lang-sel" class="input" style="width:auto">
              <option value="english" ${selectedLang === 'english' ? 'selected' : ''}>Inglês</option>
              <option value="auto" ${selectedLang === 'auto' ? 'selected' : ''}>Auto-detectar</option>
              <option value="french" ${selectedLang === 'french' ? 'selected' : ''}>Francês</option>
              <option value="korean" ${selectedLang === 'korean' ? 'selected' : ''}>Coreano</option>
              <option value="chinese" ${selectedLang === 'chinese' ? 'selected' : ''}>Chinês</option>
            </select>
            <button type="button" id="tr-start-btn" class="btn ${running ? 'btn-ok' : 'btn-primary'} btn-sm" ${supported ? '' : 'disabled'}>
              ${icon(running ? 'stop_circle' : 'subtitles', 'ms-sm')} ${running ? 'Parar legenda' : 'Ativar legenda ao vivo'}
            </button>
          </div>
        </div>

        ${!supported ? `<div class="tiny text-warn">Seu navegador não suporta captura de áudio da aba (use Chrome/Edge desktop). Você pode usar o botão de arquivo MP3/WAV abaixo.</div>` : `
        <div class="tiny text-soft">Dica: dê play na rádio abaixo, clique em <strong>Ativar legenda ao vivo</strong>, escolha a guia atual e marque <strong>Compartilhar áudio da guia</strong>.</div>`}

        <div id="tr-prog-wrap" style="display:${progressPct > 0 && progressPct < 100 ? 'block' : 'none'}">
          <div class="row-between tiny text-soft mb-1"><span id="tr-prog-lbl">${escapeHtml(progressLabel)}</span><span id="tr-prog-pct">${progressPct}%</span></div>
          <div class="progress-track"><div id="tr-prog-bar" class="progress-fill" style="width:${progressPct}%"></div></div>
        </div>

        <div id="tr-karaoke-line" class="card-soft karaoke-box nice-scroll word-display font-native text-center" style="font-weight:800;line-height:1.45"></div>

        <div class="row-between">
          <div class="row">
            <label class="btn btn-outline btn-sm" style="cursor:pointer">
              ${icon('upload_file', 'ms-sm')} Transcrever MP3/WAV
              <input type="file" id="tr-local-file" accept="audio/*" style="display:none" />
            </label>
            <button type="button" id="tr-copy-line" class="btn btn-outline btn-sm">${icon('content_copy', 'ms-sm')} Copiar linha</button>
            <button type="button" id="tr-copy-all" class="btn btn-primary btn-sm">${icon('copy_all', 'ms-sm')} Copiar tudo</button>
          </div>
          <button type="button" id="tr-clear-btn" class="btn btn-outline btn-sm">${icon('delete_sweep', 'ms-sm')} Limpar</button>
        </div>

        <div id="tr-history" class="stack-sm karaoke-history nice-scroll"></div>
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

    container.querySelector('#tr-karaoke-line')?.addEventListener('click', onWordClickDelegate);
    container.querySelector('#tr-history')?.addEventListener('click', onWordClickDelegate);
    updateProgressOnly();
    updateStatusAndButton();
    updateTranscriptDOM();

    container.querySelector('#tr-model-sel')?.addEventListener('change', (e) => { selectedModel = e.target.value; });
    container.querySelector('#tr-lang-sel')?.addEventListener('change', (e) => { selectedLang = e.target.value; });
    container.querySelector('#tr-copy-line')?.addEventListener('click', () => copyTextToClipboard(activeLine, 'Linha atual copiada!'));
    container.querySelector('#tr-copy-all')?.addEventListener('click', () => {
      const full = transcriptHistory.map((r) => (r.time ? `[${r.time}] ${r.text}` : r.text)).join('\n');
      copyTextToClipboard(full, 'Transcrição completa copiada!');
    });
    container.querySelector('#tr-clear-btn')?.addEventListener('click', () => {
      transcriptHistory = [];
      activeLine = '';
      updateTranscriptDOM();
    });
    container.querySelector('#tr-start-btn')?.addEventListener('click', async () => {
      if (getTranscribeState().running) {
        stopTabTranscription();
        statusMsg = 'Legenda ao vivo pausada.';
        updateStatusAndButton();
        return;
      }
      progressPct = 5;
      progressLabel = 'Iniciando Whisper...';
      updateProgressOnly();
      await startTabTranscription({
        modelId: selectedModel,
        language: selectedLang,
        chunkMs: 8000,
        onProgress: (p) => { progressPct = p.pct; progressLabel = p.message; updateProgressOnly(); },
        onStatus: (msg) => { statusMsg = msg; updateStatusAndButton(); },
        onSegment: (seg) => {
          activeLine = seg.text;
          transcriptHistory.push(seg);
          if (transcriptHistory.length > 80) transcriptHistory.shift();
          updateTranscriptDOM();
        },
        onError: (msg) => {
          statusMsg = msg;
          progressPct = 0;
          showToast(msg, 'warn');
          updateProgressOnly();
          updateStatusAndButton();
        },
      });
    });
    container.querySelector('#tr-local-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        progressPct = 5;
        statusMsg = `Preparando transcrição de ${file.name}...`;
        updateProgressOnly();
        updateStatusAndButton();
        const res = await transcribeLocalFile(file, {
          modelId: selectedModel,
          language: selectedLang,
          onProgress: (p) => { progressPct = p.pct; progressLabel = p.message; updateProgressOnly(); },
          onStatus: (msg) => { statusMsg = msg; updateStatusAndButton(); },
        });
        progressPct = 100;
        if (res.chunks && res.chunks.length) {
          res.chunks.forEach((c) => {
            if (c.text && c.text.trim()) {
              const ts = Array.isArray(c.timestamp) ? `${Math.round(c.timestamp[0] || 0)}s` : '';
              transcriptHistory.push({ text: c.text.trim(), time: ts });
              activeLine = c.text.trim();
            }
          });
        } else if (res.text) {
          activeLine = res.text;
          transcriptHistory.push({ text: res.text, time: file.name });
        }
        if (transcriptHistory.length > 80) transcriptHistory = transcriptHistory.slice(-80);
        updateProgressOnly();
        updateTranscriptDOM();
        showToast('Arquivo transcrito com sucesso!', 'ok');
      } catch (err) {
        statusMsg = `Erro: ${err.message}`;
        progressPct = 0;
        showToast(statusMsg, 'err');
        updateProgressOnly();
        updateStatusAndButton();
      }
    });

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
