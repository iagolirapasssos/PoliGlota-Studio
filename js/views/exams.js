// PoliGlota Studio v4.0 — Certification Mock Exams (IELTS/TOEFL, HSK, TOPIK, DELF)
import { state, saveState, LANGS, addXP } from '../state.js';
import { playSfx } from '../audio.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export function renderExams(container, lang, examData) {
  const lg = LANGS[lang];
  const qs = examData?.questions || [];
  let idx = 0;
  let score = 0;
  let chosen = null;
  let finished = false;

  function render() {
    if (!qs.length) {
      container.innerHTML = `<div class="card">Simulado indisponível.</div>`;
      return;
    }
    const q = qs[idx];
    const best = state.examBest?.[lang];

    container.innerHTML = `
    <section class="stack">
      ${renderBreadcrumb([
        { label: 'Início', href: '#/' },
        { label: lg.name, href: `#/${lang}` },
        { label: 'Simulados', href: `#/${lang}/exams` },
      ])}

      <div class="card row-between">
        <div>
          <h1 style="margin:0">${icon('workspace_premium', 'ms-sm')} ${escapeHtml(examData.name)}</h1>
          <p class="small text-muted" style="margin:4px 0 0">${qs.length} questões estilo certificação oficial com explicações comentadas.</p>
        </div>
        ${best !== undefined ? `<span class="badge badge-ok">Recorde: ${best}%</span>` : ''}
      </div>

      ${finished ? `
      <div class="card text-center stack-sm">
        <h2 style="margin:0">Resultado Final: ${Math.round((score / qs.length) * 100)}%</h2>
        <p class="small text-muted">Você acertou ${score} de ${qs.length} questões.</p>
        <div class="row" style="justify-content:center">
          <button type="button" id="retry-exam" class="btn btn-primary">${icon('refresh', 'ms-sm')} Refazer simulado</button>
          <a href="#/${lang}" class="btn btn-outline">Voltar ao idioma</a>
        </div>
      </div>` : `
      <div class="card stack-sm">
        <div class="row-between">
          <span class="badge" style="background:${lg.color};color:#fff">${escapeHtml(q.level)}</span>
          <span class="small text-soft">Questão ${idx + 1} de ${qs.length}</span>
        </div>
        <h3 style="margin:6px 0">${escapeHtml(q.q)}</h3>
        <div class="stack-sm">
          ${q.opts.map((o, oi) => {
            let style = '';
            if (chosen !== null) {
              if (oi === q.ans) style = 'border-color:var(--ok);background:var(--ok-soft);';
              else if (oi === chosen) style = 'border-color:var(--err);background:var(--err-soft);';
            }
            return `<button type="button" class="btn btn-outline ex-opt" data-oi="${oi}" style="justify-content:flex-start;text-align:left;${style}">${escapeHtml(o)}</button>`;
          }).join('')}
        </div>
        ${chosen !== null ? `
        <div class="card-soft mt-2">
          <strong style="color:${chosen === q.ans ? 'var(--ok)' : 'var(--err)'}">${chosen === q.ans ? 'Correto!' : 'Incorreto'}</strong>
          <p class="small text-muted" style="margin:4px 0 8px">${escapeHtml(q.exp)}</p>
          <button type="button" id="next-ex" class="btn btn-primary btn-sm">${idx === qs.length - 1 ? 'Ver resultado' : 'Próxima questão'} ${icon('chevron_right', 'ms-sm')}</button>
        </div>` : ''}
      </div>`}
    </section>`;

    container.querySelectorAll('.ex-opt').forEach((b) => b.addEventListener('click', () => {
      if (chosen !== null) return;
      chosen = Number(b.dataset.oi);
      const ok = chosen === q.ans;
      if (ok) score++;
      playSfx(ok ? 'ok' : 'err');
      render();
    }));
    container.querySelector('#next-ex')?.addEventListener('click', () => {
      if (idx === qs.length - 1) {
        finished = true;
        const pct = Math.round((score / qs.length) * 100);
        state.examBest = state.examBest || {};
        if (!state.examBest[lang] || pct > state.examBest[lang]) state.examBest[lang] = pct;
        addXP(25);
        saveState();
      } else {
        idx++;
        chosen = null;
      }
      render();
    });
    container.querySelector('#retry-exam')?.addEventListener('click', () => {
      idx = 0; score = 0; chosen = null; finished = false; render();
    });
  }

  render();
}
