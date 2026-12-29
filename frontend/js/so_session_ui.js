// =========================================================================
// so_session_ui.js — Modul Toolbar, Tanggal & Status Sesi Stock Opname (v74)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function isSoSessionActive() {
  return Boolean(state.liveSoSession && state.liveSoSession.started === true);
}

function getLockedOrSelectedSoDate() {
  const dateInput = document.getElementById('so-date-input');
  if (isSoSessionActive() && state.liveSoSession.date) {
    const locked = String(state.liveSoSession.date).slice(0, 10);
    if (dateInput && dateInput.value !== locked) {
      dateInput.value = locked;
      if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    }
    return locked;
  }
  if (dateInput && !dateInput.value) dateInput.value = getTodayISO();
  return (dateInput && dateInput.value) ? dateInput.value : getTodayISO();
}

function formatSoDateTimeLabel(isoStr, fallbackDate = '') {
  const raw = String(isoStr || '').trim();
  if (raw) {
    const dt = new Date(raw);
    if (!Number.isNaN(dt.getTime())) {
      const dd = String(dt.getDate()).padStart(2, '0');
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const yyyy = dt.getFullYear();
      const hh = String(dt.getHours()).padStart(2, '0');
      const mi = String(dt.getMinutes()).padStart(2, '0');
      const ss = String(dt.getSeconds()).padStart(2, '0');
      return `${dd}/${mm}/${yyyy} ${hh}:${mi}:${ss}`;
    }
  }
  const fb = String(fallbackDate || '').slice(0, 10);
  if (fb) {
    return typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(fb) : fb;
  }
  return '-';
}

function openSoDatePickerSafe() {
  if (isSoSessionActive()) {
    showToast('Tanggal SO terkunci selama sesi berlangsung. Klik "SO Selesai" terlebih dahulu untuk mengganti tanggal.', 'info');
    return;
  }
  const todayIso = getTodayISO();
  const dateInput = document.getElementById('so-date-input');
  if (dateInput) {
    dateInput.value = todayIso;
    dateInput.min = todayIso;
    dateInput.max = todayIso;
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
  }
  const dispToday = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(todayIso) : todayIso;
  showToast(`Tanggal mulai SO otomatis terkunci ke hari ini (${dispToday}).`, 'info');
}

function onSoDateInputChanged() {
  const dateInput = document.getElementById('so-date-input');
  if (isSoSessionActive()) {
    const locked = String(state.liveSoSession.date || getTodayISO()).slice(0, 10);
    if (dateInput) dateInput.value = locked;
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    showToast('Tanggal SO tidak dapat diubah sebelum klik tombol "SO Selesai".', 'error');
    return;
  }
  const todayIso = getTodayISO();
  if (dateInput) {
    const val = String(dateInput.value || '').slice(0, 10);
    dateInput.min = todayIso;
    dateInput.max = todayIso;
    if (val && val !== todayIso) {
      dateInput.value = todayIso;
      if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
      showToast('Tanggal mulai SO harus hari ini (tidak boleh mundur atau maju).', 'error');
    } else if (!val) {
      dateInput.value = todayIso;
      if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    }
  }
  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
  renderStockOpnameTable();
}

function onSoNativeDatePicked() {
  const dateInput = document.getElementById('so-date-input');
  if (isSoSessionActive()) {
    const locked = String(state.liveSoSession.date || getTodayISO()).slice(0, 10);
    if (dateInput) dateInput.value = locked;
    if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
    showToast('Tanggal SO tidak dapat diubah sebelum klik tombol "SO Selesai".', 'error');
    return;
  }
  const todayIso = getTodayISO();
  if (dateInput) {
    const val = String(dateInput.value || '').slice(0, 10);
    dateInput.min = todayIso;
    dateInput.max = todayIso;
    if (val && val !== todayIso) {
      dateInput.value = todayIso;
      showToast('Tanggal mulai SO harus hari ini (tidak boleh mundur atau maju).', 'error');
    } else if (!val) {
      dateInput.value = todayIso;
    }
  }
  if (typeof syncDdmmDisplayFromPicker === 'function') syncDdmmDisplayFromPicker('so-date-input');
  _soPastMapCache = { date: '', movLen: -1, medLen: -1, map: null };
  renderStockOpnameTable();
}

