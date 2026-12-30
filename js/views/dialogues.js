// PoliGlota Studio v4.0 — Dialogues Library View
import { LANGS } from '../state.js';
import { speakDialogue, stopSpeaking } from '../audio.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export function renderDialogues(container, lang, langData) {
  const lg = LANGS[lang];
  const all = [
    ...(langData.dialogues || []),
    ...langData.modules.map((m) => ({
      id: `m-${m.num}`,
      level: m.level,
      title: `M${m.num} · ${m.title}`,
      lines: m.dialogue,
    })),
  ];

  container.innerHTML = `
  <section class="stack">
    ${renderBreadcrumb([
      { label: 'Início', href: '#/' },
      { label: lg.name, href: `#/${lang}` },
      { label: 'Diálogos', href: `#/${lang}/dialogues` },
    ])}
    <div class="card row-between">
      <div>
        <h1 style="margin:0">${icon('forum', 'ms-sm')} Biblioteca de Diálogos — ${escapeHtml(lg.name)}</h1>
        <p class="small text-muted" style="margin:4px 0 0">${all.length} diálogos completos com leitura normal, lenta e Lupa.</p>
      </div>
      <button type="button" class="btn btn-outline btn-sm" id="stop-all-d">${icon('stop', 'ms-sm')} Parar áudio</button>
    </div>

    <div class="stack">
      ${all.map((d, di) => `
        <div class="card stack-sm">
          <div class="row-between">
            <div class="row">
              <span class="badge" style="background:${lg.color};color:#fff">${escapeHtml(d.level)}</span>
              <strong>${escapeHtml(d.title)}</strong>
            </div>
            <button type="button" class="btn btn-primary btn-sm play-dial-btn" data-di="${di}">${icon('play_arrow', 'ms-sm')} Ouvir diálogo</button>
          </div>
          ${d.lines.map((l) => `
            <div class="card-soft row-between">
              <div style="flex:1;min-width:180px">
                <span class="tiny text-accent" style="font-weight:800">${escapeHtml(l.speaker)}</span>
                <div class="dialogue-display font-native" style="font-weight:600">${escapeHtml(l.native)}</div>
                <div class="small text-muted">${escapeHtml(l.pt)}</div>
              </div>
              <div class="row">
                <button type="button" class="btn btn-outline btn-sm btn-icon speak-btn" data-speak="${escapeHtml(l.native)}">${icon('volume_up', 'ms-sm')}</button>
                <button type="button" class="btn btn-warn btn-sm btn-icon slow-btn" data-slow="${escapeHtml(l.native)}">${icon('slow_motion_video', 'ms-sm')}</button>
                <button type="button" class="btn btn-outline btn-sm btn-icon mag-btn" data-mag-native="${escapeHtml(l.native)}" data-mag-roman="${escapeHtml(l.roman || '')}" data-mag-pt="${escapeHtml(l.pt)}">${icon('zoom_in', 'ms-sm')}</button>
              </div>
            </div>`).join('')}
        </div>`).join('')}
    </div>
  </section>`;

  container.querySelector('#stop-all-d')?.addEventListener('click', stopSpeaking);
  container.querySelectorAll('.play-dial-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = all[Number(btn.dataset.di)];
      if (d) speakDialogue(d.lines, lang);
    });
  });
}
