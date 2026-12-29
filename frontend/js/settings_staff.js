// =========================================================================
// settings_staff.js — Modul Editor Daftar Petugas / TTK per baris (v35)
// Diekstrak dari app.js untuk memudahkan pemeliharaan.
// =========================================================================
// Helper Editor Daftar Petugas / TTK per baris (v27)
window.renderTtkStaffRows = function () {
  const box = document.getElementById('set-ttk-staff-rows');
  if (!box) return;
  box.innerHTML = '';
  const entries = Array.isArray(state?.settings?.ttkStaffEntries) && state.settings.ttkStaffEntries.length
    ? state.settings.ttkStaffEntries
    : (Array.isArray(state?.settings?.ttkStaff) ? state.settings.ttkStaff : []).map(n => ({ name: String(n || ''), note: '' }));
  if (!entries.length) {
    window.addTtkStaffRow('', '');
  } else {
    entries.forEach(e => window.addTtkStaffRow(e.name || '', e.note || ''));
  }
};

window.addTtkStaffRow = function (nameVal = '', noteVal = '') {
  const box = document.getElementById('set-ttk-staff-rows');
  if (!box) return;
  const _esc = (typeof escapeHtml === 'function') ? escapeHtml : (s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
  const row = document.createElement('div');
  row.className = 'ttk-staff-row grid grid-cols-12 gap-2 items-center';
  row.innerHTML = `
    <input type="text" value="${_esc(nameVal)}" placeholder="Nama petugas..."
      class="ttk-staff-name col-span-6 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs sm:text-sm" />
    <input type="text" value="${_esc(noteVal)}" placeholder="Keterangan (opsional)..."
      class="ttk-staff-note col-span-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs sm:text-sm" />
    <button type="button" onclick="this.closest('.ttk-staff-row')?.remove()" title="Hapus baris"
      class="col-span-1 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs flex items-center justify-center transition">&times;</button>
  `;
  box.appendChild(row);
};

window.collectTtkStaffEntries = function () {
  const box = document.getElementById('set-ttk-staff-rows');
  if (!box) return [];
  const rows = box.querySelectorAll('.ttk-staff-row');
  const out = [];
  rows.forEach(r => {
    const name = String(r.querySelector('.ttk-staff-name')?.value || '').trim();
    const note = String(r.querySelector('.ttk-staff-note')?.value || '').trim();
    if (name) out.push({ name, note });
  });
  return out;
};


