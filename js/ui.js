// PoliGlota Studio — peças de interface (ícones Material Symbols, janela, lupa, avisos)
import { speakText, speakSlow } from './speech.js';
import { state } from './state.js';

export function icon(name, cls = 'ms-md') {
  return `<span class="ms ${cls}" aria-hidden="true">${name}</span>`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => { el.remove(); }, state.moreTime ? 7000 : 3200);
}

/** Título de página com o caminho de volta. */
export function pageHead({ title, sub = '', back = null, extra = '' }) {
  return `<header class="page-head">
    ${back ? `<a class="icon-btn" href="${back}" aria-label="Voltar">${icon('arrow_back')}</a>` : ''}
    <div class="page-head-text"><h1>${escapeHtml(title)}</h1>${sub ? `<p>${escapeHtml(sub)}</p>` : ''}</div>
    ${extra}
  </header>`;
}

/** Frase no idioma estudado, com romanização e tradução. */
export function phrase(item, lang, { pt = true, size = '' } = {}) {
  return `<div class="phrase ${size}">
    <div class="native" lang="${LANG_TAG[lang]}">${escapeHtml(item.native)}</div>
    ${item.roman ? `<div class="roman">${escapeHtml(item.roman)}</div>` : ''}
    ${pt ? `<div class="pt">${escapeHtml(item.pt)}</div>` : ''}
  </div>`;
}
export const LANG_TAG = { en: 'en', es: 'es', fr: 'fr', zh: 'zh-Hans', ko: 'ko' };

export const speakBtn = (text, label = 'Ouvir', lang = '') =>
  `<button type="button" class="icon-btn speak-btn" data-speak="${escapeHtml(text)}" ${lang ? `data-lang="${lang}"` : ''} aria-label="${label}: ${escapeHtml(text)}">${icon('volume_up')}</button>`;

export function ring(value, goal, label) {
  const pct = Math.min(1, goal ? value / goal : 0);
  const c = 2 * Math.PI * 26;
  return `<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${escapeHtml(label)}">
    <circle cx="32" cy="32" r="26"></circle>
    <circle class="ring-on" cx="32" cy="32" r="26" stroke-dasharray="${(c * pct).toFixed(1)} ${c.toFixed(1)}"></circle>
  </svg>`;
}

export function renderPagination(page, totalPages) {
  if (totalPages <= 1) return '';
  return `<div class="row-between mt-3">
    <button type="button" class="btn btn-outline btn-sm page-prev" ${page <= 1 ? 'disabled' : ''}>${icon('chevron_left', 'ms-sm')} Anterior</button>
    <span class="small text-soft" style="font-weight:700">Página ${page} de ${totalPages}</span>
    <button type="button" class="btn btn-outline btn-sm page-next" ${page >= totalPages ? 'disabled' : ''}>Próxima ${icon('chevron_right', 'ms-sm')}</button>
  </div>`;
}

// Janela: guarda o foco, fecha com Esc e devolve o foco a quem abriu
let lastFocus = null;
function openLayer(ov) {
  lastFocus = document.activeElement;
  ov.classList.add('open');
  document.getElementById('shell')?.setAttribute('inert', '');
  (ov.querySelector('[autofocus]') || ov.querySelector('button, input, select, textarea, a[href]'))?.focus();
}
function closeLayer(ov) {
  if (!ov?.classList.contains('open')) return;
  ov.classList.remove('open');
  document.getElementById('shell')?.removeAttribute('inert');
  if (lastFocus?.isConnected) lastFocus.focus();
}
export function closeAll() { document.querySelectorAll('.overlay.open').forEach(closeLayer); }

let modalCb = null;
export function initModal() {
  const ov = document.getElementById('modal-overlay');
  document.getElementById('modal-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-confirm').addEventListener('click', () => {
    const fn = modalCb;
    if (fn && fn() === false) return;
    closeModal();
  });
  ov.addEventListener('click', (e) => { if (e.target === ov) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
}

export function openModal({ title, desc = '', extraHtml = '', confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false, onConfirm = null }) {
  document.getElementById('modal-title').textContent = title;
  const d = document.getElementById('modal-desc');
  d.textContent = desc;
  d.hidden = !desc;
  document.getElementById('modal-extra').innerHTML = extraHtml;
  const confirm = document.getElementById('modal-confirm');
  confirm.textContent = confirmText;
  confirm.className = `btn ${danger ? 'btn-err' : 'btn-primary'}`;
  const cancel = document.getElementById('modal-cancel');
  cancel.textContent = cancelText;
  cancel.hidden = !cancelText;
  modalCb = onConfirm;
  openLayer(document.getElementById('modal-overlay'));
  return document.getElementById('modal-extra');
}
export function closeModal() {
  closeLayer(document.getElementById('modal-overlay'));
  modalCb = null;
}

// Magnifier (Lupa) Overlay
let magCurrent = { native: '', lang: 'en' };
export function initMagnifier() {
  const ov = document.getElementById('magnifier-overlay');
  const close = document.getElementById('mag-close');
  const range = document.getElementById('mag-zoom-range');
  const label = document.getElementById('mag-zoom-label');
  const nativeEl = document.getElementById('mag-native');
  const slowBtn = document.getElementById('mag-speak-slow');
  const normBtn = document.getElementById('mag-speak-normal');
  if (!ov) return;

  close?.addEventListener('click', () => closeLayer(ov));
  ov.addEventListener('click', (e) => { if (e.target === ov) closeLayer(ov); });
  range?.addEventListener('input', (e) => {
    const v = Number(e.target.value);
    if (label) label.textContent = `${v.toFixed(1)}x`;
    if (nativeEl) nativeEl.style.fontSize = `${v}rem`;
  });
  slowBtn?.addEventListener('click', () => speakSlow(magCurrent.native, magCurrent.lang));
  normBtn?.addEventListener('click', () => speakText(magCurrent.native, magCurrent.lang));
}

export function openMagnifier({ native, roman = '', pt = '', lang = 'en' }) {
  const ov = document.getElementById('magnifier-overlay');
  if (!ov) return;
  magCurrent = { native, lang };
  const nativeEl = document.getElementById('mag-native');
  const romanEl = document.getElementById('mag-roman');
  const ptEl = document.getElementById('mag-pt');
  const wrap = document.getElementById('mag-chars-wrap');
  const charsEl = document.getElementById('mag-chars');
  if (nativeEl) {
    nativeEl.textContent = native || '';
    nativeEl.style.fontSize = `${document.getElementById('mag-zoom-range')?.value || 3.2}rem`;
  }
  if (romanEl) romanEl.textContent = roman || '';
  if (ptEl) ptEl.textContent = pt || '';
  if (wrap && charsEl) {
    const chars = [...String(native || '')].filter((c) => !/\s/.test(c));
    if ((lang === 'zh' || lang === 'ko') && chars.length > 0 && chars.length <= 16) {
      wrap.style.display = 'block';
      charsEl.innerHTML = chars
        .map((c) => `<span class="badge badge-neutral font-native" style="font-size:1.35rem;padding:6px 10px">${escapeHtml(c)}</span>`)
        .join('');
    } else {
      wrap.style.display = 'none';
    }
  }
  if (!ov.classList.contains('open')) openLayer(ov);
}
