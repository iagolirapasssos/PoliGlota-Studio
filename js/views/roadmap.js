// PoliGlota Studio v4.0 — Roadmap A1–C2 View
import { state, saveState, LANGS } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

const STAGES = [
  { level: 'A1', title: 'Base Sonora e Sobrevivência', desc: 'Alfabeto/Escrita no Laboratório + Módulos 1–4 + 20 conversas básicas.', mods: [1, 2, 3, 4] },
  { level: 'A2', title: 'Vida Cotidiana', desc: 'Compras, rotina, passado e saúde (Módulos 5–7) + Leituras A1/A2.', mods: [5, 6, 7] },
  { level: 'B1', title: 'Viagens e Trabalho', desc: 'Aeroporto, reuniões, diálogos completos (Módulos 8–9) + SM-2 diário.', mods: [8, 9] },
  { level: 'B2', title: 'Fluência Intermediária', desc: 'Tecnologia, debates, expressões idiomáticas (Módulos 10–12) + Rádios.', mods: [10, 11, 12] },
  { level: 'C1', title: 'Fala Rápida e Escrita Formal', desc: 'Contrações nativas e coesão acadêmica (Módulos 13–14) + Simulados.', mods: [13, 14] },
  { level: 'C2', title: 'Imersão e Prática Real', desc: 'Podcasts, notícias, comunidades de troca linguística e revisão contínua.', mods: [] },
];

export function renderRoadmap(container, lang) {
  const lg = LANGS[lang];
  container.innerHTML = `
  <section class="stack">
    ${renderBreadcrumb([
      { label: 'Início', href: '#/' },
      { label: lg.name, href: `#/${lang}` },
      { label: 'Trilha A1–C2', href: `#/${lang}/roadmap` },
    ])}
    <div class="card">
      <h1 style="margin:0">${icon('route', 'ms-sm')} Trilha Estruturada A1–C2 — ${escapeHtml(lg.name)}</h1>
      <p class="small text-muted" style="margin:6px 0 0">Marque as metas concluídas. O progresso fica salvo no seu navegador.</p>
    </div>

    <div class="stack-sm">
      ${STAGES.map((st, idx) => {
        const key = `${lang}-stage-${st.level}`;
        const checked = Boolean(state.roadmapChecks?.[key]);
        return `
        <div class="card row-between">
          <div style="flex:1;min-width:220px">
            <div class="row">
              <span class="badge" style="background:${lg.color};color:#fff">${st.level}</span>
              <strong>Etapa ${idx + 1}: ${escapeHtml(st.title)}</strong>
            </div>
            <p class="small text-muted" style="margin:6px 0 8px">${escapeHtml(st.desc)}</p>
            <div class="row">
              ${st.mods.map((m) => `<a href="#/${lang}/m/${m}/vocab" class="chip">M${m}</a>`).join('')}
              ${st.level === 'A1' ? `<a href="#/${lang}/lab" class="chip">Laboratório</a>` : ''}
              ${st.level === 'A2' || st.level === 'B1' ? `<a href="#/${lang}/readings" class="chip">Leituras</a>` : ''}
              ${st.level === 'B2' ? `<a href="#/media" class="chip">Rádios & Mídia</a>` : ''}
              ${st.level === 'C1' ? `<a href="#/${lang}/exams" class="chip">Simulado</a>` : ''}
            </div>
          </div>
          <label class="row small" style="font-weight:700;cursor:pointer">
            <input type="checkbox" class="rm-check" data-key="${key}" ${checked ? 'checked' : ''} style="width:18px;height:18px" />
            Feito
          </label>
        </div>`;
      }).join('')}
    </div>

    <div class="card stack-sm">
      <h3 style="margin:0">${icon('public', 'ms-sm')} Comunidades e Imersão Gratuita</h3>
      <div class="grid grid-3">
        <a href="https://tatoeba.org/" target="_blank" rel="noopener" class="card-soft small"><strong>Tatoeba</strong><div class="tiny text-soft">Banco aberto de frases nativas com áudio.</div></a>
        <a href="https://www.bbc.co.uk/learningenglish" target="_blank" rel="noopener" class="card-soft small"><strong>BBC Learning English</strong><div class="tiny text-soft">Cursos e podcasts gratuitos de qualidade.</div></a>
        <a href="#/media" class="card-soft small"><strong>Rádios ao Vivo</strong><div class="tiny text-soft">Ouça música e notícias direto no PoliGlota.</div></a>
      </div>
    </div>
  </section>`;

  container.querySelectorAll('.rm-check').forEach((chk) => {
    chk.addEventListener('change', () => {
      state.roadmapChecks = state.roadmapChecks || {};
      state.roadmapChecks[chk.dataset.key] = chk.checked;
      saveState();
    });
  });
}
