// =========================================================================
// ui_confirm_modal.js — Modul Modal Konfirmasi Aksi & Form (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

const _DEFAULT_CONFIRM_OK_HTML = 'Konfirmasi <span class="text-[10px] opacity-85 font-mono">[Enter]</span>';

function _applyConfirmBtnStyle(okBtn, variant, okText) {
  if (!okBtn) return;
  if (variant === 'danger') {
    okBtn.className = 'flex-1 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white';
  } else if (variant === 'warning') {
    okBtn.className = 'flex-1 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white';
  } else {
    okBtn.className = 'flex-1 py-2 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white';
  }
  if (okText) {
    okBtn.innerHTML = '';
    okBtn.appendChild(document.createTextNode(String(okText) + ' '));
    const sp = document.createElement('span');
    sp.className = 'text-[10px] opacity-85 font-mono';
    sp.textContent = '[Enter]';
    okBtn.appendChild(sp);
  } else {
    okBtn.innerHTML = _DEFAULT_CONFIRM_OK_HTML;
  }
}

function requestConfirmAction(title, message, onConfirm, variant = 'primary') {
  pendingConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
  document.getElementById('action-confirm-title').textContent = title || 'Konfirmasi';
  document.getElementById('action-confirm-message').textContent = message || 'Apakah Anda yakin ingin melanjutkan tindakan ini?';
  const wrap = document.getElementById('action-confirm-input-wrap');
  const inp = document.getElementById('action-confirm-input');
  if (wrap) wrap.classList.add('hidden');
  if (inp) inp.value = '';
  const okBtn = document.getElementById('action-confirm-ok');
  _applyConfirmBtnStyle(okBtn, variant, '');
  const _cm = document.getElementById('action-confirm-modal');
  _cm.style.zIndex = '10050';
  _cm.classList.remove('hidden');
  setTimeout(() => {
    const btn = document.getElementById('action-confirm-ok');
    if (btn) btn.focus();
  }, 15);
}

function requestPromptAction(title, message, options, onConfirm) {
  const opts = (options && typeof options === 'object') ? options : {};
  const wrap = document.getElementById('action-confirm-input-wrap');
  const lbl = document.getElementById('action-confirm-input-label');
  const inp = document.getElementById('action-confirm-input');
  const modal = document.getElementById('action-confirm-modal');
  if (!modal || !wrap || !inp) {
    const val = window.prompt(String(message || ''), String(opts.defaultValue || ''));
    if (val !== null && typeof onConfirm === 'function') onConfirm(val);
    return;
  }
  document.getElementById('action-confirm-title').textContent = title || 'Konfirmasi';
  document.getElementById('action-confirm-message').textContent = message || '';
  if (lbl) lbl.textContent = opts.label || 'Keterangan:';
  inp.placeholder = opts.placeholder || '';
  inp.value = opts.defaultValue !== undefined ? String(opts.defaultValue) : '';
  wrap.classList.remove('hidden');
  _applyConfirmBtnStyle(document.getElementById('action-confirm-ok'), opts.variant || 'primary', opts.okText || '');
  pendingConfirmCallback = typeof onConfirm === 'function'
    ? () => onConfirm(inp.value)
    : null;
  modal.style.zIndex = '10050';
  modal.classList.remove('hidden');
  setTimeout(() => {
    try { inp.focus(); inp.select(); } catch (_) {}
  }, 15);
}
window.requestPromptAction = requestPromptAction;

function closeActionConfirmModal() {
  pendingConfirmCallback = null;
  const modal = document.getElementById('action-confirm-modal');
  if (modal) modal.classList.add('hidden');
  const wrap = document.getElementById('action-confirm-input-wrap');
  if (wrap) wrap.classList.add('hidden');
  const okBtn = document.getElementById('action-confirm-ok');
  if (okBtn) okBtn.innerHTML = _DEFAULT_CONFIRM_OK_HTML;
}

function executeActionConfirmModal() {
  const fn = pendingConfirmCallback;
  closeActionConfirmModal();
  if (fn) fn();
}

function bindFormWithConfirmation(formId, title, getMessageFn, handlerFn, variant = 'primary') {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;
    const msg = typeof getMessageFn === 'function' ? getMessageFn() : 'Simpan perubahan data ini?';
    requestConfirmAction(title, msg, () => handlerFn(e), variant);
  });
}

const STORAGE_KEY = 'pos_apotek_kasirku_v25';

const ICON_DETAIL = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>`;
const ICON_PDF = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`;
const ICON_EDIT = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>`;
const ICON_DELETE = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>`;
const ICON_RECEIPT = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`;
const ICON_DOCX = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 11v6m0 0l-2-2m2 2l2-2"/></svg>`;
const ICON_INVOICE_PHOTO = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>`;
const ICON_RECEIVE = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/></svg>`;

function iconActionBtn(title, colorClass, onClickExpr, iconSvg) {
  return `<button type="button" title="${escapeHtml(title)}" aria-label="${escapeHtml(title)}" onclick="${onClickExpr}" class="inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 ${colorClass} transition">${iconSvg}</button>`;
}
