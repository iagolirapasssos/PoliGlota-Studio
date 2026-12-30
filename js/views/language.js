// PoliGlota Studio v4.0 — Language Overview View
import { LANGS, isModuleDone, getLangProgress } from '../state.js';
import { icon, escapeHtml, renderBreadcrumb } from '../ui.js';

export function renderLanguage(container, lang, langData) {
  const lg = LANGS[lang];
  const p = getLangProgress(lang, langData.modules.length);

  container.innerHTML = `
  <section class="stack">
    ${renderBreadcrumb([{ label: 'Início', href: '#/' }, { label: lg.name, href: `#/${lang}` }])}

    <div class="card">
      <div class="row-between">
        <div>
          <span class="badge" style="background:${lg.color};color:#fff">${lg.short} · ${escapeHtml(langData.nativeName)}</span>
          <h1 style="margin:8px 0 4px">${escapeHtml(lg.name)}</h1>
          <p class="small text-muted" style="margin:0">${escapeHtml(langData.scriptNote || '')}</p>
        </div>
        <div class="text-center">
          <div style="font-size:1.8rem;font-weight:800;color:${lg.color}">${p.pct}%</div>
          <div class="tiny text-soft">${p.done}/${p.total} módulos</div>
        </div>
      </div>
      <div class="progress-track mt-3"><div class="progress-fill" style="width:${p.pct}%;background:${lg.color}"></div></div>
      <div class="row mt-3">
        <a href="#/${lang}/roadmap" class="btn btn-outline btn-sm">${icon('route', 'ms-sm')} Trilha A1–C2</a>
        <a href="#/${lang}/lab" class="btn btn-outline btn-sm">${icon('science', 'ms-sm')} Laboratório</a>
        <a href="#/${lang}/conversation" class="btn btn-outline btn-sm">${icon('mic', 'ms-sm')} Conversar (1.200)</a>
        <a href="#/${lang}/dialogues" class="btn btn-outline btn-sm">${icon('forum', 'ms-sm')} Diálogos</a>
        <a href="#/${lang}/readings" class="btn btn-outline btn-sm">${icon('article', 'ms-sm')} Leituras & Cognatos</a>
        <a href="#/${lang}/flashcards" class="btn btn-outline btn-sm">${icon('style', 'ms-sm')} Flashcards SM-2</a>
        <a href="#/${lang}/quiz" class="btn btn-outline btn-sm">${icon('quiz', 'ms-sm')} Quiz Arena</a>
        <a href="#/${lang}/exams" class="btn btn-outline btn-sm">${icon('workspace_premium', 'ms-sm')} Simulados</a>
        <a href="#/${lang}/dictionary" class="btn btn-outline btn-sm">${icon('translate', 'ms-sm')} Dicionário</a>
      </div>
    </div>

    <div class="grid grid-2">
      ${langData.modules.map((m) => {
        const done = isModuleDone(lang, m.num);
        return `
        <a href="#/${lang}/m/${m.num}/vocab" class="card stack-sm" style="transition:border-color .15s">
          <div class="row-between">
            <div class="row">
              <span class="badge" style="background:${done ? 'var(--ok-soft)' : 'var(--accent-soft)'};color:${done ? 'var(--ok)' : 'var(--accent)'}">
                ${icon(done ? 'check_circle' : m.icon, 'ms-sm')} M${m.num}
              </span>
              <span class="badge badge-neutral">${escapeHtml(m.level)}</span>
            </div>
            <span class="tiny text-soft">${m.expressions.length} expr. · ${m.dialogue.length} falas</span>
          </div>
          <div style="font-weight:800;font-size:1.02rem">${escapeHtml(m.title)}</div>
          <div class="small text-soft" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${escapeHtml(m.grammar)}</div>
        </a>`;
      }).join('')}
    </div>
  </section>`;
}
