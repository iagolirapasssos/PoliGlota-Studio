import { speakText, speakSlow } from './audio.js';
import { LANG_META, getState } from './state.js';

export function icon(name, extraClass = '') {
  return `<span class="ms ${extraClass}" aria-hidden="true">${name}</span>`;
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
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function showToast(message, variant = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  const styles =
    variant === 'success'
      ? 'bg-emerald-600 text-white'
      : variant === 'error'
        ? 'bg-rose-600 text-white'
        : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900';
  const ic =
    variant === 'success' ? 'check_circle' : variant === 'error' ? 'error' : 'info';

  el.className = `pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold ${styles} animate-pop flex items-center gap-2`;
  el.innerHTML = `${icon(ic, 'ms-sm')}<span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

let modalConfirmCallback = null;

export function initModal() {
  const cancelBtn = document.getElementById('modal-cancel');
  const confirmBtn = document.getElementById('modal-confirm');
  const overlay = document.getElementById('modal-overlay');
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      if (modalConfirmCallback) modalConfirmCallback();
    });
  }
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
  }
}

export function openModal({
  title,
  desc,
  extraHtml = '',
  confirmText = 'Confirmar',
  confirmClass = 'bg-indigo-600 hover:bg-indigo-700',
  onConfirm
}) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-desc').textContent = desc;
  document.getElementById('modal-extra').innerHTML = extraHtml;
  const btn = document.getElementById('modal-confirm');
  btn.textContent = confirmText;
  btn.className = `px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${confirmClass}`;
  modalConfirmCallback = onConfirm;
  const overlay = document.getElementById('modal-overlay');
  overlay.classList.remove('hidden');
  overlay.classList.add('flex');
}

export function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay) return;
  overlay.classList.add('hidden');
  overlay.classList.remove('flex');
  modalConfirmCallback = null;
}

// =========================================================================
// MAGNIFIER (LUPA) TOOL
// =========================================================================
let magData = { native: '', roman: '', pt: '', langCode: 'en-US' };

export function initMagnifier() {
  const overlay = document.getElementById('magnifier-overlay');
  const closeBtn = document.getElementById('mag-close');
  const range = document.getElementById('mag-zoom-range');
  const label = document.getElementById('mag-zoom-label');
  const nativeEl = document.getElementById('mag-native');
  const btnSlow = document.getElementById('mag-speak-slow');
  const btnNormal = document.getElementById('mag-speak-normal');

  if (!overlay) return;

  const hide = () => {
    overlay.classList.add('hidden');
    overlay.classList.remove('flex');
  };

  if (closeBtn) closeBtn.addEventListener('click', hide);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) hide();
  });

  if (range && nativeEl && label) {
    range.addEventListener('input', () => {
      const val = Number(range.value);
      nativeEl.style.fontSize = `${val}rem`;
      label.textContent = `${val.toFixed(1)}x`;
    });
  }

  if (btnSlow) {
    btnSlow.addEventListener('click', () => {
      if (magData.native) speakSlow(magData.native, magData.langCode);
    });
  }

  if (btnNormal) {
    btnNormal.addEventListener('click', () => {
      if (magData.native) speakText(magData.native, magData.langCode);
    });
  }
}

export function openMagnifier({ native = '', roman = '', pt = '', langCode = null }) {
  const state = getState();
  const resolvedLang = langCode || LANG_META[state.activeLang]?.speechLang || 'en-US';
  magData = { native, roman, pt, langCode: resolvedLang };

  const overlay = document.getElementById('magnifier-overlay');
  const nativeEl = document.getElementById('mag-native');
  const romanEl = document.getElementById('mag-roman');
  const ptEl = document.getElementById('mag-pt');
  const range = document.getElementById('mag-zoom-range');
  const label = document.getElementById('mag-zoom-label');
  const charsWrap = document.getElementById('mag-chars-wrap');
  const charsEl = document.getElementById('mag-chars');

  if (!overlay || !nativeEl) return;

  nativeEl.textContent = native;
  romanEl.textContent = roman;
  ptEl.textContent = pt;

  const defaultZoom = native.length <= 6 ? 4.2 : native.length <= 16 ? 3.2 : 2.4;
  if (range && label) {
    range.value = String(defaultZoom);
    label.textContent = `${defaultZoom.toFixed(1)}x`;
  }
  nativeEl.style.fontSize = `${defaultZoom}rem`;

  // Show individual character tiles when text contains CJK or Hangul characters
  const chars = Array.from(native).filter(c => c.trim().length > 0 && !'.,!?！？。，、'.includes(c));
  const hasCjkOrHangul = /[\u4e00-\u9fff\uac00-\ud7af]/.test(native);
  if (hasCjkOrHangul && chars.length > 0 && chars.length <= 14) {
    charsWrap.classList.remove('hidden');
    charsEl.innerHTML = chars
      .map(
        ch => `
        <button type="button" data-speak="${escapeHtml(ch)}"
          class="speak-btn font-native w-14 h-14 rounded-2xl bg-slate-100 hover:bg-indigo-100 text-2xl font-extrabold text-slate-900 border border-slate-200 transition flex items-center justify-center" title="Ouvir caractere">
          ${escapeHtml(ch)}
        </button>
      `
      )
      .join('');
  } else {
    charsWrap.classList.add('hidden');
    charsEl.innerHTML = '';
  }

  overlay.classList.remove('hidden');
  overlay.classList.add('flex');
}

export function renderBreadcrumb(items) {
  return `
    <nav class="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 mb-4" aria-label="Navegação estrutural">
      ${items
        .map((item, idx) => {
          const isLast = idx === items.length - 1;
          if (isLast || !item.href) {
            return `<span class="text-slate-900">${escapeHtml(item.label)}</span>`;
          }
          return `
            <a href="${item.href}" class="hover:text-slate-900 transition">${escapeHtml(item.label)}</a>
            ${icon('chevron_right', 'ms-sm text-slate-400')}
          `;
        })
        .join('')}
    </nav>
  `;
}

export function renderPagination(currentPage, totalPages, attrName = 'data-page') {
  if (totalPages <= 1) return '';
  const pages = [];
  for (let i = 1; i <= totalPages; i++) pages.push(i);
  return `
    <div class="flex items-center justify-center gap-1.5 mt-6">
      <button type="button" ${attrName}="${Math.max(1, currentPage - 1)}" ${currentPage === 1 ? 'disabled' : ''}
        class="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition" aria-label="Página anterior">
        ${icon('chevron_left', 'ms-sm')}
      </button>
      ${pages
        .map(
          p => `
        <button type="button" ${attrName}="${p}"
          class="min-w-[36px] h-9 px-2.5 rounded-xl text-xs font-bold border transition ${
            p === currentPage
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }">
          ${p}
        </button>
      `
        )
        .join('')}
      <button type="button" ${attrName}="${Math.min(totalPages, currentPage + 1)}" ${currentPage === totalPages ? 'disabled' : ''}
        class="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition" aria-label="Próxima página">
        ${icon('chevron_right', 'ms-sm')}
      </button>
    </div>
  `;
}
