// PoliGlota Studio v4.0 — Voice Conversation Practice (4,800 convs + Word Diff + Filters + Challenge Mode)
import { state, saveState, LANGS, getActiveVoiceLang, recordConversation } from '../state.js';
import { playSfx } from '../audio.js';
import { icon, escapeHtml, renderBreadcrumb, showToast } from '../ui.js';

function normalizeWords(txt) {
  return String(txt || '')
    .toLowerCase()
    .replace(/[.,!?;:"'()，。！？、]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function computeWordDiff(target, spoken) {
  const tWords = normalizeWords(target);
  const sSet = new Set(normalizeWords(spoken));
  if (!tWords.length) return { score: 0, html: '' };
  let hit = 0;
  const html = tWords
    .map((w) => {
      if (sSet.has(w)) {
        hit++;
        return `<span class="diff-ok">${escapeHtml(w)}</span>`;
      }
      return `<span class="diff-miss">${escapeHtml(w)}</span>`;
    })
    .join(' ');
  return { score: Math.round((hit / tWords.length) * 100), html };
}

export function renderConversation(container, lang, convBank = {}) {
  const lg = LANGS[lang];
  const scenarioKeys = Object.keys(convBank);
  if (!scenarioKeys.length) {
    container.innerHTML = `<div class="card">Banco de conversação vazio.</div>`;
    return;
  }

  const last = state.convLast?.[lang] || {};
  let activeScenario = convBank[last.scenario] ? last.scenario : scenarioKeys[0];
  let filter = 'all'; // all | done | pending
  let hideHint = false;
  let currentIdx = Math.max(0, Number(last.index) || 0);
  let lastResult = null;
  let recognizing = false;
  let recognition = null;

  function saveLast() {
    state.convLast = state.convLast || {};
    state.convLast[lang] = { scenario: activeScenario, index: currentIdx };
    saveState();
  }

  function getFilteredList() {
    const items = convBank[activeScenario]?.items || [];
    if (filter === 'done') return items.filter((it) => state.convDone?.[it.id]);
    if (filter === 'pending') return items.filter((it) => !state.convDone?.[it.id]);
    return items;
  }

  function startSpeech(targetItem) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('Seu navegador não suporta reconhecimento de voz. Use o campo de digitação.', 'warn');
      return;
    }
    if (recognizing && recognition) {
      recognition.stop();
      return;
    }
    recognition = new SR();
    recognition.lang = getActiveVoiceLang(lang);
    recognition.interimResults = false;
    recognizing = true;
    render();
    recognition.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript || '';
      const diff = computeWordDiff(targetItem.target, spoken);
      lastResult = { spoken, ...diff };
      recordConversation(lang, targetItem.id, diff.score);
      playSfx(diff.score >= 70 ? 'ok' : 'err');
      recognizing = false;
      render();
    };
    recognition.onerror = () => {
      recognizing = false;
      showToast('Não foi possível captar o áudio. Tente novamente.', 'warn');
      render();
    };
    recognition.onend = () => {
      recognizing = false;
      render();
    };
    recognition.start();
  }

  function render() {
    const list = getFilteredList();
    const totalInScenario = (convBank[activeScenario]?.items || []).length;
    const doneInScenario = (convBank[activeScenario]?.items || []).filter((it) => state.convDone?.[it.id]).length;
    if (currentIdx >= list.length) currentIdx = 0;
    const item = list[currentIdx];

    container.innerHTML = `
    <section class="stack">
      ${renderBreadcrumb([
        { label: 'Início', href: '#/' },
        { label: lg.name, href: `#/${lang}` },
        { label: 'Conversar por Voz', href: `#/${lang}/conversation` },
      ])}

      <div class="card stack-sm">
        <div class="row-between">
          <div>
            <h1 style="margin:0">${icon('mic', 'ms-sm')} Conversação por Voz — ${escapeHtml(lg.name)}</h1>
            <p class="small text-muted" style="margin:4px 0 0">10 cenários × 120 variações = 1.200 conversas com feedback palavra por palavra.</p>
          </div>
          <span class="badge badge-ok">${doneInScenario}/${totalInScenario} concluídas</span>
        </div>

        <div class="row mt-2">
          ${scenarioKeys.map((k) => {
            const m = convBank[k].meta;
            return `<button type="button" class="chip sc-btn ${k === activeScenario ? 'active' : ''}" data-sc="${k}">${icon(m.icon, 'ms-sm')} ${escapeHtml(m.title)}</button>`;
          }).join('')}
        </div>

        <div class="row-between mt-2">
          <div class="row">
            <button type="button" class="chip f-btn ${filter === 'all' ? 'active' : ''}" data-f="all">Todas</button>
            <button type="button" class="chip f-btn ${filter === 'pending' ? 'active' : ''}" data-f="pending">Pendentes</button>
            <button type="button" class="chip f-btn ${filter === 'done' ? 'active' : ''}" data-f="done">Concluídas</button>
            <button type="button" id="toggle-hint" class="chip ${hideHint ? 'active' : ''}">${icon(hideHint ? 'visibility_off' : 'visibility', 'ms-sm')} ${hideHint ? 'Desafio (Dica oculta)' : 'Mostrar dica'}</button>
          </div>
          <div class="row">
            <span class="tiny text-soft">Ir para #</span>
            <input id="jump-num" type="number" min="1" max="${list.length || 1}" value="${currentIdx + 1}" class="input" style="width:76px;padding:6px 8px" />
            <button type="button" id="jump-go" class="btn btn-outline btn-sm">Ir</button>
          </div>
        </div>
      </div>

      ${item ? `
      <div class="card stack-sm">
        <div class="row-between">
          <span class="badge" style="background:${lg.color};color:#fff">Conversa #${item.num} de ${totalInScenario}</span>
          ${state.convDone?.[item.id] ? `<span class="badge badge-ok">${icon('check_circle', 'ms-sm')} Melhor: ${state.convBest?.[item.id] || 0}%</span>` : '<span class="badge badge-neutral">Pendente</span>'}
        </div>

        <div class="word-display-lg font-native" style="font-weight:800;margin-top:6px">
          ${hideHint ? '•••••••••••• (Ouça e repita sem ler!)' : escapeHtml(item.target)}
        </div>
        ${!hideHint ? `<div class="small text-soft">${escapeHtml(item.pt)}</div>` : ''}

        <div class="row mt-2">
          <button type="button" class="btn btn-primary speak-btn" data-speak="${escapeHtml(item.target)}">${icon('volume_up', 'ms-sm')} Ouvir normal</button>
          <button type="button" class="btn btn-warn slow-btn" data-slow="${escapeHtml(item.target)}">${icon('slow_motion_video', 'ms-sm')} Ler devagar</button>
          <button type="button" class="btn btn-outline mag-btn" data-mag-native="${escapeHtml(item.target)}" data-mag-roman="${escapeHtml(item.roman || '')}" data-mag-pt="${escapeHtml(item.pt)}">${icon('zoom_in', 'ms-sm')} Lupa</button>
          <button type="button" id="mic-btn" class="btn ${recognizing ? 'btn-ok' : 'btn-primary'}" style="${recognizing ? '' : 'background:#e11d48'}">
            ${icon(recognizing ? 'graphic_eq' : 'mic', 'ms-sm')} ${recognizing ? 'Ouvindo...' : 'Falar agora'}
          </button>
        </div>

        <form id="manual-conv-form" class="row mt-2">
          <input id="manual-conv-input" class="input" style="flex:1;min-width:200px" placeholder="Ou digite o que ouviu para testar a comparação..." />
          <button type="submit" class="btn btn-outline btn-sm">Avaliar</button>
        </form>

        ${lastResult ? `
        <div class="card-soft stack-sm mt-2">
          <div class="row-between">
            <strong>Feedback palavra por palavra</strong>
            <span class="badge ${lastResult.score >= 70 ? 'badge-ok' : 'badge-warn'}">${lastResult.score}% de acerto</span>
          </div>
          <div class="small">${lastResult.html}</div>
          <div class="tiny text-soft">Você disse: "${escapeHtml(lastResult.spoken)}"</div>
        </div>` : ''}

        <div class="row-between mt-3">
          <button type="button" id="conv-prev" class="btn btn-outline btn-sm" ${currentIdx <= 0 ? 'disabled' : ''}>${icon('chevron_left', 'ms-sm')} Anterior</button>
          <button type="button" id="conv-next" class="btn btn-primary btn-sm" ${currentIdx >= list.length - 1 ? 'disabled' : ''}>Próxima ${icon('chevron_right', 'ms-sm')}</button>
        </div>
      </div>` : `<div class="card small text-soft">Nenhuma conversa encontrada com esse filtro.</div>`}
    </section>`;

    container.querySelectorAll('.sc-btn').forEach((b) => b.addEventListener('click', () => {
      activeScenario = b.dataset.sc;
      currentIdx = 0;
      lastResult = null;
      saveLast();
      render();
    }));
    container.querySelectorAll('.f-btn').forEach((b) => b.addEventListener('click', () => {
      filter = b.dataset.f;
      currentIdx = 0;
      lastResult = null;
      render();
    }));
    container.querySelector('#toggle-hint')?.addEventListener('click', () => { hideHint = !hideHint; render(); });
    container.querySelector('#jump-go')?.addEventListener('click', () => {
      const n = Number(container.querySelector('#jump-num').value) || 1;
      currentIdx = Math.max(0, Math.min(list.length - 1, n - 1));
      lastResult = null;
      saveLast();
      render();
    });
    container.querySelector('#conv-prev')?.addEventListener('click', () => { if (currentIdx > 0) { currentIdx--; lastResult = null; saveLast(); render(); } });
    container.querySelector('#conv-next')?.addEventListener('click', () => { if (currentIdx < list.length - 1) { currentIdx++; lastResult = null; saveLast(); render(); } });
    container.querySelector('#mic-btn')?.addEventListener('click', () => startSpeech(item));
    container.querySelector('#manual-conv-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = container.querySelector('#manual-conv-input').value;
      const diff = computeWordDiff(item.target, val);
      lastResult = { spoken: val, ...diff };
      recordConversation(lang, item.id, diff.score);
      playSfx(diff.score >= 70 ? 'ok' : 'err');
      render();
    });
  }

  render();
}
