// PoliGlota Studio v4.0 — Progress View (7-day XP + Badges + Per-language Stats)
import { state, LANGS, getLangProgress, getLast7DaysXP, getUnlockedBadges } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export function renderProgress(container, lang = 'en') {
  const days = getLast7DaysXP();
  const maxXp = Math.max(20, ...days.map((d) => d.xp));
  const badges = getUnlockedBadges();

  container.innerHTML = `
  <section class="stack">
    ${renderBreadcrumb([
      { label: 'Início', href: '#/' },
      { label: LANGS[lang]?.name || 'Idioma', href: `#/${lang}` },
      { label: 'Progresso', href: `#/${lang}/progress` },
    ])}

    <div class="card">
      <h1 style="margin:0">${icon('insights', 'ms-sm')} Meu Progresso Geral</h1>
      <div class="grid grid-3 mt-3">
        <div class="card-soft">
          <div class="tiny text-soft">XP Acumulado</div>
          <div style="font-size:1.8rem;font-weight:800;color:var(--accent)">${state.xp || 0}</div>
        </div>
        <div class="card-soft">
          <div class="tiny text-soft">Sequência Ativa</div>
          <div style="font-size:1.8rem;font-weight:800;color:var(--warn)">${state.streak || 0} dias</div>
        </div>
        <div class="card-soft">
          <div class="tiny text-soft">Conversas Praticadas</div>
          <div style="font-size:1.8rem;font-weight:800;color:var(--ok)">${Object.keys(state.convDone || {}).length}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <h3 style="margin:0 0 12px">${icon('bar_chart', 'ms-sm')} XP dos últimos 7 dias</h3>
      <div class="xp-chart">
        ${days.map((d) => {
          const pct = Math.max(4, Math.round((d.xp / maxXp) * 100));
          return `<div class="xp-bar-col">
            <div class="tiny text-soft">${d.xp || ''}</div>
            <div class="xp-bar-wrap"><div class="xp-bar" style="height:${pct}%"></div></div>
            <div class="tiny text-soft" style="text-transform:capitalize">${escapeHtml(d.label)}</div>
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="grid grid-2">
      ${Object.values(LANGS).map((lg) => {
        const p = getLangProgress(lg.code, 14);
        const bestExam = state.examBest?.[lg.code];
        return `
        <div class="card stack-sm">
          <div class="row-between">
            <strong>${escapeHtml(lg.name)} (${lg.short})</strong>
            <span class="badge badge-neutral">${p.pct}%</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${p.pct}%;background:${lg.color}"></div></div>
          <div class="tiny text-soft">${p.done}/${p.total} módulos · Melhor simulado: ${bestExam !== undefined ? bestExam + '%' : '—'}</div>
        </div>`;
      }).join('')}
    </div>

    <div class="card">
      <h3 style="margin:0 0 12px">${icon('military_tech', 'ms-sm')} Conquistas</h3>
      <div class="grid grid-3">
        ${badges.map((b) => `
          <div class="card-soft row" style="opacity:${b.ok ? 1 : 0.45}">
            <span class="badge ${b.ok ? 'badge-ok' : 'badge-neutral'}">${icon(b.icon, 'ms-sm')}</span>
            <div>
              <div class="small" style="font-weight:700">${escapeHtml(b.title)}</div>
              <div class="tiny text-soft">${escapeHtml(b.desc)}</div>
            </div>
          </div>`).join('')}
      </div>
    </div>
  </section>`;
}