function syncSoSessionToolbarUI(checkedCount = 0, totalCount = 0) {
  const started = isSoSessionActive();
  const activeDate = getLockedOrSelectedSoDate();
  const displayDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(activeDate) : activeDate;

  const badgeEl = document.getElementById('so-session-status-badge');
  const progressEl = document.getElementById('so-session-progress-text');
  const dispInput = document.getElementById('so-date-input-display');
  const pickerBtn = document.getElementById('so-date-picker-btn');
  const dateBox = document.getElementById('so-date-box');
  const startBtn = document.getElementById('btn-start-so');
  const finishBtn = document.getElementById('btn-finish-so');
  const noticeEl = document.getElementById('so-lock-notice');

  if (dispInput) {
    dispInput.disabled = true;
    dispInput.readOnly = true;
    if (dispInput.value !== displayDate) dispInput.value = displayDate;
  }
  if (pickerBtn) pickerBtn.disabled = true;
  if (dateBox) {
    dateBox.title = started
      ? 'Tanggal SO terkunci sampai tombol "SO Selesai" diklik'
      : 'Tanggal mulai SO otomatis hari ini saat tombol Mulai SO ditekan';
    dateBox.className = 'flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 opacity-85 cursor-not-allowed transition';
  }

  if (started) {
    if (badgeEl) {
      badgeEl.className = 'px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300';
      badgeEl.textContent = `Sesi SO Aktif • ${displayDate}`;
    }
    const remaining = Math.max(0, totalCount - checkedCount);
    if (progressEl) {
      progressEl.innerHTML = `Progres SO: <b>${checkedCount.toLocaleString('id-ID')}</b> dari <b>${totalCount.toLocaleString('id-ID')}</b> obat sudah di-SO` +
        (remaining > 0 ? ` (sisa <b>${remaining.toLocaleString('id-ID')}</b> belum di-SO)` : ` — <span class="text-emerald-600 font-semibold">Semua obat telah di-SO!</span>`);
    }
    const cancelBtn = document.getElementById('btn-cancel-so');
    const markPageBtn = document.getElementById('btn-mark-page-so');
    const liveSumEl = document.getElementById('so-live-summary');
    const canFinish = checkedCount >= 1;
    if (startBtn) startBtn.classList.add('hidden');
    if (markPageBtn) markPageBtn.classList.remove('hidden');
    if (finishBtn) {
      finishBtn.disabled = !canFinish;
      finishBtn.title = canFinish
        ? 'Simpan hasil Stock Opname, sesuaikan stok sistem, dan buka kembali kunci tanggal'
        : 'Minimal 1 obat harus dihitung/ditandai SO sebelum menyelesaikan sesi';
      finishBtn.className = canFinish
        ? 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-xs transition'
        : 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-brand-600 text-white shadow-xs transition opacity-50 cursor-not-allowed';
    }
    if (cancelBtn) cancelBtn.classList.remove('hidden');
    if (noticeEl) noticeEl.classList.add('hidden');
    if (liveSumEl) {
      let diffItems = 0;
      let netImpact = 0;
      const medsArr = Array.isArray(state.medicines) ? state.medicines : [];
      for (let i = 0; i < medsArr.length; i++) {
        const m = medsArr[i];
        const d = soDraftMap[m.id];
        if (!d || !(d.checked || d.adjusted)) continue;
        const sys = Math.round(Math.max(0, Number(d.systemStock ?? d.lastSystemStock ?? m.stock) || 0) * 10) / 10;
        const phys = Math.round(Math.max(0, Number(d.physicalStock) || 0) * 10) / 10;
        const v = Math.round((phys - sys) * 10) / 10;
        if (Math.abs(v) > 1e-6) {
          diffItems += 1;
          netImpact += v * (Number(m.buyPrice) || 0);
        }
      }
      const impCls = netImpact > 0 ? 'text-emerald-600' : (netImpact < 0 ? 'text-rose-600' : 'text-slate-700 dark:text-slate-200');
      liveSumEl.classList.remove('hidden');
      liveSumEl.innerHTML = `
        <div class="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 p-2.5">
          <div class="text-[11px] text-emerald-700 dark:text-emerald-400">Sudah Di-SO</div>
          <div class="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">${checkedCount.toLocaleString('id-ID')} <span class="text-[11px] font-normal">/ ${totalCount.toLocaleString('id-ID')}</span></div>
        </div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-2.5">
          <div class="text-[11px] text-slate-500">Belum Di-SO</div>
          <div class="text-sm font-extrabold text-slate-800 dark:text-white tabular-nums">${remaining.toLocaleString('id-ID')} obat</div>
        </div>
        <div class="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-2.5">
          <div class="text-[11px] text-amber-700 dark:text-amber-400">Ada Selisih</div>
          <div class="text-sm font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">${diffItems.toLocaleString('id-ID')} obat</div>
        </div>
        <div class="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-2.5">
          <div class="text-[11px] text-slate-500">Est. Dampak HPP Neto</div>
          <div class="text-sm font-extrabold tabular-nums ${impCls}">${formatRupiah(Math.round(netImpact))}</div>
        </div>
      `;
    }
  } else {
    if (badgeEl) {
      badgeEl.className = 'px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
      badgeEl.textContent = 'Belum Dimulai';
    }
    if (progressEl) {
      progressEl.textContent = 'Pilih tanggal SO terlebih dahulu, lalu klik tombol Mulai SO.';
    }
    const cancelBtn = document.getElementById('btn-cancel-so');
    const markPageBtn = document.getElementById('btn-mark-page-so');
    const liveSumEl = document.getElementById('so-live-summary');
    if (startBtn) startBtn.classList.remove('hidden');
    if (markPageBtn) markPageBtn.classList.add('hidden');
    if (finishBtn) {
      finishBtn.disabled = true;
      finishBtn.classList.add('hidden');
    }
    if (cancelBtn) cancelBtn.classList.add('hidden');
    if (liveSumEl) liveSumEl.classList.add('hidden');
    if (noticeEl) noticeEl.classList.remove('hidden');
  }
}
