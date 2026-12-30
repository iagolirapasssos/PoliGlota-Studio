// PoliGlota Studio v4.0 — UI Helpers (Material Symbols, Zero Emojis, Lupa, Modal, Toast)
import { speakText, speakSlow } from './audio.js';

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
  setTimeout(() => { el.remove(); }, 2800);
}

export function renderBreadcrumb(items) {
  return `<nav class="breadcrumb" aria-label="Navegação">${items
    .map((it, idx) =>
      idx === items.length - 1
        ? `<span>${escapeHtml(it.label)}</span>`
        : `<a href="${it.href}">${escapeHtml(it.label)}</a> ${icon('chevron_right', 'ms-sm')}`
    )
    .join(' ')}</nav>`;
}

export function renderPagination(page, totalPages) {
  if (totalPages <= 1) return '';
  return `<div class="row-between mt-3">
    <button type="button" class="btn btn-outline btn-sm page-prev" ${page <= 1 ? 'disabled' : ''}>${icon('chevron_left', 'ms-sm')} Anterior</button>
    <span class="small text-soft" style="font-weight:700">Página ${page} de ${totalPages}</span>
    <button type="button" class="btn btn-outline btn-sm page-next" ${page >= totalPages ? 'disabled' : ''}>Próxima ${icon('chevron_right', 'ms-sm')}</button>
  </div>`;
}

// Generic Modal
let modalCb = null;
export function initModal() {
  const ov = document.getElementById('modal-overlay');
  const cancel = document.getElementById('modal-cancel');
  const confirm = document.getElementById('modal-confirm');
  if (!ov) return;
  cancel?.addEventListener('click', closeModal);
  confirm?.addEventListener('click', () => {
    const fn = modalCb;
    closeModal();
    if (fn) fn();
  });
  ov.addEventListener('click', (e) => { if (e.target === ov) closeModal(); });
}

export function openModal({ title, desc, extraHtml = '', confirmText = 'Confirmar', onConfirm = null }) {
  const ov = document.getElementById('modal-overlay');
  if (!ov) return;
  document.getElementById('modal-title').textContent = title || '';
  document.getElementById('modal-desc').textContent = desc || '';
  document.getElementById('modal-extra').innerHTML = extraHtml;
  const confirm = document.getElementById('modal-confirm');
  confirm.textContent = confirmText;
  modalCb = onConfirm;
  ov.classList.add('open');
}

export function closeModal() {
  document.getElementById('modal-overlay')?.classList.remove('open');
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

  close?.addEventListener('click', () => ov.classList.remove('open'));
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.classList.remove('open'); });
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
  ov.classList.add('open');
}
