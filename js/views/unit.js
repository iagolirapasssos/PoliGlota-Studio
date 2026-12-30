// PoliGlota Studio v4.0 — Unit (Module) View
import { LANGS, isModuleDone, toggleModuleDone } from '../state.js';
import { speakDialogue, stopSpeaking } from '../audio.js';
import { icon, escapeHtml, renderBreadcrumb, showToast } from '../ui.js';

export function renderUnit(container, lang, langData, num, tab = 'vocab') {
  const lg = LANGS[lang];
  const mod = langData.modules.find((m) => m.num === num) || langData.modules[0];
  const done = isModuleDone(lang, mod.num);
  const tabs = [
    { id: 'vocab', label: 'Vocabulário', ic: 'translate' },
    { id: 'dialogue', label: 'Diálogo Completo', ic: 'forum' },
    { id: 'grammar', label: 'Gramática', ic: 'menu_book' },
  ];
  if (mod.writingNote) tabs.push({ id: 'writing', label: 'Escrita', ic: 'edit_note' });

  let body = '';
  if (tab === 'dialogue') {
    body = `
    <div class="card stack-sm">
      <div class="row-between">
        <h3 style="margin:0">${icon('forum', 'ms-sm')} Diálogo do Módulo (${mod.dialogue.length} falas)</h3>
        <div class="row">
          <button type="button" class="btn btn-primary btn-sm" id="play-all-dialogue">${icon('play_arrow', 'ms-sm')} Ouvir tudo</button>
          <button type="button" class="btn btn-outline btn-sm" id="stop-dialogue">${icon('stop', 'ms-sm')} Parar</button>
        </div>
      </div>
      ${mod.dialogue.map((line, i) => `
        <div class="card-soft row-between dial-line" data-idx="${i}">
          <div style="flex:1;min-width:200px">
            <div class="tiny text-accent" style="font-weight:800">${escapeHtml(line.speaker)}</div>
            <div class="dialogue-display font-native" style="font-weight:700">${escapeHtml(line.native)}</div>
            ${line.roman ? `<div class="small text-soft">${escapeHtml(line.roman)}</div>` : ''}
            <div class="small text-muted mt-1">${escapeHtml(line.pt)}</div>
          </div>
          <div class="row">
            <button type="button" class="btn btn-outline btn-sm btn-icon speak-btn" data-speak="${escapeHtml(line.native)}" title="Ouvir">${icon('volume_up', 'ms-sm')}</button>
            <button type="button" class="btn btn-warn btn-sm btn-icon slow-btn" data-slow="${escapeHtml(line.native)}" title="Ler devagar">${icon('slow_motion_video', 'ms-sm')}</button>
            <button type="button" class="btn btn-outline btn-sm btn-icon mag-btn" data-mag-native="${escapeHtml(line.native)}" data-mag-roman="${escapeHtml(line.roman || '')}" data-mag-pt="${escapeHtml(line.pt)}" title="Lupa">${icon('zoom_in', 'ms-sm')}</button>
          </div>
        </div>`).join('')}
    </div>`;
  } else if (tab === 'grammar') {
    body = `
    <div class="card stack-sm">
      <h3 style="margin:0">${icon('menu_book', 'ms-sm')} Nota Gramatical</h3>
      <p style="line-height:1.65;margin:0">${escapeHtml(mod.grammar)}</p>
      <div class="divider"></div>
      <div class="small text-soft">Dica: use os botões <strong>Ler devagar</strong> e <strong>Lupa</strong> nas expressões para internalizar som e escrita.</div>
    </div>`;
  } else if (tab === 'writing') {
    body = `
    <div class="card stack-sm">
      <h3 style="margin:0">${icon('edit_note', 'ms-sm')} Guia de Escrita Avançada</h3>
      <p style="line-height:1.65;margin:0">${escapeHtml(mod.writingNote || 'Pratique escrevendo 3 frases usando as expressões deste módulo.')}</p>
      <textarea class="input" rows="5" placeholder="Escreva aqui sua prática neste idioma..."></textarea>
    </div>`;
  } else {
    body = `
    <div class="grid grid-2">
      ${mod.expressions.map((ex) => `
        <div class="card stack-sm">
          <div class="word-display font-native" style="font-weight:800">${escapeHtml(ex.native)}</div>
          ${ex.roman ? `<div class="small" style="color:${lg.color};font-weight:700">${escapeHtml(ex.roman)}</div>` : ''}
          <div class="small text-muted">${escapeHtml(ex.pt)}</div>
          ${ex.exNative ? `<div class="card-soft small"><strong>Ex.:</strong> <span class="font-native">${escapeHtml(ex.exNative)}</span><div class="tiny text-soft mt-1">${escapeHtml(ex.exPt)}</div></div>` : ''}
          <div class="row mt-1">
            <button type="button" class="btn btn-primary btn-sm speak-btn" data-speak="${escapeHtml(ex.native)}">${icon('volume_up', 'ms-sm')} Ouvir</button>
            <button type="button" class="btn btn-warn btn-sm slow-btn" data-slow="${escapeHtml(ex.native)}">${icon('slow_motion_video', 'ms-sm')} Devagar</button>
            <button type="button" class="btn btn-outline btn-sm mag-btn" data-mag-native="${escapeHtml(ex.native)}" data-mag-roman="${escapeHtml(ex.roman || '')}" data-mag-pt="${escapeHtml(ex.pt)}">${icon('zoom_in', 'ms-sm')} Lupa</button>
          </div>
        </div>`).join('')}
    </div>`;
  }

  container.innerHTML = `
  <section class="stack">
    ${renderBreadcrumb([
      { label: 'Início', href: '#/' },
      { label: lg.name, href: `#/${lang}` },
      { label: `M${mod.num}: ${mod.title}`, href: `#/${lang}/m/${mod.num}/vocab` },
    ])}

    <div class="card">
      <div class="row-between">
        <div>
          <div class="row">
            <span class="badge" style="background:${lg.color};color:#fff">Módulo ${mod.num} · ${escapeHtml(mod.level)}</span>
            ${done ? `<span class="badge badge-ok">${icon('check_circle', 'ms-sm')} Concluído</span>` : ''}
          </div>
          <h1 style="margin:8px 0 0">${escapeHtml(mod.title)}</h1>
        </div>
        <button type="button" id="toggle-mod-done" class="btn ${done ? 'btn-ok' : 'btn-primary'}">
          ${icon(done ? 'check' : 'task_alt', 'ms-sm')} ${done ? 'Concluído' : 'Marcar como concluído'}
        </button>
      </div>
      <div class="row mt-3">
        ${tabs.map((t) => `<a href="#/${lang}/m/${mod.num}/${t.id}" class="chip ${tab === t.id ? 'active' : ''}">${icon(t.ic, 'ms-sm')} ${t.label}</a>`).join('')}
      </div>
    </div>

    ${body}

    <div class="row-between">
      ${mod.num > 1 ? `<a href="#/${lang}/m/${mod.num - 1}/vocab" class="btn btn-outline">${icon('chevron_left', 'ms-sm')} Módulo ${mod.num - 1}</a>` : '<span></span>'}
      ${mod.num < langData.modules.length ? `<a href="#/${lang}/m/${mod.num + 1}/vocab" class="btn btn-primary">Módulo ${mod.num + 1} ${icon('chevron_right', 'ms-sm')}</a>` : `<a href="#/${lang}/lab" class="btn btn-primary">Ir ao Laboratório ${icon('chevron_right', 'ms-sm')}</a>`}
    </div>
  </section>`;

  container.querySelector('#toggle-mod-done')?.addEventListener('click', () => {
    const nowDone = toggleModuleDone(lang, mod.num);
    showToast(nowDone ? 'Módulo concluído! +30 XP' : 'Módulo desmarcado.', nowDone ? 'ok' : 'info');
    renderUnit(container, lang, langData, mod.num, tab);
  });

  container.querySelector('#play-all-dialogue')?.addEventListener('click', () => {
    speakDialogue(mod.dialogue, lang, (idx) => {
      container.querySelectorAll('.dial-line').forEach((el) => {
        el.style.borderColor = Number(el.dataset.idx) === idx ? lg.color : '';
      });
    });
  });
  container.querySelector('#stop-dialogue')?.addEventListener('click', () => stopSpeaking());
}
