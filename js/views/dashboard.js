// PoliGlota Studio v4.0 — Dashboard View
import { state, LANGS, getLangProgress, getLast7DaysXP, getUnlockedBadges, buildUnifiedDeck, getDueCardsCount } from '../state.js';
import { icon, escapeHtml } from '../ui.js';

export function renderDashboard(container, { dueCounts = {} } = {}) {
  const days = getLast7DaysXP();
  const maxXp = Math.max(20, ...days.map((d) => d.xp));
  const badges = getUnlockedBadges();
  const totalConv = Object.keys(state.convDone || {}).length;
  const totalDue = Object.values(dueCounts).reduce((a, b) => a + b, 0);

  container.innerHTML = `
  <section class="stack">
    <div class="card-hero">
      <div class="row-between">
        <div>
          <span class="badge" style="background:rgba(255,255,255,.15);color:#fff">${icon('public', 'ms-sm')} Plataforma Aberta · Offline-First · v4.0</span>
          <h1 style="margin:10px 0 6px;font-size:clamp(1.5rem,3.4vw,2.2rem);line-height:1.15">Aprenda 4 idiomas com voz, escrita, rádios ao vivo e SM-2</h1>
          <p class="small" style="color:rgba(255,255,255,.8);max-width:650px;margin:0">56 módulos com diálogos completos, 3.779 itens no Laboratório (com ordem de traços Hanzi), 4.800 conversas por voz, leituras graduadas clicáveis, simulados de certificação e rádios online em inglês.</p>
        </div>
        <div class="row">
          <a href="#/media" class="btn btn-primary" style="background:#fff;color:#1e1b4b">${icon('radio', 'ms-sm')} Rádios & Mídia</a>
          <a href="#/settings" class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.3)">${icon('settings', 'ms-sm')} Voz & Sotaque</a>
        </div>
      </div>
      <div class="grid grid-4 mt-4">
        <div class="card-soft" style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);color:#fff">
          <div class="tiny" style="opacity:.8">XP Total</div>
          <div style="font-size:1.5rem;font-weight:800">${state.xp || 0}</div>
        </div>
        <div class="card-soft" style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);color:#fff">
          <div class="tiny" style="opacity:.8">Sequência</div>
          <div style="font-size:1.5rem;font-weight:800">${state.streak || 0} dias</div>
        </div>
        <div class="card-soft" style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);color:#fff">
          <div class="tiny" style="opacity:.8">Para revisar hoje (SM-2)</div>
          <div style="font-size:1.5rem;font-weight:800">${totalDue} cards</div>
        </div>
        <div class="card-soft" style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);color:#fff">
          <div class="tiny" style="opacity:.8">Conversas concluídas</div>
          <div style="font-size:1.5rem;font-weight:800">${totalConv} / 4800</div>
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      ${Object.values(LANGS).map((lg) => {
        const p = getLangProgress(lg.code, 14);
        const due = dueCounts[lg.code] ?? 0;
        return `
        <div class="card stack-sm">
          <div class="row-between">
            <div class="row">
              <span class="badge" style="background:${lg.color};color:#fff;font-size:.82rem;padding:5px 10px">${lg.short}</span>
              <div>
                <div style="font-weight:800;font-size:1.1rem">${escapeHtml(lg.name)} <span class="font-native text-soft" style="font-weight:600">· ${escapeHtml(lg.nativeName)}</span></div>
                <div class="tiny text-soft">${p.done}/${p.total} módulos · ${due} cards para revisar hoje</div>
              </div>
            </div>
            <span class="badge badge-neutral">${p.pct}%</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${p.pct}%;background:${lg.color}"></div></div>
          <div class="row">
            <a href="#/${lg.code}" class="btn btn-primary btn-sm" style="background:${lg.color}">${icon('menu_book', 'ms-sm')} Módulos</a>
            <a href="#/${lg.code}/lab" class="btn btn-outline btn-sm">${icon('science', 'ms-sm')} Lab</a>
            <a href="#/${lg.code}/conversation" class="btn btn-outline btn-sm">${icon('mic', 'ms-sm')} Conversar</a>
            <a href="#/${lg.code}/readings" class="btn btn-outline btn-sm">${icon('article', 'ms-sm')} Leituras</a>
            <a href="#/${lg.code}/exams" class="btn btn-outline btn-sm">${icon('workspace_premium', 'ms-sm')} Simulado</a>
          </div>
        </div>`;
      }).join('')}
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="row-between mb-3">
          <h3 style="margin:0">${icon('bar_chart', 'ms-sm')} Consistência (últimos 7 dias)</h3>
          <span class="tiny text-soft">Meta diária: 30 XP</span>
        </div>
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

      <div class="card">
        <div class="row-between mb-3">
          <h3 style="margin:0">${icon('military_tech', 'ms-sm')} Conquistas</h3>
          <span class="tiny text-soft">${badges.filter((b) => b.ok).length}/${badges.length} desbloqueadas</span>
        </div>
        <div class="grid grid-2" style="gap:10px">
          ${badges.map((b) => `
            <div class="card-soft row" style="opacity:${b.ok ? 1 : 0.45};padding:10px">
              <span class="badge ${b.ok ? 'badge-ok' : 'badge-neutral'}">${icon(b.icon, 'ms-sm')}</span>
              <div style="min-width:0">
                <div class="small" style="font-weight:700">${escapeHtml(b.title)}</div>
                <div class="tiny text-soft">${escapeHtml(b.desc)}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </div>
  </section>`;
}

export async function preloadDueCounts() {
  const res = {};
  for (const code of Object.keys(LANGS)) {
    try {
      const deck = await buildUnifiedDeck(code);
      res[code] = getDueCardsCount(code, deck);
    } catch {
      res[code] = 0;
    }
  }
  return res;
}
