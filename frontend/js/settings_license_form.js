// =========================================================================
// settings_license_form.js — Modul Form Aktivasi Lisensi & Listener (v79)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

const licenseForm = document.getElementById('license-activate-form');
if (licenseForm) {
  licenseForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const errEl = document.getElementById('license-error-msg');
    const keyVal = (document.getElementById('license-key-input')?.value || '').trim();
    const ownerVal = (document.getElementById('license-owner-input')?.value || '').trim();
    if (errEl) errEl.classList.add('hidden');
    try {
      const res = await fetch('/api/license/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: keyVal, licensedTo: ownerVal })
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.activated) {
        if (errEl) {
          errEl.textContent = data.error || 'Kode Lisensi tidak cocok dengan ID Komputer ini.';
          errEl.classList.remove('hidden');
        }
        return;
      }
      try { if (window.localStorage) window.localStorage.setItem(LIC_PRECHECK_KEY, '1'); } catch (_) {}
      window.__apotekLicenseCheckInFlight = false;
      window.__apotekLicenseCheckDone = true;
      updateSettingsLicenseInfo(data);
      applyLicenseGateState(true);
      if (typeof startOnlineLicenseWatchdog === 'function') startOnlineLicenseWatchdog();
      await hydrateStateFromSqliteWithRetry(4);
      try { if (typeof switchView === 'function') switchView(activeView || 'dashboard'); } catch (_) {}
      showToast('Lisensi berhasil diaktivasi untuk komputer ini!');
      if (typeof checkLockScreenOnLoad === 'function') checkLockScreenOnLoad();
      if (typeof refreshAllViews === 'function') refreshAllViews(false);
    } catch (_) {
      if (errEl) {
        errEl.textContent = 'Gagal terhubung ke server lokal untuk aktivasi.';
        errEl.classList.remove('hidden');
      }
    }
  });
}


    (function initApp() {
  try { if (typeof applyTheme === 'function') applyTheme(); } catch (_) {}
  try { if (typeof renderBranding === 'function') renderBranding(); } catch (_) {}
  try { if (typeof checkLicenseOnLoad === 'function') checkLicenseOnLoad(0, false); } catch (_) {}
  try {
    if (typeof refreshAllViews === 'function') {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => { try { refreshAllViews(false); } catch (_) {} });
      } else {
        refreshAllViews(false);
      }
    }
  } catch (_) {}
  window.addEventListener('DOMContentLoaded', () => {
    if (!window.__apotekLicenseCheckInFlight && !window.__apotekLicenseCheckDone) {
      try { if (typeof checkLicenseOnLoad === 'function') checkLicenseOnLoad(0, false); } catch (_) {}
    }
  });
  window.addEventListener('focus', () => {
    if (!isAppLicenseVerified && !window.__apotekLicenseCheckInFlight && (!currentMachineHwid || !String(currentMachineHwid).startsWith('AZH-'))) {
      try { checkLicenseOnLoad(0, true); } catch (_) {}
    }
  });
})();


/* ================= AUDIT LOG (SQLITE) ================= */
(function initAuditLogOnly() {
  const LEGACY_AUDIT_KEY = 'apotek_audit_log_v1';
  const MIGRATED_FLAG_KEY = 'apotek_audit_log_migrated_v1';
  const PAGE_SIZE = 100;
  let _auditPage = 0;
  let _auditTotal = 0;
  let _auditQuery = '';
  let _auditSearchTimer = null;
  let _isAuditExcelBusy = false;
  let _pendingQueue = [];
  let _flushTimer = null;

  function getActiveStateRef() {
    try {
      return window.state || (typeof state !== 'undefined' ? state : null);
    } catch (_) {
      return null;
    }
  }

  function getAuditActorName() {
    const st = getActiveStateRef();
    const nm = String(st?.settings?.apotekerName || '').trim();
    return nm || 'Admin/Kasir';
  }

  function fmtAuditTime(iso) {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso || '-');
      return d.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'medium' });
    } catch (_) {
      return String(iso || '-');
    }
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function flushAuditQueue() {
    if (!_pendingQueue.length) return;
    const batch = _pendingQueue.splice(0, _pendingQueue.length);
    try {
      await fetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: batch })
      });
    } catch (_) {}
  }

  async function migrateLegacyLocalStorageLogs() {
    try {
      if (localStorage.getItem(MIGRATED_FLAG_KEY) === '1') return;
      const raw = localStorage.getItem(LEGACY_AUDIT_KEY);
      if (!raw) {
        localStorage.setItem(MIGRATED_FLAG_KEY, '1');
        return;
      }
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr) || !arr.length) {
        localStorage.setItem(MIGRATED_FLAG_KEY, '1');
        return;
      }
      const resp = await fetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: arr })
      });
      if (resp.ok) {
        localStorage.setItem(MIGRATED_FLAG_KEY, '1');
        localStorage.removeItem(LEGACY_AUDIT_KEY);
      }
    } catch (_) {}
  }

  function _getLocalAuditTs() {
    if (typeof getLocalDateTimeSQL === 'function') return getLocalDateTimeSQL(new Date());
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  window.recordAuditLog = function(action, detail = '', module = '', severity = '') {
    try {
      _pendingQueue.push({
        id: 'AL-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        ts: _getLocalAuditTs(),
        actor: getAuditActorName(),
        action: String(action || 'Aktivitas'),
        detail: String(detail || ''),
        module: String(module || ''),
        severity: String(severity || '')
      });
      if (_flushTimer) clearTimeout(_flushTimer);
      _flushTimer = setTimeout(() => {
        _flushTimer = null;
        flushAuditQueue().then(() => {
          const modal = document.getElementById('audit-log-modal');
          if (modal && !modal.classList.contains('hidden')) {
            renderAuditLogTable();
          }
        });
      }, 250);
    } catch (_) {}
  };

  window.onAuditLogSearchInput = function() {
    if (_auditSearchTimer) clearTimeout(_auditSearchTimer);
    _auditSearchTimer = setTimeout(() => {
      _auditQuery = String(document.getElementById('audit-log-search')?.value || '').trim();
      _auditPage = 0;
      renderAuditLogTable();
    }, 220);
  };

  let _auditPageSize = 50;

  window.changeAuditLogPage = function(delta) {
    const totalPages = Math.max(1, Math.ceil(_auditTotal / _auditPageSize));
    const next = _auditPage + (Number(delta) || 0);
    if (next < 0 || next >= totalPages) return;
    _auditPage = next;
    renderAuditLogTable();
  };

  window.goAuditLogPage = function(page1) {
    const totalPages = Math.max(1, Math.ceil(_auditTotal / _auditPageSize));
    const p = Math.max(1, Math.min(totalPages, Number(page1) || 1));
    _auditPage = p - 1;
    renderAuditLogTable();
  };

  window.setAuditLogPageSize = function(sz) {
    _auditPageSize = Math.max(10, Math.min(200, Number(sz) || 50));
    _auditPage = 0;
    renderAuditLogTable();
  };

  window.renderAuditLogTable = async function() {
    const tbody = document.getElementById('audit-log-tbody');
    if (!tbody) return;
    try {
      const qs = new URLSearchParams({
        limit: String(_auditPageSize),
        offset: String(_auditPage * _auditPageSize),
        q: _auditQuery
      });
      const resp = await fetch('/api/audit-logs?' + qs.toString(), { cache: 'no-store' });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        tbody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-rose-500">Gagal memuat audit log dari SQLite.</td></tr>';
        return;
      }
      const logs = Array.isArray(data.items) ? data.items : [];
      _auditTotal = Number(data.total) || 0;
      const totalPages = Math.max(1, Math.ceil(_auditTotal / _auditPageSize));
      if (_auditPage >= totalPages) _auditPage = totalPages - 1;
      const curP = _auditPage + 1;
      const fromN = _auditTotal ? (_auditPage * _auditPageSize + 1) : 0;
      const toN = Math.min(_auditTotal, _auditPage * _auditPageSize + logs.length);
      const pagerWrap = document.getElementById('audit-log-pager-wrap');
      if (pagerWrap) {
        pagerWrap.innerHTML = `
          <div class="flex flex-wrap items-center gap-2">
            <span id="audit-log-total-label" class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${fromN.toLocaleString('id-ID')}–${toN.toLocaleString('id-ID')}</b> dari <b class="tabular-nums">${_auditTotal.toLocaleString('id-ID')}</b> baris</span>
            <select onchange="window.setAuditLogPageSize(this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
              ${[25, 50, 100, 200].map(sz => `<option value="${sz}" ${sz === _auditPageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
            </select>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="window.goAuditLogPage(1)" ${curP <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">« Awal</button>
            <button type="button" id="audit-log-prev-btn" onclick="changeAuditLogPage(-1)" ${curP <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">‹ Sebelumnya</button>
            <span id="audit-log-page-label" class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${curP.toLocaleString('id-ID')} / ${totalPages.toLocaleString('id-ID')}</span>
            <button type="button" id="audit-log-next-btn" onclick="changeAuditLogPage(1)" ${curP >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Berikutnya ›</button>
            <button type="button" onclick="window.goAuditLogPage(${totalPages})" ${curP >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Akhir »</button>
          </div>
        `;
      } else {
        const lblTotal = document.getElementById('audit-log-total-label');
        const lblPage = document.getElementById('audit-log-page-label');
        const btnPrev = document.getElementById('audit-log-prev-btn');
        const btnNext = document.getElementById('audit-log-next-btn');
        if (lblTotal) lblTotal.textContent = `Menampilkan ${fromN.toLocaleString('id-ID')}–${toN.toLocaleString('id-ID')} dari ${_auditTotal.toLocaleString('id-ID')} baris`;
        if (lblPage) lblPage.textContent = `Hal ${curP} / ${totalPages}`;
        if (btnPrev) btnPrev.disabled = _auditPage <= 0;
        if (btnNext) btnNext.disabled = _auditPage >= totalPages - 1;
      }

      if (!logs.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada catatan audit log.</td></tr>';
        return;
      }
      const startNo = _auditPage * _auditPageSize;
      tbody.innerHTML = logs.map((item, idx) => `
        <tr>
          <td class="py-2 px-2.5 text-center font-mono text-[11px] text-slate-400">${startNo + idx + 1}</td>
          <td class="py-2 px-2.5 whitespace-nowrap font-mono text-[11px] text-slate-500">${escHtml(fmtAuditTime(item.ts))}</td>
          <td class="py-2 px-2.5 font-semibold text-slate-800 dark:text-slate-100">${escHtml(item.action || '-')}</td>
          <td class="py-2 px-2.5 text-slate-600 dark:text-slate-300">${escHtml(item.detail || '-')}</td>
          <td class="py-2 px-2.5 whitespace-nowrap text-slate-500 dark:text-slate-400">${escHtml(item.actor || getAuditActorName())}</td>
        </tr>
      `).join('');
    } catch (_) {
      tbody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-slate-400">Server belum siap untuk membaca audit log.</td></tr>';
    }
  };

  window.openAuditLogModal = function() {
    const modal = document.getElementById('audit-log-modal');
    if (!modal) return;
    _auditPage = 0;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    flushAuditQueue().then(() => renderAuditLogTable());
  };

  window.closeAuditLogModal = function() {
    const modal = document.getElementById('audit-log-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };

  window.clearAuditLogEntries = function() {
    const doClear = async () => {
      try {
        _pendingQueue = [];
        await fetch('/api/audit-logs/clear', { method: 'POST' });
        _auditPage = 0;
        await renderAuditLogTable();
        if (typeof showToast === 'function') showToast('Audit log SQLite dibersihkan.', 'info');
      } catch (_) {
        if (typeof showToast === 'function') showToast('Gagal membersihkan audit log.', 'error');
      }
    };
    if (typeof requestConfirmAction === 'function') {
      requestConfirmAction(
        'Konfirmasi Bersihkan Audit Log',
        'Hapus seluruh riwayat Audit Log di SQLite? Tindakan ini tidak dapat dibatalkan.',
        doClear,
        'danger'
      );
    } else if (confirm('Hapus seluruh riwayat Audit Log di SQLite?')) {
      doClear();
    }
  };

  window.exportAuditLogPdf = async function() {
    try {
      const resp = await fetch('/api/audit-logs?limit=1000&offset=0', { cache: 'no-store' });
      const data = await resp.json().catch(() => ({}));
      const logs = Array.isArray(data.items) ? data.items : [];
      if (!logs.length) {
        if (typeof showToast === 'function') showToast('Belum ada catatan audit log untuk diekspor.', 'info');
        return;
      }
      if (typeof buildStyledPdfDocumentHtml !== 'function' || typeof openStyledPrintSheet !== 'function') {
        if (typeof showToast === 'function') showToast('Modul ekspor PDF belum siap.', 'error');
        return;
      }
      const dateTag = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);
      const htmlDoc = buildStyledPdfDocumentHtml({
        title: 'Audit Log Aktivitas Aplikasi',
        subtitle: 'Riwayat perubahan data, transaksi, dan pengaturan',
        periodText: `Total ${Number(data.total || logs.length).toLocaleString('id-ID')} entri di SQLite (menampilkan ${logs.length.toLocaleString('id-ID')} terbaru)`,
        summaryCards: [
          { label: 'Total Entri SQLite', value: `${Number(data.total || logs.length).toLocaleString('id-ID')} Baris`, color: '#0f766e' },
          { label: 'Entri Terbaru', value: fmtAuditTime(logs[0]?.ts), color: '#0284c7' },
          { label: 'Entri Terlama (PDF)', value: fmtAuditTime(logs[logs.length - 1]?.ts), color: '#475569' }
        ],
        headers: [
          { label: 'No', align: 'center' },
          { label: 'Waktu', align: 'center' },
          { label: 'Aksi', align: 'left', bold: true },
          { label: 'Detail Aktivitas', align: 'left' },
          { label: 'Pengguna / Petugas', align: 'left' }
        ],
        rows: logs.map((item, idx) => [
          String(idx + 1),
          escHtml(fmtAuditTime(item.ts)),
          escHtml(item.action || '-'),
          escHtml(item.detail || '-'),
          escHtml(item.actor || getAuditActorName())
        ]),
        footerNote: 'Diekspor dari menu Pengaturan → Audit Log (tersimpan permanen di database SQLite).'
      });

      const result = await openStyledPrintSheet(htmlDoc, `Audit_Log_Apotek_${dateTag}`, 'landscape');
      if (result === 'saved' || result === 'fallback_print') {
        window.recordAuditLog('Export Audit Log (PDF)', `${logs.length} baris diekspor`);
      }
    } catch (_) {
      if (typeof showToast === 'function') showToast('Gagal mengekspor PDF Audit Log.', 'error');
    }
  };

  window.exportAuditLogExcel = async function() {
    if (_isAuditExcelBusy) {
      if (typeof showToast === 'function') showToast('Proses export Excel Audit Log masih berjalan, mohon tunggu...', 'info');
      return;
    }
    _isAuditExcelBusy = true;
    const dateTag = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);
    const st = getActiveStateRef();
    const payload = {
      storeName: String(st?.settings?.storeName || '').trim(),
      dateTag,
      fromDb: true
    };

    if (typeof showToast === 'function') showToast('Menyiapkan file Excel Audit Log (.xlsx)...', 'info');
    try {
      await flushAuditQueue();
      const resp = await fetch('/api/export-audit-log-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const ct = String(resp.headers.get('Content-Type') || '').toLowerCase();
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        if (typeof showToast === 'function') showToast(err.error || 'Gagal membuat Excel Audit Log.', 'error');
        return;
      }
      if (ct.includes('application/json')) {
        const d = await resp.json().catch(() => ({}));
        if (d.cancelled) {
          if (typeof showToast === 'function') showToast('Export Excel Audit Log dibatalkan.', 'info');
          return;
        }
        const msg = d.savedPath
          ? `Excel Audit Log tersimpan di: ${d.savedPath}`
          : `Excel Audit Log tersimpan: ${d.filename || `Audit_Log_Apotek_${dateTag}.xlsx`}`;
        if (typeof showToast === 'function') showToast(msg, 'success');
        window.recordAuditLog('Export Audit Log (Excel)', 'Ekspor penuh dari SQLite');
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Audit_Log_Apotek_${dateTag}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (typeof showToast === 'function') showToast('File Excel Audit Log (.xlsx) berhasil diunduh.', 'success');
      window.recordAuditLog('Export Audit Log (Excel)', 'Ekspor penuh dari SQLite');
    } catch (err) {
      console.error('exportAuditLogExcel error:', err);
      if (typeof showToast === 'function') showToast('Server aplikasi tidak aktif. Jalankan melalui app.py / .exe untuk export Excel.', 'error');
    } finally {
      _isAuditExcelBusy = false;
    }
  };

  const origSaveState = window.saveState;
  if (typeof origSaveState === 'function') {
    const _rpAud = v => (typeof formatRupiah === 'function' ? formatRupiah(Number(v) || 0) : ('Rp ' + (Number(v) || 0).toLocaleString('id-ID')));
    const _snapshotCounts = () => ({
      tx: Array.isArray(state?.transactions) ? state.transactions.length : 0,
      med: Array.isArray(state?.medicines) ? state.medicines.length : 0,
      sp: Array.isArray(state?.purchaseOrders) ? state.purchaseOrders.length : 0,
      rcv: Array.isArray(state?.receivings) ? state.receivings.length : 0,
      ret: Array.isArray(state?.returns) ? state.returns.length : 0,
      so: Array.isArray(state?.stockOpnames) ? state.stockOpnames.length : 0,
      exp: Array.isArray(state?.expenses) ? state.expenses.length : 0,
      sup: Array.isArray(state?.suppliers) ? state.suppliers.length : 0,
      cat: Array.isArray(state?.categories) ? state.categories.length : 0,
    });
    let _prevSnap = _snapshotCounts();
    let _lastGenericAuditSave = 0;
    window.syncAuditBaseline = function () { _prevSnap = _snapshotCounts(); };
    window.saveState = function(...args) {
      const res = origSaveState.apply(this, args);
      const now = Date.now();
      const cur = _snapshotCounts();
      const changes = [];
      let action = 'Update Data';
      let audMod = '';
      let audSev = 'Info';
      let isSpecific = true;

      if (cur.tx > _prevSnap.tx) {
        const latest = (state.transactions || [])[0];
        const jns = latest?.prescription?.isPrescription || latest?.isPrescription ? 'Resep' : (latest?.saleType || 'Bebas');
        const pm = String(latest?.paymentMethod || 'Tunai').trim();
        const isPiu = /piutang|tempo|kredit|klaim|bpjs/i.test(pm);
        const tot = Number(latest?.total || 0);
        const paid = Number(latest?.paidAmount ?? latest?.cashReceived ?? 0);
        if (isPiu) {
          const rem = Math.max(0, tot - Math.min(tot, paid));
          action = 'Transaksi Piutang';
          audMod = 'Kasir';
          audSev = 'Peringatan';
          changes.push(`Nota ${latest?.id || '-'} (${jns}) • ${latest?.customer || 'Umum'} • Total ${_rpAud(tot)} • DP ${_rpAud(Math.min(tot, paid))} • Sisa Piutang ${_rpAud(rem)}`);
        } else {
          action = 'Transaksi Penjualan';
          audMod = 'Kasir';
          changes.push(`Nota ${latest?.id || '-'} (${jns} • ${pm}) • ${latest?.customer || 'Umum'} • Total ${_rpAud(tot)}`);
        }
      } else if (cur.tx < _prevSnap.tx) {
        action = 'Hapus Transaksi Penjualan';
        audMod = 'Kasir';
        audSev = 'Kritis';
        changes.push(`Penjualan dihapus (${_prevSnap.tx - cur.tx} nota) & stok dikembalikan`);
      } else if (cur.rcv > _prevSnap.rcv) {
        const latest = (state.receivings || [])[0];
        const paySt = String(latest?.paymentStatus || 'Lunas');
        action = 'Penerimaan PBF';
        audMod = 'Stok';
        audSev = /tempo/i.test(paySt) ? 'Peringatan' : 'Info';
        changes.push(`No. ${latest?.id || '-'} • Faktur ${latest?.invoiceNo || '-'} • ${latest?.supplier || '-'} • ${paySt} • ${_rpAud(latest?.totalPurchaseValue || 0)}`);
      } else if (cur.rcv < _prevSnap.rcv) {
        action = 'Hapus Penerimaan PBF';
        audMod = 'Stok';
        audSev = 'Kritis';
        changes.push(`Penerimaan PBF dihapus (${_prevSnap.rcv - cur.rcv} faktur) & stok disesuaikan`);
      } else if (cur.sp > _prevSnap.sp) {
        const latest = (state.purchaseOrders || [])[0];
        action = 'Pesanan (SP) Baru';
        audMod = 'Stok';
        changes.push(`${latest?.id || '-'} (${latest?.spType || 'SP Reguler'}) • ${latest?.supplier || '-'}`);
      } else if (cur.sp < _prevSnap.sp) {
        action = 'Hapus Surat Pesanan (SP)';
        audMod = 'Stok';
        audSev = 'Kritis';
        changes.push(`Surat Pesanan dihapus (${_prevSnap.sp - cur.sp} SP)`);
      } else if (cur.ret > _prevSnap.ret) {
        const latest = (state.returns || [])[0];
        action = 'Retur Obat';
        audMod = 'Stok';
        audSev = 'Peringatan';
        changes.push(`${latest?.id || '-'} • ${latest?.type || 'Retur'} • ${latest?.medicineName || '-'} (${latest?.qty || 0}) • ${_rpAud(latest?.value || 0)}`);
      } else if (cur.ret < _prevSnap.ret) {
        action = 'Hapus Retur Obat';
        audMod = 'Stok';
        audSev = 'Kritis';
        changes.push(`Catatan retur obat dihapus (${_prevSnap.ret - cur.ret} item) & stok/kas dikembalikan`);
      } else if (cur.so > _prevSnap.so) {
        action = 'Stock Opname (SO)';
        audMod = 'Stok';
        audSev = 'Peringatan';
        changes.push(`+${cur.so - _prevSnap.so} catatan SO baru disimpan`);
      } else if (cur.so < _prevSnap.so) {
        action = 'Hapus Stock Opname (SO)';
        audMod = 'Stok';
        audSev = 'Kritis';
        changes.push(`Catatan SO dihapus (${_prevSnap.so - cur.so} item) & stok dikembalikan`);
      } else if (cur.exp > _prevSnap.exp) {
        const latest = (state.expenses || [])[0];
        action = 'Biaya Operasional';
        audMod = 'Kasir';
        changes.push(`${latest?.category || 'Operasional'} • ${latest?.title || latest?.notes || '-'} • ${_rpAud(latest?.amount || 0)}`);
      } else if (cur.exp < _prevSnap.exp) {
        action = 'Hapus Biaya Operasional';
        audMod = 'Kasir';
        audSev = 'Kritis';
        changes.push(`Catatan biaya operasional dihapus (${_prevSnap.exp - cur.exp} item)`);
      } else if (cur.med > _prevSnap.med) {
        const latest = (state.medicines || [])[state.medicines.length - 1];
        action = 'Tambah Master Obat';
        audMod = 'Stok';
        changes.push(cur.med - _prevSnap.med === 1 && latest?.name ? `${latest.sku || ''} ${latest.name}`.trim() : `+${cur.med - _prevSnap.med} obat baru ditambahkan`);
      } else if (cur.med < _prevSnap.med) {
        action = 'Hapus Master Obat';
        audMod = 'Stok';
        audSev = 'Kritis';
        changes.push(`${_prevSnap.med - cur.med} obat dihapus`);
      } else if (cur.sup !== _prevSnap.sup) {
        action = cur.sup > _prevSnap.sup ? 'Tambah Distributor PBF' : 'Hapus Distributor PBF';
        audMod = 'Stok';
        audSev = cur.sup < _prevSnap.sup ? 'Kritis' : 'Info';
        changes.push(`Master PBF ${cur.sup > _prevSnap.sup ? 'bertambah' : 'berkurang'} ${Math.abs(cur.sup - _prevSnap.sup)}`);
      } else if (cur.cat !== _prevSnap.cat) {
        action = cur.cat > _prevSnap.cat ? 'Tambah Kategori Obat' : 'Hapus Kategori Obat';
        audMod = 'Stok';
        audSev = cur.cat < _prevSnap.cat ? 'Kritis' : 'Info';
        changes.push(`Master kategori ${cur.cat > _prevSnap.cat ? 'bertambah' : 'berkurang'} ${Math.abs(cur.cat - _prevSnap.cat)}`);
      } else {
        isSpecific = false;
        if (now - _lastGenericAuditSave < 2500) {
          _prevSnap = cur;
          return res;
        }
        const vMap = {
          dashboard: 'Dashboard',
          pos: 'Kasir (POS)',
          prescription: 'Resep & Racikan',
          inventory: 'Master Obat & Stok',
          'stock-card': 'Kartu Stok',
          'stock-opname': 'Stock Opname',
          mutasi: 'Mutasi Obat',
          fefo: 'Batch & FEFO',
          categories: 'Kategori Obat',
          import: 'Import Data',
          defekta: 'Defekta',
          orders: 'Surat Pesanan (SP)',
          receiving: 'Penerimaan PBF',
          suppliers: 'Master PBF',
          returns: 'Retur Obat',
          shifts: 'Shift Pegawai',
          customers: 'Data Pelanggan',
          expenses: 'Biaya Operasional',
          reports: 'Rekap & Laporan',
          analysis: 'Analisis',
          pareto: 'Perencanaan & Stok',
          'target-omset': 'Target Omset',
          settings: 'Pengaturan',
        };
        const av = typeof activeView !== 'undefined' ? String(activeView || '') : '';
        if (av === 'stock-opname' || av === 'dashboard') {
          _prevSnap = cur;
          return res;
        }
        const modName = vMap[av] || 'Pengaturan';
        action = `Edit Data (${modName})`;
        changes.push(`Perubahan data pada menu ${modName} disimpan`);
        _lastGenericAuditSave = now;
      }
      _prevSnap = cur;
      if (changes.length && (isSpecific || now - _lastGenericAuditSave === 0)) {
        window.recordAuditLog(action, changes.join(' | '), audMod, audSev);
      }
      return res;
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    migrateLegacyLocalStorageLogs().then(() => {
      window.recordAuditLog('Sesi Aplikasi Dimulai', 'Audit Log SQLite aktif');
    });
  });
})();

/* ===== Tahap 2: Cache todayTxCount & Multi-Keranjang PC ===== */
window.__todayTxCache = { date: '', count: 0, ts: 0 };
window.updateTodayTxCache = function(count, dateIso) {
  const d = dateIso || (typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10));
  window.__todayTxCache = { date: d, count: Number(count) || 0, ts: Date.now() };
  try { localStorage.setItem('apotek_today_tx_cache_v1', JSON.stringify(window.__todayTxCache)); } catch (_) {}
};
window.getTodayTxCache = function() {
  const d = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);
  if (window.__todayTxCache && window.__todayTxCache.date === d && (Date.now() - window.__todayTxCache.ts) < 300000) {
    return window.__todayTxCache.count;
  }
  try {
    const raw = JSON.parse(localStorage.getItem('apotek_today_tx_cache_v1') || 'null');
    if (raw && raw.date === d) {
      window.__todayTxCache = raw;
      return Number(raw.count) || 0;
    }
  } catch (_) {}
  return null;
};

/* Multi-Keranjang (PC + Remote HP) — Isolasi Penuh Per Slot (v207) */
(function initMultiCartSlots() {
  const SLOT_KEY = 'apotek_multicart_slots_v1';
  const MAX_SLOTS = 3;

  function makeEmptySlot(i) {
    return {
      name: `Keranjang ${i + 1}`,
      items: [],
      customer: '',
      customerPhone: '',
      paymentMethod: 'Tunai',
      discount: '0',
      cashInput: '0',
      rxEnabled: false,
      rxDoctor: '',
      rxPatient: '',
      rxAddress: '',
      rxFee: '0',
      note: ''
    };
  }

  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(SLOT_KEY) || 'null');
      if (raw && typeof raw === 'object' && Array.isArray(raw.slots)) {
        while (raw.slots.length < MAX_SLOTS) raw.slots.push(makeEmptySlot(raw.slots.length));
        if (raw.active < 0 || raw.active >= MAX_SLOTS) raw.active = 0;
        return raw;
      }
    } catch (_) {}
    return {
      active: 0,
      slots: Array.from({ length: MAX_SLOTS }, (_, i) => makeEmptySlot(i))
    };
  }

  function saveStore(store) {
    try { localStorage.setItem(SLOT_KEY, JSON.stringify(store)); } catch (_) {}
  }

  function readCurrentCartArray() {
    try {
      if (typeof cart !== 'undefined' && Array.isArray(cart)) return cart;
      if (Array.isArray(window.cart)) return window.cart;
    } catch (_) {}
    return [];
  }

  function replaceCurrentCartArray(items) {
    const clean = Array.isArray(items) ? items.map(x => Object.assign({}, x)) : [];
    try {
      if (typeof cart !== 'undefined' && Array.isArray(cart)) {
        cart.splice(0, cart.length, ...clean);
      } else if (Array.isArray(window.cart)) {
        window.cart.splice(0, window.cart.length, ...clean);
      }
    } catch (_) {}
  }

  function captureDomIntoSlot(slot) {
    if (!slot) return;
    slot.items = readCurrentCartArray().map(x => Object.assign({}, x));
    slot.customer = document.getElementById('pos-customer-name')?.value || '';
    slot.customerPhone = document.getElementById('pos-customer-phone')?.value || '';
    slot.paymentMethod = document.getElementById('pos-payment-method')?.value || 'Tunai';
    slot.discount = document.getElementById('pos-discount-input')?.value || '0';
    slot.cashInput = document.getElementById('pos-cash-input')?.value || '0';
    slot.rxEnabled = Boolean(document.getElementById('pos-rx-toggle')?.checked);
    slot.rxDoctor = document.getElementById('pos-rx-doctor')?.value || '';
    slot.rxPatient = document.getElementById('pos-rx-patient')?.value || '';
    slot.rxAddress = document.getElementById('pos-rx-address')?.value || '';
    slot.rxFee = document.getElementById('pos-rx-fee')?.value || '0';
  }

  function applySlotToDom(dst) {
    const s = dst || makeEmptySlot(0);
    replaceCurrentCartArray(s.items);
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setV('pos-customer-name', s.customer || '');
    setV('pos-customer-phone', s.customerPhone || '');
    setV('pos-payment-method', s.paymentMethod || 'Tunai');
    setV('pos-discount-input', s.discount !== undefined && s.discount !== '' ? String(s.discount) : '0');
    setV('pos-cash-input', s.cashInput !== undefined && s.cashInput !== '' ? String(s.cashInput) : '0');
    const rxTog = document.getElementById('pos-rx-toggle');
    const rxBox = document.getElementById('pos-rx-fields');
    const rxOn = Boolean(s.rxEnabled);
    if (rxTog) rxTog.checked = rxOn;
    if (rxBox) rxBox.classList.toggle('hidden', !rxOn);
    setV('pos-rx-doctor', s.rxDoctor || '');
    setV('pos-rx-patient', s.rxPatient || '');
    setV('pos-rx-address', s.rxAddress || '');
    setV('pos-rx-fee', s.rxFee !== undefined && s.rxFee !== '' ? String(s.rxFee) : '0');
    if (typeof window.clearPosCustomerAllergyBanner === 'function') window.clearPosCustomerAllergyBanner();
  }

  window.syncActiveMultiCartSlot = function() {
    const store = loadStore();
    if (store.slots[store.active]) {
      captureDomIntoSlot(store.slots[store.active]);
      saveStore(store);
    }
    window.renderMultiCartBar();
  };

  window.getMultiCartState = function() {
    const store = loadStore();
    if (store.slots[store.active]) {
      captureDomIntoSlot(store.slots[store.active]);
    }
    return {
      active: store.active,
      slots: store.slots.map((s, i) => ({
        index: i,
        name: s.name || `Keranjang ${i + 1}`,
        count: Array.isArray(s.items)
          ? Math.round(s.items.reduce((a, b) => a + (Number(b.qty) || 0), 0) * 10) / 10
          : 0,
        customer: s.customer || ''
      }))
    };
  };

  window.switchCartSlot = function(idx) {
    const target = Number(idx);
    if (Number.isNaN(target) || target < 0 || target >= MAX_SLOTS) return;
    const store = loadStore();
    if (store.active === target) {
      window.renderMultiCartBar();
      return;
    }
    if (store.slots[store.active]) {
      captureDomIntoSlot(store.slots[store.active]);
    }
    store.active = target;
    saveStore(store);
    applySlotToDom(store.slots[target]);
    if (typeof renderCart === 'function') renderCart();
    window.renderMultiCartBar();
    if (typeof window.pushCartToRemoteNow === 'function') window.pushCartToRemoteNow(true);
    if (typeof showToast === 'function') showToast(`Beralih ke Keranjang ${target + 1}`, 'info');
  };

  window.renderMultiCartBar = function() {
    const bar = document.getElementById('pos-multicart-bar');
    if (!bar) return;
    const info = window.getMultiCartState();
    bar.innerHTML = info.slots.map(s => {
      const isActive = s.index === info.active;
      const cls = isActive
        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800';
      const cntTxt = Number(s.count || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 });
      const badge = s.count > 0
        ? `<span class="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${isActive ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'}">${cntTxt}</span>`
        : '';
      return `<button type="button" onclick="switchCartSlot(${s.index})" class="flex-1 px-2 py-1.5 rounded-xl border text-[11px] font-semibold transition flex items-center justify-center ${cls}">
        <span>K${s.index + 1}</span>${badge}
      </button>`;
    }).join('');
  };

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(window.renderMultiCartBar, 300);
  });
})();

/* ================= BARCODE PER SKU (CODE 128B — OFFLINE SVG & CETAK) ================= */
(function initSkuBarcodeSystem() {
  function escHtml(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  const CODE128_PATTERNS = [
    "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
    "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
    "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
    "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
    "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
    "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
    "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
    "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
    "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
    "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
    "114131","311141","411131","211412","211214","211232","2331112"
  ];

  function sanitizeCode128B(text) {
    return String(text || '').trim().split('').filter(ch => {
      const c = ch.charCodeAt(0);
      return c >= 32 && c <= 126;
    }).join('');
  }

  window.generateCode128Svg = function(text, opts = {}) {
    const clean = sanitizeCode128B(text);
    if (!clean) return '<span style="font-size:10px;color:#94a3b8;">SKU kosong</span>';
    const barHeight = Math.max(20, Math.min(100, Number(opts.barHeight) || 44));
    const quiet = Math.max(6, Number(opts.quiet) || 10);
    const fontSize = Math.max(8, Math.min(16, Number(opts.fontSize) || 11));
    const showText = opts.showText !== false;
    const values = [104]; // Start B
    let checksum = 104;
    for (let i = 0; i < clean.length; i++) {
      const val = clean.charCodeAt(i) - 32;
      values.push(val);
      checksum += val * (i + 1);
    }
    values.push(checksum % 103);
    values.push(106); // Stop

    const modScale = Math.max(1, Number(opts.moduleWidth) || 2);
    let x = quiet * modScale;
    let totalMod = quiet;
    const rects = [];
    for (const v of values) {
      const pat = CODE128_PATTERNS[v];
      for (let j = 0; j < pat.length; j++) {
        const w = Number(pat[j]);
        if (j % 2 === 0) {
          rects.push(`<rect x="${x}" y="0" width="${w * modScale}" height="${barHeight}" fill="#000"/>`);
        }
        x += w * modScale;
        totalMod += w;
      }
    }
    totalMod += quiet;
    const svgW = totalMod * modScale;
    const textH = showText ? Math.round(fontSize * 1.35) : 0;
    const svgH = barHeight + textH;
    const labelEl = showText
      ? `<text x="${svgW / 2}" y="${barHeight + fontSize + 1}" text-anchor="middle" font-family="monospace, ui-monospace" font-size="${fontSize}" font-weight="700" fill="#000" letter-spacing="1">${escHtml(clean)}</text>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="100%" shape-rendering="crispEdges" role="img" aria-label="${escHtml(clean)}" style="display:block;max-width:${svgW}px;height:auto;margin:0 auto;background:#fff;">${rects.join('')}${labelEl}</svg>`;
  };

  // State pilihan cetak: Map<medId, qty>
  const _bcSelection = new Map();

  function getAllMeds() {
    try {
      const st = window.state || (typeof state !== 'undefined' ? state : null);
      return Array.isArray(st?.medicines) ? st.medicines : [];
    } catch (_) {
      return [];
    }
  }

  function getStoreName() {
    try {
      const st = window.state || (typeof state !== 'undefined' ? state : null);
      return String(st?.settings?.storeName || 'Apotek Kasirku').trim();
    } catch (_) {
      return 'Apotek Kasirku';
    }
  }

  function fmtRp(n) {
    return 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  }

  window.refreshMedModalBarcodePreview = function(skuText, visible) {
    const box = document.getElementById('med-sku-barcode-preview');
    const btn = document.getElementById('med-modal-print-barcode-btn');
    const clean = sanitizeCode128B(skuText);
    if (!box || !btn) return;
    if (visible && clean) {
      box.innerHTML = window.generateCode128Svg(clean, { barHeight: 34, fontSize: 10, moduleWidth: 2, quiet: 8 });
      box.classList.remove('hidden');
      btn.classList.remove('hidden');
    } else {
      box.innerHTML = '';
      box.classList.add('hidden');
      btn.classList.add('hidden');
    }
  };

  function getFilteredMeds() {
    const q = String(document.getElementById('bc-search-input')?.value || '').toLowerCase().trim();
    const meds = getAllMeds();
    if (!q) return meds;
    return meds.filter(m =>
      String(m.name || '').toLowerCase().includes(q) ||
      String(m.sku || '').toLowerCase().includes(q)
    );
  }

  window.renderBarcodeMedPicker = function() {
    const box = document.getElementById('bc-med-picker');
    if (!box) return;
    const rows = getFilteredMeds();
    const maxShow = 150;
    const shown = rows.slice(0, maxShow);
    if (!shown.length) {
      box.innerHTML = '<div class="p-4 text-center text-xs text-slate-400">Obat tidak ditemukan.</div>';
      updateSummaryLabel();
      return;
    }
    box.innerHTML = shown.map(m => {
      const id = String(m.id);
      const checked = _bcSelection.has(id);
      const qty = checked ? _bcSelection.get(id) : 1;
      return `
        <div class="px-2.5 py-2 flex items-center justify-between gap-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60">
          <label class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
            <input type="checkbox" ${checked ? 'checked' : ''} onchange="barcodeToggleItem('${(typeof escapeJsAttr === 'function' ? escapeJsAttr(id) : escHtml(id))}', this.checked)" class="rounded shrink-0" />
            <div class="min-w-0">
              <div class="font-semibold text-slate-800 dark:text-slate-100 truncate">${escHtml(m.name || '-')}</div>
              <div class="font-mono text-[10px] text-slate-500">${escHtml(m.sku || '-')} • ${fmtRp(m.sellPrice)}</div>
            </div>
          </label>
          <input type="number" min="1" max="500" value="${qty}" ${checked ? '' : 'disabled'}
            onchange="barcodeSetItemQty('${(typeof escapeJsAttr === 'function' ? escapeJsAttr(id) : escHtml(id))}', this.value)"
            class="w-14 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-xs text-center tabular-nums disabled:opacity-40" />
        </div>
      `;
    }).join('') + (rows.length > maxShow ? `<div class="p-2 text-center text-[10px] text-slate-400">Menampilkan ${maxShow} dari ${rows.length} obat — ketik pencarian untuk mempersempit.</div>` : '');
    updateSummaryLabel();
  };

  function updateSummaryLabel() {
    let medCnt = 0;
    let totalLbl = 0;
    _bcSelection.forEach(q => { medCnt += 1; totalLbl += Math.max(1, Number(q) || 1); });
    const el = document.getElementById('bc-selected-summary');
    if (el) el.textContent = `${medCnt} obat • ${totalLbl} label`;
  }

  window.barcodeToggleItem = function(medId, isChecked) {
    const id = String(medId);
    if (isChecked) {
      const bulkQty = Math.max(1, Math.min(500, parseInt(document.getElementById('bc-bulk-qty')?.value, 10) || 1));
      _bcSelection.set(id, bulkQty);
    } else {
      _bcSelection.delete(id);
    }
    renderBarcodeMedPicker();
    renderBarcodePrintPreview();
  };

  window.barcodeSetItemQty = function(medId, val) {
    const id = String(medId);
    if (!_bcSelection.has(id)) return;
    const q = Math.max(1, Math.min(500, parseInt(val, 10) || 1));
    _bcSelection.set(id, q);
    updateSummaryLabel();
    renderBarcodePrintPreview();
  };

  window.barcodeSelectAllFiltered = function(selectAll) {
    if (!selectAll) {
      _bcSelection.clear();
    } else {
      const bulkQty = Math.max(1, Math.min(500, parseInt(document.getElementById('bc-bulk-qty')?.value, 10) || 1));
      getFilteredMeds().slice(0, 100).forEach(m => {
        if (sanitizeCode128B(m.sku)) _bcSelection.set(String(m.id), bulkQty);
      });
    }
    renderBarcodeMedPicker();
    renderBarcodePrintPreview();
  };

  window.barcodeApplyBulkQty = function() {
    const bulkQty = Math.max(1, Math.min(500, parseInt(document.getElementById('bc-bulk-qty')?.value, 10) || 1));
    _bcSelection.forEach((_, k) => _bcSelection.set(k, bulkQty));
    renderBarcodeMedPicker();
    renderBarcodePrintPreview();
  };

  function buildLabelCardHtml(med, opts) {
    const storeName = getStoreName();
    const paper = opts.paper;
    const svg = window.generateCode128Svg(med.sku || '', {
      barHeight: opts.barHeight,
      fontSize: paper === 'label-40x30' ? 9 : 11,
      moduleWidth: 2,
      quiet: 8,
      showText: true
    });
    const priceText = `${fmtRp(med.sellPrice)}${opts.showUnit && med.unit ? ' / ' + escHtml(med.unit) : ''}`;
    let padStyle = 'padding:3mm 2.5mm;';
    let nameSize = 'font-size:10px;';
    let storeSize = 'font-size:8px;';
    let priceSize = 'font-size:10px;';
    let cardDim = 'width:100%;max-width:74mm;border:1px dashed #cbd5e1;border-radius:4px;';
    if (paper === 'label-50x30') {
      padStyle = 'padding:1.8mm 2mm;';
      nameSize = 'font-size:8.5px;';
      storeSize = 'font-size:7px;';
      priceSize = 'font-size:9px;';
      cardDim = 'width:50mm;min-height:28mm;border:1px dashed #cbd5e1;';
    } else if (paper === 'label-40x30') {
      padStyle = 'padding:1.5mm 1.5mm;';
      nameSize = 'font-size:7.5px;';
      storeSize = 'font-size:6.5px;';
      priceSize = 'font-size:8px;';
      cardDim = 'width:40mm;min-height:28mm;border:1px dashed #cbd5e1;';
    } else if (paper === 'thermal-58') {
      padStyle = 'padding:2mm 1.5mm;';
      nameSize = 'font-size:9px;';
      storeSize = 'font-size:7.5px;';
      priceSize = 'font-size:9.5px;';
      cardDim = 'width:54mm;border-bottom:1px dashed #94a3b8;';
    } else if (paper === 'thermal-80') {
      padStyle = 'padding:2.5mm 2mm;';
      cardDim = 'width:74mm;border-bottom:1px dashed #94a3b8;';
    } else if (paper === 'a4-grid') {
      padStyle = 'padding:2.5mm 2mm;';
      nameSize = 'font-size:9px;';
      storeSize = 'font-size:7.5px;';
      priceSize = 'font-size:9.5px;';
      cardDim = 'width:100%;border:1px dashed #94a3b8;border-radius:4px;';
    }
    const clsBorder = opts.forPrint && (paper === 'label-50x30' || paper === 'label-40x30') ? 'border:none;' : '';
    const pageBreak = opts.forPrint && (paper === 'label-50x30' || paper === 'label-40x30') && !opts.isLast ? ' bc-page-break' : '';
    return `
      <div class="bc-print-item${pageBreak}" style="background:#fff;color:#000;text-align:center;box-sizing:border-box;${cardDim}${padStyle}${clsBorder}">
        ${opts.showStore ? `<div style="${storeSize}font-weight:700;text-transform:uppercase;letter-spacing:0.3px;line-height:1.15;margin-bottom:1px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">${escHtml(storeName)}</div>` : ''}
        ${opts.showName ? `<div style="${nameSize}font-weight:700;line-height:1.15;margin-bottom:2px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">${escHtml(med.name || '-')}</div>` : ''}
        <div class="bc-svg-box" style="margin:0 auto;">${svg}</div>
        ${opts.showPrice ? `<div style="${priceSize}font-weight:800;line-height:1.2;margin-top:1px;">${priceText}</div>` : ''}
      </div>
    `;
  }

  function collectBarcodeItems() {
    const medMap = new Map(getAllMeds().map(m => [String(m.id), m]));
    const items = [];
    _bcSelection.forEach((qty, id) => {
      const m = medMap.get(id);
      if (!m || !sanitizeCode128B(m.sku)) return;
      const n = Math.max(1, Math.min(500, parseInt(qty, 10) || 1));
      for (let i = 0; i < n; i++) items.push(m);
    });
    return items;
  }

  function getPrintOpts() {
    return {
      paper: String(document.getElementById('bc-paper-size')?.value || 'label-50x30'),
      barHeight: Number(document.getElementById('bc-height-preset')?.value) || 44,
      showStore: Boolean(document.getElementById('bc-opt-store')?.checked),
      showName: Boolean(document.getElementById('bc-opt-name')?.checked),
      showPrice: Boolean(document.getElementById('bc-opt-price')?.checked),
      showUnit: Boolean(document.getElementById('bc-opt-unit')?.checked)
    };
  }

  window.renderBarcodePrintPreview = function() {
    const area = document.getElementById('bc-preview-area');
    const note = document.getElementById('bc-preview-note');
    if (!area) return;
    const items = collectBarcodeItems();
    updateSummaryLabel();
    if (!items.length) {
      area.innerHTML = '<div class="h-full min-h-[200px] flex items-center justify-center text-xs text-slate-400">Pilih minimal satu obat yang memiliki SKU valid.</div>';
      if (note) note.textContent = '0 label';
      return;
    }
    const opts = getPrintOpts();
    const maxPreview = 60;
    const shown = items.slice(0, maxPreview);
    if (note) note.textContent = items.length > maxPreview ? `Menampilkan ${maxPreview} dari ${items.length} label` : `${items.length} label siap cetak`;

    const gridCls = opts.paper === 'a4-grid'
      ? 'display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;'
      : 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;';
    area.innerHTML = `<div style="${gridCls}">${shown.map((m, idx) => buildLabelCardHtml(m, { ...opts, forPrint: false, isLast: idx === shown.length - 1 })).join('')}</div>`;
  };

  window.openBarcodePrintModal = function(medId = null) {
    const modal = document.getElementById('barcode-print-modal');
    if (!modal) return;
    _bcSelection.clear();
    const searchEl = document.getElementById('bc-search-input');
    if (searchEl) searchEl.value = '';
    if (medId) {
      const m = getAllMeds().find(x => String(x.id) === String(medId));
      if (m && sanitizeCode128B(m.sku)) {
        _bcSelection.set(String(m.id), 1);
      }
    }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderBarcodeMedPicker();
    renderBarcodePrintPreview();
  };

  window.closeBarcodePrintModal = function() {
    const modal = document.getElementById('barcode-print-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };

  window.printBarcodeLabels = function() {
    const items = collectBarcodeItems();
    if (!items.length) {
      if (typeof showToast === 'function') showToast('Pilih minimal satu obat untuk mencetak barcode.', 'error');
      return;
    }
    const opts = getPrintOpts();
    const sheet = document.getElementById('print-report-sheet');
    if (!sheet) return;
    const prevTitle = document.title;
    document.title = ' ';
    const modeClasses = [
      'print-mode-thermal-58', 'print-mode-thermal-80',
      'print-mode-barcode-58', 'print-mode-barcode-80',
      'print-mode-barcode-label-50x30', 'print-mode-barcode-label-40x30',
      'print-mode-barcode-a4'
    ];
    sheet.classList.remove(...modeClasses);
    let innerHtml = '';
    if (opts.paper === 'a4-grid') {
      sheet.classList.add('print-mode-barcode-a4');
      innerHtml = `<div class="bc-a4-grid">${items.map((m, idx) => buildLabelCardHtml(m, { ...opts, forPrint: true, isLast: idx === items.length - 1 })).join('')}</div>`;
    } else if (opts.paper === 'label-50x30') {
      sheet.classList.add('print-mode-barcode-label-50x30');
      innerHtml = items.map((m, idx) => buildLabelCardHtml(m, { ...opts, forPrint: true, isLast: idx === items.length - 1 })).join('');
    } else if (opts.paper === 'label-40x30') {
      sheet.classList.add('print-mode-barcode-label-40x30');
      innerHtml = items.map((m, idx) => buildLabelCardHtml(m, { ...opts, forPrint: true, isLast: idx === items.length - 1 })).join('');
    } else if (opts.paper === 'thermal-58') {
      sheet.classList.add('print-mode-barcode-58');
      innerHtml = items.map((m, idx) => buildLabelCardHtml(m, { ...opts, forPrint: true, isLast: idx === items.length - 1 })).join('');
    } else {
      sheet.classList.add('print-mode-barcode-80');
      innerHtml = items.map((m, idx) => buildLabelCardHtml(m, { ...opts, forPrint: true, isLast: idx === items.length - 1 })).join('');
    }
    sheet.innerHTML = innerHtml;
    sheet.classList.remove('hidden');
    setTimeout(() => {
      window.print();
      sheet.classList.add('hidden');
      sheet.classList.remove(...modeClasses);
      document.title = prevTitle;
      if (typeof window.recordAuditLog === 'function') {
        window.recordAuditLog('Cetak Barcode SKU', `${items.length} label (${opts.paper})`);
      }
    }, 60);
  };

  window.handleSoSearchKeydown = function(event) {
    if (!event || event.key !== 'Enter') return;
    const inp = document.getElementById('so-search-input');
    const q = String(inp?.value || '').trim().toLowerCase();
    if (!q) return;
    event.preventDefault();
    if (typeof renderStockOpnameTable === 'function') renderStockOpnameTable();
    const match = getAllMeds().find(m => String(m.sku || '').trim().toLowerCase() === q);
    if (match) {
      setTimeout(() => {
        const exactSel = `#so-table-tbody tr[data-so-med-id="${CSS.escape(String(match.id))}"] input[type="number"]:not([disabled])`;
        const phys = document.querySelector(exactSel) || document.querySelector(`#so-table-tbody input[type="number"]:not([disabled])`);
        if (phys) { phys.focus(); phys.select?.(); }
      }, 60);
      if (typeof showToast === 'function') showToast(`SKU ditemukan: ${match.name}`, 'info');
    }
  };
})();


/* ===== MODUL SHIFT PEGAWAI (Custom 1/2/3 Shift & Serah Terima Kas) ===== */
(function () {
  window.__shiftConfig = {
    count: 3,
    shifts: [
      { name: 'Pagi', start: '07:00', end: '14:00' },
      { name: 'Sore', start: '14:00', end: '21:00' },
      { name: 'Malam', start: '21:00', end: '07:00' }
    ]
  };
  window.__activeEmployeeShift = null;
  window.__activeEmployeeShiftName = '';

  const fmtRp = (n) => (typeof formatRupiah === 'function' ? formatRupiah(Number(n) || 0) : ('Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.renderShiftConfigInputs = function () {
    const cnt = Math.min(3, Math.max(1, parseInt(document.getElementById('sh-cfg-count')?.value || '3', 10) || 3));
    const box = document.getElementById('sh-cfg-list');
    if (!box) return;
    const cur = Array.isArray(window.__shiftConfig?.shifts) ? window.__shiftConfig.shifts : [];
    let html = '';
    for (let i = 0; i < cnt; i++) {
      const sh = cur[i] || { name: `Shift ${i + 1}`, start: i === 0 ? '07:00' : (i === 1 ? '14:00' : '21:00'), end: i === 0 ? '14:00' : (i === 1 ? '21:00' : '07:00') };
      html += `<div class="grid grid-cols-12 gap-1.5 items-center">
        <input id="sh-cfg-name-${i}" type="text" value="${esc(sh.name)}" class="col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1.5 text-xs" placeholder="Nama Shift" />
        <input id="sh-cfg-start-${i}" type="time" value="${esc(sh.start)}" class="col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1.5 text-xs" />
        <span class="col-span-1 text-center text-slate-400">-</span>
        <input id="sh-cfg-end-${i}" type="time" value="${esc(sh.end)}" class="col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1.5 text-xs" />
      </div>`;
    }
    box.innerHTML = html;
  };

  function _inferShiftNameByLocalTime(cfg) {
    const arr = Array.isArray(cfg?.shifts) ? cfg.shifts : [];
    if (!arr.length) return 'Pagi';
    const now = new Date();
    const curMin = now.getHours() * 60 + now.getMinutes();
    const toMin = (hm, fb) => {
      const m = String(hm || '').match(/^(\d{2}):(\d{2})/);
      return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : fb;
    };
    for (const sh of arr) {
      const st = toMin(sh.start, 420);
      const en = toMin(sh.end, 840);
      if (st === en) return sh.name || 'Shift 1';
      if (st < en) {
        if (curMin >= st && curMin < en) return sh.name || 'Shift 1';
      } else {
        if (curMin >= st || curMin < en) return sh.name || 'Malam';
      }
    }
    return arr[0].name || 'Pagi';
  }
  window.inferShiftNameByLocalTime = _inferShiftNameByLocalTime;

  window.syncPosServiceStaffWithActiveShift = function (activeShift) {
    const emp = String(activeShift?.employee_name || '').trim();
    if (!emp) return;
    const sel = document.getElementById('pos-service-staff');
    if (!sel) return;
    const opts = Array.from(sel.options || []);
    const matched = opts.find(o => String(o.value || '').trim().toLowerCase() === emp.toLowerCase());
    if (matched) {
      sel.value = matched.value;
    } else {
      const opt = document.createElement('option');
      opt.value = emp;
      opt.textContent = emp;
      sel.appendChild(opt);
      sel.value = emp;
    }
  };

  window.updateShiftCloseDiffPreview = function () {
    const el = document.getElementById('sh-close-diff-preview');
    const act = window.__activeEmployeeShift;
    if (!el || !act) return;
    const expected = Math.round(Number(act.expected_cash) || 0);
    const rawVal = document.getElementById('sh-close-cash')?.value;
    const closing = (rawVal === '' || rawVal === null || rawVal === undefined) ? 0 : (parseFloat(rawVal) || 0);
    const diff = Math.round(closing - expected);
    if (Math.abs(diff) < 1) {
      el.textContent = 'Selisih: Rp 0 (Pas)';
      el.className = 'text-[11px] font-semibold mt-1 text-emerald-600 dark:text-emerald-400 tabular-nums';
    } else if (diff > 0) {
      el.textContent = `Selisih: +${fmtRp(diff)} (Lebih)`;
      el.className = 'text-[11px] font-semibold mt-1 text-sky-600 dark:text-sky-400 tabular-nums';
    } else {
      el.textContent = `Selisih: ${fmtRp(diff)} (Kurang)`;
      el.className = 'text-[11px] font-semibold mt-1 text-rose-600 dark:text-rose-400 tabular-nums';
    }
  };

  window.saveShiftConfig = async function () {
    const cnt = Math.min(3, Math.max(1, parseInt(document.getElementById('sh-cfg-count')?.value || '3', 10) || 3));
    const shifts = [];
    for (let i = 0; i < cnt; i++) {
      shifts.push({
        name: String(document.getElementById(`sh-cfg-name-${i}`)?.value || `Shift ${i + 1}`).trim(),
        start: String(document.getElementById(`sh-cfg-start-${i}`)?.value || '07:00').trim(),
        end: String(document.getElementById(`sh-cfg-end-${i}`)?.value || '15:00').trim()
      });
    }
    const actor = (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '') || (state?.settings?.apotekerName || 'Admin/Apoteker');
    try {
      const resp = await fetch('/api/shifts/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: cnt, shifts, actor })
      });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal menyimpan');
      window.__shiftConfig = data.config;
      if (typeof showToast === 'function') showToast('Pengaturan jam shift berhasil disimpan.', 'success');
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
      window.loadShiftsView();
    } catch (e) {
      if (typeof showToast === 'function') showToast('Gagal menyimpan shift: ' + e.message, 'error');
    }
  };

// Pengaturan Wajib Buka Shift & Peringatan (v29)
window.showShiftRequiredModal = function (sourceLabel) {
  const msgEl = document.getElementById('shift-required-msg');
  if (msgEl) {
    const src = sourceLabel === 'REMOTE' ? ' melalui Remote HP' : '';
    msgEl.innerHTML = `Fitur wajib shift sedang aktif. Silakan buka shift terlebih dahulu di menu <strong>Shift Pegawai</strong> sebelum memasukkan obat ke keranjang${src}.`;
  }
  const modal = document.getElementById('shift-required-modal');
  if (modal) {
    modal.classList.remove('hidden');
  } else if (typeof showToast === 'function') {
    showToast('Shift belum dibuka. Buka shift terlebih dahulu di menu Shift Pegawai.', 'error');
  }
};

window.closeShiftRequiredModal = function () {
  document.getElementById('shift-required-modal')?.classList.add('hidden');
};

window.goToShiftMenuFromModal = function () {
  window.closeShiftRequiredModal();
  if (typeof switchView === 'function') switchView('shifts');
};

window.ensureShiftOpenForCart = function (sourceLabel) {
  if (!state?.settings?.requireOpenShift) return true;
  if (window.__activeEmployeeShift && String(window.__activeEmployeeShift.status || '').toLowerCase() === 'open') {
    return true;
  }
  // Coba sinkronisasi cepat status shift aktif dari server (async untuk panggilan berikutnya)
  try {
    fetch('/api/shifts', { cache: 'no-store' }).then(r => r.json()).then(d => {
      if (d && d.ok) {
        window.__activeEmployeeShift = d.active || null;
        window.__activeEmployeeShiftName = d.active ? (d.active.shift_name || '') : '';
        if (d.active && typeof window.syncPosServiceStaffWithActiveShift === 'function') {
          window.syncPosServiceStaffWithActiveShift(d.active);
        }
      }
    }).catch(() => {});
  } catch (_) {}
  window.showShiftRequiredModal(sourceLabel || 'PC');
  return false;
};

  window.loadShiftsView = async function () {
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const resp = await fetch('/api/shifts', { cache: 'no-store' });
      const data = await resp.json();
      if (!data.ok) return;
      if (data.config) window.__shiftConfig = data.config;
      window.__activeEmployeeShift = data.active || null;
      window.__activeEmployeeShiftName = data.active ? data.active.shift_name : '';
      if (typeof window.pushCartToRemoteNow === 'function') window.pushCartToRemoteNow(true);

      const cntEl = document.getElementById('sh-cfg-count');
      if (cntEl && window.__shiftConfig?.count) cntEl.value = String(window.__shiftConfig.count);
      window.renderShiftConfigInputs();

      const empSel = document.getElementById('sh-open-employee');
      if (empSel) {
        const _esc = (typeof escapeHtml === 'function') ? escapeHtml : (s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
        const list = (typeof getStaffOptionsList === 'function') ? getStaffOptionsList() : [];
        const entries = Array.isArray(state?.settings?.ttkStaffEntries) ? state.settings.ttkStaffEntries : [];
        const noteMap = new Map(entries.map(e => [String(e.name || '').trim().toLowerCase(), String(e.note || '').trim()]));
        empSel.innerHTML = list.map(n => {
          const note = noteMap.get(String(n || '').trim().toLowerCase()) || '';
          const label = note ? `${n} (${note})` : n;
          return `<option value="${_esc(n)}">${_esc(label)}</option>`;
        }).join('');
      }
      const shSel = document.getElementById('sh-open-name');
      if (shSel) {
        const arr = window.__shiftConfig?.shifts || [];
        shSel.innerHTML = arr.map(s => `<option value="${esc(s.name)}">${esc(s.name)} (${esc(s.start)}-${esc(s.end)})</option>`).join('');
        const inferred = _inferShiftNameByLocalTime(window.__shiftConfig);
        if (arr.some(s => s.name === inferred)) shSel.value = inferred;
      }

      const act = window.__activeEmployeeShift;
      if (act && typeof window.syncPosServiceStaffWithActiveShift === 'function') {
        window.syncPosServiceStaffWithActiveShift(act);
      }
      const badge = document.getElementById('shift-status-badge');
      const sumBox = document.getElementById('shift-active-summary');
      const openForm = document.getElementById('shift-open-form');
      const closeForm = document.getElementById('shift-close-form');
      if (act) {
        if (badge) { badge.textContent = `Aktif: ${act.shift_name} (${act.employee_name})`; badge.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'; }
        sumBox?.classList.remove('hidden');
        openForm?.classList.add('hidden');
        closeForm?.classList.remove('hidden');
        document.getElementById('sh-act-who').textContent = `${act.shift_name} • ${act.employee_name}`;
        document.getElementById('sh-act-cash').textContent = fmtRp((Number(act.opening_cash) || 0) + (Number(act.cash_sales) || 0));
        document.getElementById('sh-act-noncash').textContent = fmtRp(act.non_cash_sales || 0);
        const piuCardEl = document.getElementById('sh-act-piutang');
        if (piuCardEl) piuCardEl.textContent = fmtRp(act.piutang_total || 0);
        const expCardEl = document.getElementById('sh-act-expenses');
        if (expCardEl) expCardEl.textContent = fmtRp(act.cash_expenses || 0);
        document.getElementById('sh-act-expected').textContent = fmtRp(act.expected_cash || 0);
        const closeIn = document.getElementById('sh-close-cash');
        if (closeIn && document.activeElement !== closeIn) {
          const prevAuto = closeIn.dataset.autoVal || '';
          const nextAuto = String(Math.round(Number(act.expected_cash) || 0));
          if (!closeIn.value || Number(closeIn.value) === 0 || closeIn.value === prevAuto) {
            closeIn.value = nextAuto;
          }
          closeIn.dataset.autoVal = nextAuto;
        }
        window.updateShiftCloseDiffPreview();
      } else {
        if (badge) { badge.textContent = 'Belum Ada Shift Aktif'; badge.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'; }
        sumBox?.classList.add('hidden');
        openForm?.classList.remove('hidden');
        closeForm?.classList.add('hidden');
      }

      window.__shiftHistoryRows = Array.isArray(data.shifts) ? data.shifts : [];
      if (!window.__shiftHistoryPage) window.__shiftHistoryPage = 1;
      window.renderShiftHistoryTable();
    } catch (e) {
      console.error('loadShiftsView error:', e);
    }
  };

  let _shiftOpenInFlight = false;
  window.openEmployeeShift = async function () {
    if (_shiftOpenInFlight) return;
    const emp = document.getElementById('sh-open-employee')?.value || 'Admin/Kasir';
    const name = document.getElementById('sh-open-name')?.value || _inferShiftNameByLocalTime(window.__shiftConfig);
    const rawCash = document.getElementById('sh-open-cash')?.value;
    const cash = (rawCash === '' || rawCash === null || rawCash === undefined) ? 0 : Number(rawCash);
    if (!Number.isFinite(cash) || cash < 0) {
      if (typeof showToast === 'function') showToast('Modal kas awal tidak boleh negatif.', 'error');
      return;
    }
    const notes = String(document.getElementById('sh-open-notes')?.value || '').trim();
    _shiftOpenInFlight = true;
    const btn = document.getElementById('btn-open-shift');
    if (btn) btn.disabled = true;
    try {
      const resp = await fetch('/api/shifts/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employee_name: emp, shift_name: name, opening_cash: cash, handover_notes: notes })
      });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal membuka shift');
      const noteEl = document.getElementById('sh-open-notes');
      const cashEl = document.getElementById('sh-open-cash');
      if (noteEl) noteEl.value = '';
      if (cashEl) cashEl.value = '0';
      if (typeof window.syncPosServiceStaffWithActiveShift === 'function') {
        window.syncPosServiceStaffWithActiveShift({ employee_name: emp });
      }
      if (typeof showToast === 'function') showToast(`Shift ${data.shift_name} (${emp}) berhasil dibuka.`, 'success');
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
      await window.loadShiftsView();
    } catch (e) {
      if (typeof showToast === 'function') showToast(e.message, 'error');
    } finally {
      _shiftOpenInFlight = false;
      if (btn) btn.disabled = false;
    }
  };

  let _shiftCloseInFlight = false;
  window.closeEmployeeShift = function () {
    if (_shiftCloseInFlight) return;
    const act = window.__activeEmployeeShift;
    if (!act) {
      if (typeof showToast === 'function') showToast('Tidak ada shift aktif untuk ditutup.', 'error');
      return;
    }
    const rawCash = document.getElementById('sh-close-cash')?.value;
    const cash = (rawCash === '' || rawCash === null || rawCash === undefined) ? 0 : Number(rawCash);
    if (!Number.isFinite(cash) || cash < 0) {
      if (typeof showToast === 'function') showToast('Nominal kas fisik akhir tidak boleh negatif.', 'error');
      return;
    }
    const notes = String(document.getElementById('sh-close-notes')?.value || '').trim();
    const expected = Math.round(Number(act.expected_cash) || 0);
    const diff = Math.round(cash - expected);
    const diffTxt = Math.abs(diff) < 1 ? 'Rp 0 (Pas)' : (diff > 0 ? `+${fmtRp(diff)} (Lebih)` : `${fmtRp(diff)} (Kurang)`);

    const doClose = async () => {
      if (_shiftCloseInFlight) return;
      _shiftCloseInFlight = true;
      const btn = document.getElementById('btn-close-shift');
      if (btn) btn.disabled = true;
      try {
        if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
          try { await window.ApotekSQLite.syncNow(); } catch (_) {}
        }
        const resp = await fetch('/api/shifts/close', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: act?.id || '', closing_cash: cash, handover_notes: notes })
        });
        const data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Gagal menutup shift');
        const closeNotesEl = document.getElementById('sh-close-notes');
        const closeCashEl = document.getElementById('sh-close-cash');
        if (closeNotesEl) closeNotesEl.value = '';
        if (closeCashEl) { closeCashEl.value = '0'; delete closeCashEl.dataset.autoVal; }
        if (typeof showToast === 'function') showToast(`Shift ditutup. Selisih kas: ${fmtRp(data.cash_diff)}`, 'success');
        if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
        await window.loadShiftsView();
      } catch (e) {
        if (typeof showToast === 'function') showToast(e.message, 'error');
      } finally {
        _shiftCloseInFlight = false;
        if (btn) btn.disabled = false;
      }
    };

    const msg = `Tutup shift ${act.shift_name} (${act.employee_name})?
Kas Sistem: ${fmtRp(expected)} • Kas Fisik: ${fmtRp(cash)} • Selisih: ${diffTxt}.`;
    if (typeof requestConfirmAction === 'function') {
      requestConfirmAction('Konfirmasi Tutup Shift & Serah Terima', msg, doClose, Math.abs(diff) >= 1 ? 'warning' : 'primary');
    } else if (window.confirm(msg)) {
      doClose();
    }
  };
})();


/* ===== MODUL HITUNG TARGET OMSET & BEP ===== */
(function () {
  let _toRealOmset = 0;
  let _toRealGrossProfit = 0;
  let _toActualMarginPct = null;
  let _toTxCount = 0;
  let _toPphPct = 0;
  let _toDaysInMonth = 30;
  let _toLoadedMonth = '';

  const fmtRp = (n) => (typeof formatRupiah === 'function' ? formatRupiah(Number(n) || 0) : ('Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')));

  function _getDaysInMonth(ym) {
    const m = String(ym || '').match(/^(\d{4})-(\d{2})$/);
    if (!m) return 30;
    return new Date(Number(m[1]), Number(m[2]), 0).getDate();
  }

  function _getRemainingWorkDays(ym, workDays, daysInMonth) {
    const now = new Date();
    const curYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    if (!ym || ym > curYm) return { mode: 'future', rem: workDays };
    if (ym < curYm) return { mode: 'past', rem: 0 };
    const remCal = Math.max(1, daysInMonth - now.getDate() + 1);
    const scaled = workDays >= daysInMonth
      ? remCal
      : Math.max(1, Math.min(workDays, Math.round(remCal * (workDays / Math.max(1, daysInMonth)))));
    return { mode: 'current', rem: scaled };
  }

  window.recalcTargetOmset = function () {
    const ym = document.getElementById('to-month')?.value || _toLoadedMonth;
    const dim = _getDaysInMonth(ym) || _toDaysInMonth || 30;
    const dIn = document.getElementById('to-input-days');
    if (dIn) dIn.max = String(dim);

    const target = Math.max(0, parseFloat(document.getElementById('to-input-target')?.value || '0') || 0);
    const margin = Math.min(95, Math.max(1, parseFloat(document.getElementById('to-input-margin')?.value || '25') || 25));
    const days = Math.min(dim, Math.max(1, parseInt(dIn?.value || String(dim), 10) || dim));
    const exp = Math.max(0, parseFloat(document.getElementById('to-bep-expense')?.value || '0') || 0);
    const profit = Math.max(0, parseFloat(document.getElementById('to-bep-profit')?.value || '0') || 0);

    const gap = Math.max(0, target - _toRealOmset);
    const surplus = target > 0 ? Math.max(0, _toRealOmset - target) : 0;
    const rawPct = target > 0 ? (_toRealOmset / target) * 100 : 0;
    const barPct = Math.min(100, Math.max(0, rawPct));
    const remInfo = _getRemainingWorkDays(ym, days, dim);

    const effMargin = margin - _toPphPct;
    const marginValid = effMargin > 0.0001;
    const bep = marginValid ? (exp / (effMargin / 100)) : null;
    const needed = marginValid ? ((exp + profit) / (effMargin / 100)) : null;

    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('to-kpi-target', fmtRp(target));
    setT('to-kpi-real', fmtRp(_toRealOmset));
    setT('to-kpi-tx', `${Number(_toTxCount || 0).toLocaleString('id-ID')} transaksi • Laba kotor ${fmtRp(_toRealGrossProfit)}`);

    if (target > 0 && surplus > 0) {
      setT('to-kpi-gap-label', 'Surplus di Atas Target');
      setT('to-kpi-gap', `+${fmtRp(surplus)}`);
      setT('to-kpi-daily-need', 'Target bulanan telah terlampaui');
    } else {
      setT('to-kpi-gap-label', 'Kekurangan Target');
      setT('to-kpi-gap', fmtRp(gap));
      if (target <= 0) {
        setT('to-kpi-daily-need', 'Tetapkan target bulanan terlebih dahulu');
      } else if (gap <= 0) {
        setT('to-kpi-daily-need', 'Target bulanan tercapai tepat');
      } else if (remInfo.mode === 'past') {
        setT('to-kpi-daily-need', 'Bulan telah berakhir');
      } else if (remInfo.mode === 'current') {
        setT('to-kpi-daily-need', `${fmtRp(gap / remInfo.rem)} / hari (sisa ${remInfo.rem} hari kerja)`);
      } else {
        setT('to-kpi-daily-need', `${fmtRp(gap / days)} / hari (${days} hari kerja)`);
      }
    }

    setT('to-kpi-pct', `${rawPct.toFixed(1)}%`);
    const bar = document.getElementById('to-progress-bar');
    if (bar) bar.style.width = `${barPct.toFixed(1)}%`;

    const dailyTarget = target / days;
    const weeklyTarget = days >= 7 ? (dailyTarget * 7) : target;
    setT('to-calc-daily', fmtRp(dailyTarget));
    setT('to-calc-weekly', fmtRp(weeklyTarget));
    setT('to-calc-gp', fmtRp(target * (margin / 100)));

    const actEl = document.getElementById('to-actual-margin');
    const actBtn = document.getElementById('to-btn-use-actual-margin');
    if (actEl) {
      if (_toActualMarginPct !== null && Number.isFinite(_toActualMarginPct)) {
        actEl.textContent = `${_toActualMarginPct.toFixed(1)}%`;
        if (actBtn) actBtn.classList.toggle('hidden', _toActualMarginPct < 1 || _toActualMarginPct > 95);
      } else {
        actEl.textContent = 'Belum ada penjualan';
        if (actBtn) actBtn.classList.add('hidden');
      }
    }

    const pphNote = document.getElementById('to-bep-pph-note');
    if (pphNote) {
      if (_toPphPct > 0) {
        const pphStr = String(_toPphPct).replace('.', ',');
        pphNote.textContent = marginValid
          ? `Memperhitungkan PPh Final ${pphStr}% (margin efektif: ${effMargin.toFixed(1).replace('.', ',')}%)`
          : `Margin (${margin}%) tidak boleh ≤ PPh Final (${pphStr}%)`;
        pphNote.classList.remove('hidden');
      } else {
        pphNote.classList.add('hidden');
      }
    }

    if (marginValid) {
      setT('to-out-bep', fmtRp(bep));
      setT('to-out-needed', fmtRp(needed));
      setT('to-out-needed-day', fmtRp(needed / days));
    } else {
      setT('to-out-bep', 'Margin ≤ PPh Final');
      setT('to-out-needed', 'Margin ≤ PPh Final');
      setT('to-out-needed-day', '-');
    }
  };

  window.applyActualMarginToTarget = function () {
    if (_toActualMarginPct === null || !Number.isFinite(_toActualMarginPct)) return;
    const clamped = Math.min(95, Math.max(1, Math.round(_toActualMarginPct * 10) / 10));
    const mIn = document.getElementById('to-input-margin');
    if (mIn) mIn.value = String(clamped);
    window.recalcTargetOmset();
    if (typeof showToast === 'function') showToast(`Margin diisi sesuai realisasi aktual (${clamped}%).`, 'info');
  };

  window.applyCalculatedTarget = function () {
    const margin = Math.min(95, Math.max(1, parseFloat(document.getElementById('to-input-margin')?.value || '25') || 25));
    const effMargin = margin - _toPphPct;
    if (effMargin <= 0.0001) {
      if (typeof showToast === 'function') showToast('Margin laba harus lebih besar dari tarif PPh Final.', 'error');
      return;
    }
    const exp = Math.max(0, parseFloat(document.getElementById('to-bep-expense')?.value || '0') || 0);
    const profit = Math.max(0, parseFloat(document.getElementById('to-bep-profit')?.value || '0') || 0);
    const needed = Math.round((exp + profit) / (effMargin / 100));
    const el = document.getElementById('to-input-target');
    if (el) el.value = String(needed);
    window.recalcTargetOmset();
    if (typeof showToast === 'function') showToast(`Target omset diisi ${fmtRp(needed)}. Klik "Simpan Target" untuk menyimpan.`, 'info');
  };

  let _toReqSeq = 0;
  window.loadTargetOmsetView = async function () {
    const reqId = ++_toReqSeq;
    const mEl = document.getElementById('to-month');
    const now = new Date();
    const curYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    if (mEl && !mEl.value) mEl.value = curYm;
    const ym = (mEl && mEl.value) ? mEl.value : curYm;
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      if (reqId !== _toReqSeq) return;
      const resp = await fetch(`/api/target-omset?month=${encodeURIComponent(ym)}`, { cache: 'no-store' });
      const data = await resp.json();
      if (reqId !== _toReqSeq) return;
      if (!data.ok) return;
      _toLoadedMonth = data.month || ym;
      _toDaysInMonth = Number(data.days_in_month) || _getDaysInMonth(_toLoadedMonth);
      _toRealOmset = Number(data.real_omset) || 0;
      _toRealGrossProfit = Number(data.real_gross_profit) || 0;
      _toActualMarginPct = (data.actual_margin_pct !== null && data.actual_margin_pct !== undefined) ? Number(data.actual_margin_pct) : null;
      _toTxCount = Number(data.tx_count) || 0;
      _toPphPct = Math.max(0, Number(data.pph_final_pct) || 0);

      const tIn = document.getElementById('to-input-target');
      const mIn = document.getElementById('to-input-margin');
      const dIn = document.getElementById('to-input-days');
      const eIn = document.getElementById('to-bep-expense');
      const pIn = document.getElementById('to-bep-profit');
      if (tIn) tIn.value = String(Math.round(Number(data.target) || 0));
      if (mIn) mIn.value = String(Number(data.margin_pct) || 25);
      if (dIn) {
        dIn.max = String(_toDaysInMonth);
        dIn.value = String(Number(data.work_days) || _toDaysInMonth);
      }
      if (eIn) eIn.value = String(Math.round(Math.max(0, Number(data.expenses) || 0)));
      if (pIn && data.target_profit !== null && data.target_profit !== undefined) {
        pIn.value = String(Math.round(Math.max(0, Number(data.target_profit) || 0)));
      }
      window.recalcTargetOmset();
    } catch (e) {
      console.error('loadTargetOmsetView error:', e);
    }
  };

  let _toSaveInFlight = false;
  window.saveTargetOmset = async function () {
    if (_toSaveInFlight) return;
    const ym = document.getElementById('to-month')?.value || '';
    const dim = _getDaysInMonth(ym) || _toDaysInMonth || 30;
    const rawT = document.getElementById('to-input-target')?.value;
    const target = (rawT !== '' && rawT !== null && rawT !== undefined) ? Math.max(0, parseFloat(rawT) || 0) : 0;
    const margin_pct = Math.round(Math.min(95, Math.max(1, parseFloat(document.getElementById('to-input-margin')?.value || '25') || 25)) * 10) / 10;
    const work_days = Math.min(dim, Math.max(1, parseInt(document.getElementById('to-input-days')?.value || String(dim), 10) || dim));
    const rawP = document.getElementById('to-bep-profit')?.value;
    const target_profit = (rawP !== '' && rawP !== null && rawP !== undefined) ? Math.max(0, parseFloat(rawP) || 0) : 0;
    const actor = (typeof getActiveSessionStaffName === 'function' ? getActiveSessionStaffName() : '') || (state?.settings?.apotekerName || 'Admin/Apoteker');
    _toSaveInFlight = true;
    const saveBtn = document.getElementById('to-save-btn');
    if (saveBtn) saveBtn.disabled = true;
    try {
      const resp = await fetch('/api/target-omset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month: ym, target, margin_pct, work_days, target_profit, actor })
      });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal menyimpan');
      if (typeof showToast === 'function') showToast('Target omset & simulasi laba bulanan berhasil disimpan.', 'success');
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
      window.loadTargetOmsetView();
    } catch (e) {
      if (typeof showToast === 'function') showToast('Gagal menyimpan target: ' + e.message, 'error');
    } finally {
      _toSaveInFlight = false;
      if (saveBtn) saveBtn.disabled = false;
    }
  };
})();


/* ===== MODUL DEFEKTA OBAT & PBF TERMURAH 3 BULAN TERAKHIR ===== */
(function () {
  let _defRows = [];
  let _defMeta = {};
  let _defSearchTimer = null;
  let _defReqSeq = 0;

  const fmtRp = (n) => (typeof formatRupiah === 'function' ? formatRupiah(Number(n) || 0) : ('Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')));
  const fmtNum = (n, dec = 0) => { const d = Math.min(1, Math.max(0, Number(dec) || 0)); return (Number(n) || 0).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  const fmtQty = (n) => (Math.round((Number(n) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDateDisp = (iso) => {
    const s = String(iso || '').trim().slice(0, 10);
    if (!s) return '-';
    return typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(s) : s;
  };

  function _getDefektaParams() {
    const mm = (typeof getMinMaxGlobalParams === 'function') ? getMinMaxGlobalParams() : { leadTimeDays: 3, safetyDays: 2, cycleDays: 14, avgDays: 30 };
    const thRaw = parseInt(document.getElementById('def-threshold-days')?.value, 10);
    const thresholdDays = Number.isFinite(thRaw) ? Math.max(1, Math.min(365, thRaw)) : 7;
    return {
      q: String(document.getElementById('def-search')?.value || '').trim(),
      urgency: String(document.getElementById('def-urgency')?.value || '').trim(),
      abc_class: String(document.getElementById('def-abc')?.value || '').trim(),
      category: String(document.getElementById('def-category')?.value || '').trim(),
      supplier: String(document.getElementById('def-supplier')?.value || '').trim(),
      sales_days: String(mm.avgDays || 30),
      lead_days: String(mm.leadTimeDays),
      safety_days: String(mm.safetyDays),
      cycle_days: String(mm.cycleDays),
      threshold_days: String(thresholdDays),
    };
  }

  function _renderDefektaTablePageImpl() {
    const tb = document.getElementById('defekta-tbody');
    if (!tb) return;
    const tbl = tb.closest('table');
    const anchor = (tbl && tbl.parentElement) ? tbl.parentElement : tb.parentElement;
    let pagerEl = document.getElementById('defekta-pager-bar');
    if (anchor && !pagerEl) {
      pagerEl = document.createElement('div');
      pagerEl.id = 'defekta-pager-bar';
      pagerEl.className = 'px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300';
      anchor.insertAdjacentElement('afterend', pagerEl);
    }
    if (!_defRows.length) {
      tb.innerHTML = '<tr><td colspan="13" class="py-10 text-center text-slate-400">Tidak ada obat yang perlu distok ulang sesuai filter ini.</td></tr>';
      if (pagerEl) { pagerEl.innerHTML = ''; pagerEl.classList.add('hidden'); }
      return;
    }

    const paramsNow = _getDefektaParams();
    const filterKey = `${paramsNow.q}|${paramsNow.urgency}|${paramsNow.abc_class}|${paramsNow.category}|${paramsNow.supplier}|${paramsNow.threshold_days}|${paramsNow.sales_days}|${_defRows.length}`;
    const dp = window.__defektaPager || (window.__defektaPager = { page: 1, pageSize: 25, lastKey: '' });
    if (dp.lastKey !== filterKey) {
      dp.lastKey = filterKey;
      dp.page = 1;
    }
    const totalPages = Math.max(1, Math.ceil(_defRows.length / dp.pageSize));
    if (dp.page > totalPages) dp.page = totalPages;
    if (dp.page < 1) dp.page = 1;
    const startIdx = (dp.page - 1) * dp.pageSize;
    const pageSlice = _defRows.slice(startIdx, startIdx + dp.pageSize);
    const spMap = (typeof getActiveSpInfoMap === 'function') ? getActiveSpInfoMap() : null;
    const thDays = Number(_defMeta.threshold_days || paramsNow.threshold_days || 7);

    tb.innerHTML = pageSlice.map((r, localIdx) => {
      const idx = startIdx + localIdx;
      const paretoCls = r.abc_class === 'A'
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
        : (r.abc_class === 'B'
          ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300'
          : (r.abc_class === 'C'
            ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'));

      const stCls = r.status_key === 'habis'
        ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
        : (r.status_key === 'kritis'
          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
          : (r.status_key === 'min'
            ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300'
            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'));

      const dcTxt = r.stock <= 0 ? '0 hr' : (r.days_cover !== null && r.days_cover !== undefined ? `${fmtNum(r.days_cover, 1)} hr` : '-');
      const ordSub = r.unit_conversion > 1 && r.order_qty > 0
        ? `<div class="text-[10px] text-slate-400">${fmtQty(r.order_qty_purchase)} ${esc(r.purchase_unit)}</div>`
        : '';
      const cheapPbfHtml = r.cheapest_pbf_3m
        ? `<div class="font-semibold text-emerald-700 dark:text-emerald-300">${esc(r.cheapest_pbf_3m)}</div>
           <div class="text-[10px] text-slate-400">${esc(r.cheapest_phone_3m || r.cheapest_date_fmt)}${r.cheapest_phone_3m ? ' • ' + esc(r.cheapest_date_fmt) : ''}</div>`
        : '<span class="text-slate-400 text-[11px]">Belum ada riwayat 3 bln</span>';

      const lastPbfHtml = r.last_pbf
        ? `<div class="text-slate-700 dark:text-slate-200">${esc(r.last_pbf)}${r.last_outside_3m ? ' <span class="text-[9px] px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">&gt;3 bln</span>' : ''}</div>
           <div class="text-[10px] text-slate-400">${r.last_price > 0 ? fmtRp(r.last_price) : '-'} • ${esc(r.last_date_fmt)}</div>`
        : '<span class="text-slate-400 text-[11px]">-</span>';

      const cheapPriceHtml = r.cheapest_price_3m > 0
        ? `<div class="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">${fmtRp(r.cheapest_price_3m)}</div>${r.savings_per_unit > 0 ? `<div class="text-[10px] text-emerald-600">Hemat ${fmtRp(r.savings_per_unit)}</div>` : ''}`
        : '<span class="text-slate-400">-</span>';

      const spEntries = (spMap && typeof getActiveSpInfoForMedicine === 'function')
        ? getActiveSpInfoForMedicine({ id: r.id, sku: r.sku }, spMap)
        : [];
      const inSpBadge = spEntries.length
        ? `<div class="mt-0.5 flex flex-wrap gap-1">${spEntries.map(sp =>
            `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold ${sp.isDraft ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300' : 'bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300'}" title="${esc(sp.statusText)}">✓ ${esc(sp.label)}</span>`
          ).join('')}</div>`
        : '';

      const quickSpBtn = `<button type="button" onclick="window.reorderDefektaDirect(${idx})" title="Masukkan ke Draf Surat Pesanan sesuai saran order" class="px-2 py-1 rounded-lg text-[10px] font-bold ${spEntries.length ? 'border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40' : 'bg-emerald-600 hover:bg-emerald-700 text-white'} whitespace-nowrap cursor-pointer">${spEntries.length ? '+ SP Lagi' : '+ SP'}</button>`;
      const cmpBtn = r.pbf_count_3m > 0
        ? `<button type="button" onclick="window.openDefektaPbfModal(${idx})" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 whitespace-nowrap cursor-pointer">Banding (${r.pbf_count_3m})</button>`
        : '';

      return `<tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
        <td class="py-2 px-3">
          <div class="font-bold text-slate-900 dark:text-white">${esc(r.name)}</div>
          <div class="text-[10px] text-slate-400">${esc(r.sku || '-')} • ${esc(r.category)}</div>
          ${inSpBadge}
        </td>
        <td class="py-2 px-2 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${paretoCls}">${esc(r.abc_class)}</span></td>
        <td class="py-2 px-2 text-center whitespace-nowrap"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${stCls}">${esc(r.status_label)}</span></td>
        <td class="py-2 px-2 text-right tabular-nums"><div class="font-bold ${r.stock <= 0 ? 'text-rose-600' : 'text-slate-900 dark:text-white'}">${fmtQty(r.stock)}</div><div class="text-[10px] text-slate-400">${esc(r.unit)}</div></td>
        <td class="py-2 px-2 text-right tabular-nums">${fmtNum(r.avg_daily, 1)}</td>
        <td class="py-2 px-2 text-center tabular-nums font-semibold ${r.stock <= 0 ? 'text-rose-600' : (r.days_cover !== null && r.days_cover <= thDays ? 'text-amber-600' : 'text-slate-600')}">${dcTxt}</td>
        <td class="py-2 px-2 text-right tabular-nums"><span class="font-semibold text-slate-700 dark:text-slate-200">${fmtQty(r.rec_min_stock)}</span> / <span class="font-bold text-brand-600">${fmtQty(r.rec_max_stock !== undefined ? r.rec_max_stock : r.max_stock)}</span></td>
        <td class="py-2 px-2 text-right tabular-nums"><div class="font-bold text-slate-900 dark:text-white">${fmtQty(r.order_qty)} ${esc(r.unit)}</div>${ordSub}</td>
        <td class="py-2 px-3">${cheapPbfHtml}</td>
        <td class="py-2 px-2 text-right">${cheapPriceHtml}</td>
        <td class="py-2 px-3">${lastPbfHtml}</td>
        <td class="py-2 px-2 text-right font-semibold tabular-nums">${r.est_order_cost > 0 ? fmtRp(r.est_order_cost) : '-'}</td>
        <td class="py-2 px-2 text-center whitespace-nowrap"><div class="inline-flex items-center gap-1">${quickSpBtn}${cmpBtn}</div></td>
      </tr>`;
    }).join('');

    if (pagerEl) {
      pagerEl.classList.remove('hidden');
      const fromN = startIdx + 1;
      const toN = Math.min(_defRows.length, startIdx + pageSlice.length);
      pagerEl.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <span class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${fmtNum(fromN)}–${fmtNum(toN)}</b> dari <b class="tabular-nums">${fmtNum(_defRows.length)}</b> baris</span>
          <select id="defekta-page-size" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
            ${[25, 50, 100, 200].map(sz => `<option value="${sz}" ${sz === dp.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
          </select>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" data-def-nav="first" ${dp.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">« Awal</button>
          <button type="button" data-def-nav="prev" ${dp.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">‹ Sebelumnya</button>
          <span class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${fmtNum(dp.page)} / ${fmtNum(totalPages)}</span>
          <button type="button" data-def-nav="next" ${dp.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Berikutnya ›</button>
          <button type="button" data-def-nav="last" ${dp.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Akhir »</button>
        </div>
      `;
      const sel = pagerEl.querySelector('#defekta-page-size');
      if (sel) sel.onchange = () => { dp.pageSize = Number(sel.value) || 25; dp.page = 1; _renderDefektaTablePageImpl(); };
      pagerEl.querySelectorAll('[data-def-nav]').forEach(btn => {
        btn.onclick = () => {
          const act = btn.getAttribute('data-def-nav');
          if (act === 'first') dp.page = 1;
          if (act === 'prev') dp.page = Math.max(1, dp.page - 1);
          if (act === 'next') dp.page = Math.min(totalPages, dp.page + 1);
          if (act === 'last') dp.page = totalPages;
          _renderDefektaTablePageImpl();
        };
      });
    }
  }
  window.__renderDefektaTablePage = _renderDefektaTablePageImpl;

  function _updateDefektaKpisAndHeader(rows, meta, totalMedsScanned, params, isLocalMode = false) {
    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    const cHabis = rows.filter(x => x.status_key === 'habis').length;
    const cKritis = rows.filter(x => x.status_key === 'kritis').length;
    const cMin = rows.filter(x => x.status_key === 'min').length;
    const cNeedTotal = cHabis + cKritis + cMin;
    const cCost = rows.reduce((acc, x) => acc + Math.max(0, Number(x.est_order_cost) || 0), 0);
    const cSaving = rows.reduce((acc, x) => {
      const savU = Math.max(0, Number(x.savings_per_unit) || 0);
      const oq = Math.max(0, Number(x.order_qty) || 0);
      return acc + (savU > 0 && oq > 0 ? Math.round(savU * oq) : 0);
    }, 0);
    const cA = rows.filter(x => x.abc_class === 'A').length;
    const cB = rows.filter(x => x.abc_class === 'B').length;
    const cC = rows.filter(x => x.abc_class === 'C').length;
    const cD = rows.filter(x => x.abc_class === 'Dead' || x.abc_class === 'D').length;

    setT('def-kpi-total', fmtNum(cNeedTotal));
    setT('def-kpi-pareto', `A: ${cA} • B: ${cB} • C: ${cC} • Dead: ${cD}`);
    setT('def-kpi-habis', fmtNum(cHabis));
    setT('def-kpi-kritis-label', `Akan Habis ≤ ${meta.threshold_days || 7} Hari`);
    setT('def-kpi-kritis', fmtNum(cKritis));
    setT('def-kpi-min', `Di bawah stok min: ${cMin}`);
    setT('def-kpi-cost', fmtRp(cCost));
    setT('def-kpi-saving', `Potensi hemat: ${fmtRp(cSaving)}`);
    setT('defekta-row-count', `Menampilkan ${fmtNum(rows.length)} item${isLocalMode ? ' (mode lokal)' : ''} dari ${fmtNum(totalMedsScanned || 0)} master obat`);

    const subEl = document.getElementById('defekta-meta-subtitle');
    if (subEl && meta.sales_start) {
      const sStart = meta.sales_start_fmt || fmtDateDisp(meta.sales_start);
      const sEnd = meta.sales_end_fmt || fmtDateDisp(meta.sales_end);
      const rStart = meta.rcv_start_90_fmt || fmtDateDisp(meta.rcv_start_90);
      const rEnd = meta.rcv_end_90_fmt || fmtDateDisp(meta.rcv_end_90);
      subEl.textContent = `Rata-rata laku: ${sStart} s/d ${sEnd} (${meta.sales_days} hr) • PBF termurah (3 bln): ${rStart} s/d ${rEnd} • Lead/Safety/Siklus: ${meta.lead_days}/${meta.safety_days}/${meta.cycle_days} hr`;
    }

    const badge = document.getElementById('nav-defekta-badge');
    const isUnfiltered = !params.urgency && !params.q && !params.category && !params.supplier && !params.abc_class;
    if (badge && isUnfiltered) {
      badge.textContent = cNeedTotal > 999 ? '999+' : String(cNeedTotal);
      badge.classList.toggle('hidden', cNeedTotal <= 0);
    }
  }

  window.onDefektaFilterInput = function () {
    if (_defSearchTimer) clearTimeout(_defSearchTimer);
    _defSearchTimer = setTimeout(() => window.loadDefektaView(), 240);
  };

  window.setDefektaUrgencyQuick = function (urgKey) {
    const sel = document.getElementById('def-urgency');
    if (sel) sel.value = String(urgKey || '');
    if (window.__defektaPager) window.__defektaPager.page = 1;
    window.loadDefektaView();
  };

  window.resetDefektaFilters = function () {
    ['def-search', 'def-urgency', 'def-abc', 'def-category', 'def-supplier'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const thEl = document.getElementById('def-threshold-days');
    if (thEl) thEl.value = '7';
    if (window.__defektaPager) window.__defektaPager.page = 1;
    window.loadDefektaView();
  };

  window.loadDefektaView = async function () {
    if (typeof syncMinMaxParamInputsFromSettings === 'function') syncMinMaxParamInputsFromSettings(true);
    const reqId = ++_defReqSeq;
    const tbody = document.getElementById('defekta-tbody');
    if (tbody && !_defRows.length) {
      tbody.innerHTML = '<tr><td colspan="13" class="py-8 text-center text-slate-400">Menghitung defekta &amp; riwayat PBF 3 bulan terakhir...</td></tr>';
    }
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      try { await window.ApotekSQLite.syncNow(); } catch (_) {}
    }
    if (reqId !== _defReqSeq) return;
    const params = _getDefektaParams();
    const qs = new URLSearchParams(params).toString();
    try {
      const resp = await fetch(`/api/defekta?${qs}`, { cache: 'no-store' });
      const data = await resp.json();
      if (reqId !== _defReqSeq) return;
      if (!data.ok) throw new Error(data.error || 'Gagal memuat data defekta');

      _defRows = Array.isArray(data.rows) ? data.rows : [];
      const _scanned = Number((data.summary || {}).total_meds_scanned || 0);
      if (!_defRows.length && _scanned === 0 && typeof state !== 'undefined' && Array.isArray(state.medicines) && state.medicines.length > 0) {
        throw new Error('Data SQLite defekta kosong, beralih ke mode lokal.');
      }
      const summ = data.summary || {};
      _defMeta = data.meta || {};
      const opts = data.options || {};

      const catSel = document.getElementById('def-category');
      if (catSel && Array.isArray(opts.categories)) {
        const prev = catSel.value;
        catSel.innerHTML = '<option value="">Semua Kategori</option>' + opts.categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
        catSel.value = prev;
      }
      const supSel = document.getElementById('def-supplier');
      if (supSel && Array.isArray(opts.suppliers)) {
        const prev = supSel.value;
        supSel.innerHTML = '<option value="">Semua PBF</option>' + opts.suppliers.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
        supSel.value = prev;
      }

      _updateDefektaKpisAndHeader(_defRows, _defMeta, summ.total_meds_scanned || 0, params, false);
      _renderDefektaTablePageImpl();
    } catch (e) {
      if (reqId !== _defReqSeq) return;
      console.error('loadDefektaView error:', e);
      // Fallback lokal dengan skema 100% identik ke renderer utama (13 kolom sejajar)
      try {
        const medsLocal = (typeof state === 'object' && state && Array.isArray(state.medicines)) ? state.medicines : [];
        const qLow = String(params.q || '').toLowerCase();
        const urgF = String(params.urgency || '').toLowerCase();
        const catF = String(params.category || '').toLowerCase();
        const thDays = Number(params.threshold_days || 7);
        const rowsLocal = [];
        for (let i = 0; i < medsLocal.length; i++) {
          const m = medsLocal[i];
          if (!m) continue;
          const stock = Math.round(Math.max(0, typeof getEffectiveMedicineStock === 'function' ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0)) * 10) / 10;
          const mm = (typeof getEffectiveMinMax === 'function') ? getEffectiveMinMax(m) : { minStock: Number(m.minStock) || 0, maxStock: Number(m.maxStock) || 0, avgDailySales: 0 };
          const recMin = Math.max(0, Number(mm.minStock) || 0);
          const recMax = Math.max(recMin, Number(mm.maxStock) || 0);
          const effMin = Math.max(Number(m.minStock) || 0, recMin);
          const avgDaily = Math.max(0, Number(mm.avgDailySales) || 0);
          const daysCover = stock <= 0 ? 0 : (avgDaily > 0 ? Math.round((stock / avgDaily) * 10) / 10 : null);
          const bp = Math.max(0, Number(m.buyPrice) || 0);
          const uConv = Math.max(1, Number(m.unitConversion) || 1);

          let statusKey = 'aman', statusLabel = 'Aman';
          if (stock <= 0) { statusKey = 'habis'; statusLabel = 'Habis'; }
          else if (avgDaily > 0 && daysCover !== null && daysCover <= thDays) { statusKey = 'kritis'; statusLabel = `Kritis (<=${thDays} hr)`; }
          else if (effMin > 0 && stock <= effMin) { statusKey = 'min'; statusLabel = 'Di Bawah Min'; }

          if (urgF && urgF !== 'all_meds' && statusKey !== urgF) continue;
          if (!urgF && statusKey === 'aman') continue;
          if (catF && String(m.category || '').toLowerCase() !== catF) continue;
          if (qLow && !(String(m.name || '').toLowerCase().includes(qLow) || String(m.sku || '').toLowerCase().includes(qLow) || String(m.category || '').toLowerCase().includes(qLow))) continue;

          const needsReorder = statusKey !== 'aman';
          const targetLvl = Math.max(recMax, effMin, 1);
          const orderQty = needsReorder ? Math.max(1, Math.ceil((targetLvl - Math.max(0, stock)) - 1e-9)) : 0;
          const orderQtyPurchase = (orderQty > 0 && uConv > 1) ? Math.ceil(orderQty / uConv - 1e-9) : orderQty;
          rowsLocal.push({
            id: m.id,
            sku: m.sku || '',
            name: m.name || '',
            category: m.category || '-',
            unit: m.unit || 'Unit',
            purchase_unit: m.purchaseUnit || 'Box',
            unit_conversion: uConv,
            stock,
            min_stock: Number(m.minStock) || 0,
            rec_min_stock: recMin,
            rec_max_stock: recMax,
            abc_class: avgDaily > 0 ? 'C' : 'Dead',
            avg_daily: Math.round(avgDaily * 10) / 10,
            days_cover: daysCover,
            status_key: statusKey,
            status_label: statusLabel,
            order_qty: orderQty,
            order_qty_purchase: orderQtyPurchase,
            cheapest_pbf_3m: '',
            cheapest_phone_3m: '',
            cheapest_price_3m: 0,
            cheapest_date_fmt: '-',
            last_pbf: '',
            last_price: bp,
            last_date_fmt: '-',
            last_outside_3m: false,
            pbf_count_3m: 0,
            pbf_compare_3m: [],
            savings_per_unit: 0,
            est_order_cost: Math.round(orderQty * bp),
            est_savings: 0,
          });
        }
        _defRows = rowsLocal;
        _defMeta = { threshold_days: thDays, sales_days: params.sales_days, lead_days: params.lead_days, safety_days: params.safety_days, cycle_days: params.cycle_days };
        _updateDefektaKpisAndHeader(_defRows, _defMeta, medsLocal.length, params, true);
        _renderDefektaTablePageImpl();
        return;
      } catch (_) {}
      if (tbody) tbody.innerHTML = `<tr><td colspan="13" class="py-8 text-center text-rose-500">Gagal memuat data defekta: ${esc(e.message)}</td></tr>`;
    }
  };

  window.reorderDefektaDirect = function (rowIdx) {
    const r = _defRows[rowIdx];
    if (!r) return;
    const medId = r.id || r.medicine_id || r.med_id;
    if (typeof reorderSingleMedicineToSp !== 'function' || !medId) {
      if (typeof showToast === 'function') showToast('Gagal menambahkan obat ke SP: ID obat tidak ditemukan.', 'error');
      return;
    }
    const prefSup = r.cheapest_pbf_3m || r.last_pbf || '';
    const prefPrice = (Number(r.cheapest_price_3m) > 0) ? Number(r.cheapest_price_3m) : (Number(r.last_price) || 0);
    reorderSingleMedicineToSp(medId, {
      qtyBase: r.order_qty,
      qtyPurchase: r.order_qty_purchase,
      supplierName: prefSup,
      buyPrice: prefPrice,
      forceSupplier: false
    });
  };

  window.reorderAllDefektaToSp = function () {
    const candidates = _defRows.filter(r => r && Number(r.order_qty) > 0);
    if (!candidates.length) {
      if (typeof showToast === 'function') showToast('Tidak ada item defekta dengan saran order untuk dimasukkan ke SP.', 'info');
      return;
    }
    const spMap = (typeof getActiveSpInfoMap === 'function') ? getActiveSpInfoMap() : null;
    const toAdd = candidates.filter(r => {
      if (!spMap || typeof getActiveSpInfoForMedicine !== 'function') return true;
      return getActiveSpInfoForMedicine({ id: r.id, sku: r.sku }, spMap).length === 0;
    });
    if (!toAdd.length) {
      if (typeof showToast === 'function') showToast('Seluruh item defekta pada daftar ini sudah ada di Draf SP / SP Aktif.', 'info');
      return;
    }
    const doBulk = () => {
      let added = 0;
      toAdd.forEach(r => {
        const medId = r.id || r.medicine_id || r.med_id;
        if (!medId || typeof reorderSingleMedicineToSp !== 'function') return;
        const ok = reorderSingleMedicineToSp(medId, {
          qtyBase: r.order_qty,
          qtyPurchase: r.order_qty_purchase,
          supplierName: r.cheapest_pbf_3m || r.last_pbf || '',
          buyPrice: (Number(r.cheapest_price_3m) > 0) ? Number(r.cheapest_price_3m) : (Number(r.last_price) || 0),
          silent: true,
          skipRender: true
        });
        if (ok) added += 1;
      });
      if (typeof renderParetoAndMinMax === 'function') renderParetoAndMinMax();
      if (typeof renderPurchaseOrdersView === 'function') renderPurchaseOrdersView();
      _renderDefektaTablePageImpl();
      if (typeof showToast === 'function') showToast(`${added.toLocaleString('id-ID')} obat defekta ditambahkan ke Draf Surat Pesanan.`, 'success');
    };
    const msg = `Tambahkan ${toAdd.length.toLocaleString('id-ID')} obat defekta (yang belum masuk SP) ke Draf Surat Pesanan sesuai saran order?`;
    if (typeof requestConfirmAction === 'function') {
      requestConfirmAction('Masukkan Defekta ke Draf SP', msg, doBulk, 'primary');
    } else if (window.confirm(msg)) {
      doBulk();
    }
  };

  window.openDefektaPbfModal = function (idx) {
    const r = _defRows[idx];
    if (!r) return;
    const modal = document.getElementById('defekta-pbf-modal');
    const title = document.getElementById('def-modal-title');
    const sub = document.getElementById('def-modal-sub');
    const tbody = document.getElementById('def-modal-tbody');
    if (!modal || !tbody) return;
    if (title) title.textContent = `Banding Harga PBF: ${r.name}`;
    if (sub) sub.textContent = `${r.sku || '-'} • Satuan jual: ${r.unit} • Saran order: ${fmtQty(r.order_qty)} ${r.unit} • Riwayat 3 bulan terakhir`;
    const list = Array.isArray(r.pbf_compare_3m) ? r.pbf_compare_3m : [];
    tbody.innerHTML = list.map((pg, pIdx) => `
      <tr class="${pg.is_cheapest ? 'bg-emerald-50/70 dark:bg-emerald-950/25' : ''}">
        <td class="py-2 px-3"><div class="font-bold text-slate-900 dark:text-white">${esc(pg.supplier_name)}</div><div class="text-[10px] text-slate-400">${esc(pg.phone || 'No. telp belum diisi')}</div></td>
        <td class="py-2 px-2 text-right tabular-nums font-bold ${pg.is_cheapest ? 'text-emerald-700 dark:text-emerald-300' : ''}">${fmtRp(pg.min_price)}</td>
        <td class="py-2 px-2 text-right tabular-nums">${fmtRp(pg.avg_price)}</td>
        <td class="py-2 px-2 text-right tabular-nums">${fmtRp(pg.last_price)}</td>
        <td class="py-2 px-2 text-center tabular-nums">${pg.count}</td>
        <td class="py-2 px-2 text-center whitespace-nowrap">${esc(pg.last_date_fmt)}</td>
        <td class="py-2 px-2 text-center">${pg.is_cheapest ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">Termurah</span>' : '<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">Alternatif</span>'}</td>
        <td class="py-2 px-2 text-center whitespace-nowrap">
          <button type="button" onclick="window.reorderDefektaToSp(${idx}, ${pIdx})" class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer">Reorder Obat</button>
        </td>
      </tr>
    `).join('');
    modal.classList.remove('hidden');
  };

  window.reorderDefektaToSp = function (rowIdx, pbfIdx) {
    const r = _defRows[rowIdx];
    if (!r) return;
    const medId = r.id || r.medicine_id || r.med_id;
    const list = Array.isArray(r.pbf_compare_3m) ? r.pbf_compare_3m : [];
    const pg = list[pbfIdx];
    if (typeof reorderSingleMedicineToSp === 'function' && medId) {
      reorderSingleMedicineToSp(medId, {
        qtyBase: r.order_qty,
        qtyPurchase: r.order_qty_purchase,
        supplierName: pg?.supplier_name || '',
        buyPrice: Number(pg?.min_price) || Number(r.cheapest_price_3m) || 0,
        forceSupplier: Boolean(pg && pg.supplier_name)
      });
    } else if (typeof showToast === 'function') {
      showToast('Gagal menambahkan obat ke SP: ID obat tidak ditemukan.', 'error');
      return;
    }
    window.closeDefektaPbfModal();
  };

  window.closeDefektaPbfModal = function () {
    document.getElementById('defekta-pbf-modal')?.classList.add('hidden');
  };

  window.printDefektaPdf = function () {
    if (!_defRows.length) {
      if (typeof showToast === 'function') showToast('Tidak ada data Defekta Obat untuk dicetak.', 'error');
      return;
    }
    if (typeof buildStyledPdfDocumentHtml !== 'function' || typeof openStyledPrintSheet !== 'function') {
      if (typeof showToast === 'function') showToast('Modul cetak PDF tidak tersedia.', 'error');
      return;
    }
    const cHabis = _defRows.filter(x => x.status_key === 'habis').length;
    const cKritis = _defRows.filter(x => x.status_key === 'kritis').length;
    const cCost = _defRows.reduce((s, x) => s + Math.max(0, Number(x.est_order_cost) || 0), 0);
    const sStart = _defMeta.sales_start_fmt || fmtDateDisp(_defMeta.sales_start);
    const sEnd = _defMeta.sales_end_fmt || fmtDateDisp(_defMeta.sales_end);
    const todayStr = typeof getTodayISO === 'function' ? getTodayISO() : new Date().toISOString().slice(0, 10);

    const html = buildStyledPdfDocumentHtml({
      title: 'LAPORAN DEFEKTA OBAT & REKOMENDASI PBF TERMURAH',
      subtitle: `Basis Laku: ${sStart} s/d ${sEnd} (${_defMeta.sales_days || 30} hr) • Kritis <= ${_defMeta.threshold_days || 7} hr • LT/SS/Siklus: ${_defMeta.lead_days ?? 3}/${_defMeta.safety_days ?? 2}/${_defMeta.cycle_days ?? 14} hr`,
      periodText: `Per Tanggal ${fmtDateDisp(todayStr)}`,
      summaryCards: [
        { label: 'Total Item Defekta', value: fmtNum(_defRows.length) },
        { label: 'Stok Habis (0)', value: fmtNum(cHabis), color: '#dc2626' },
        { label: `Kritis <= ${_defMeta.threshold_days || 7} hr`, value: fmtNum(cKritis), color: '#d97706' },
        { label: 'Est. Total Order', value: fmtRp(cCost), color: '#0f766e' }
      ],
      headers: [
        { label: 'No', align: 'center' },
        { label: 'SKU' },
        { label: 'Nama Obat', bold: true },
        { label: 'Pareto', align: 'center' },
        { label: 'Status', align: 'center' },
        { label: 'Stok', align: 'right' },
        { label: 'Laku/Hr', align: 'right' },
        { label: 'Saran Order', align: 'right', bold: true },
        { label: 'PBF Termurah (3 Bln)' },
        { label: 'Hrg Termurah', align: 'right' },
        { label: 'Est. Biaya', align: 'right', bold: true }
      ],
      rows: _defRows.map((r, i) => [
        i + 1,
        esc(r.sku || '-'),
        esc(r.name || '-'),
        esc(r.abc_class || '-'),
        esc(r.status_label || '-'),
        `${fmtQty(r.stock)} ${esc(r.unit || '')}`,
        fmtNum(r.avg_daily, 1),
        `${fmtQty(r.order_qty)} ${esc(r.unit || '')}${r.unit_conversion > 1 && r.order_qty > 0 ? ` (${fmtQty(r.order_qty_purchase)} ${esc(r.purchase_unit)})` : ''}`,
        esc(r.cheapest_pbf_3m || r.last_pbf || '-'),
        r.cheapest_price_3m > 0 ? fmtRp(r.cheapest_price_3m) : '-',
        r.est_order_cost > 0 ? fmtRp(r.est_order_cost) : '-'
      ])
    });
    openStyledPrintSheet(html, `Defekta_Obat_${todayStr}`, 'landscape');
  };

  window.exportDefektaExcel = async function () {
    const btn = document.getElementById('btn-defekta-excel');
    if (btn) btn.disabled = true;
    if (typeof showToast === 'function') showToast('Menyiapkan file Excel Defekta (.xlsx)...', 'info');
    try {
      const resp = await fetch('/api/defekta/export-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ params: _getDefektaParams() })
      });
      const ctDef = (resp.headers.get('content-type') || '').toLowerCase();
      if (ctDef.includes('application/json')) {
        const data = await resp.json();
        if (!resp.ok || !data.ok) throw new Error(data.error || 'Gagal export Excel defekta.');
        if (data.cancelled) {
          if (typeof showToast === 'function') showToast('Penyimpanan file dibatalkan.', 'info');
        } else if (typeof showToast === 'function') {
          showToast(`Excel tersimpan: ${data.savedPath || data.filename}`, 'success');
        }
        return;
      }
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal export Excel defekta.');
      }
      const blob = await resp.blob();
      const cd = resp.headers.get('content-disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const _dlTag = (typeof getTodayISO === 'function' ? getTodayISO() : (() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })()).replace(/-/g, '');
      const fname = m ? m[1] : `Defekta_Obat_${_dlTag}.xlsx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      if (typeof showToast === 'function') showToast(`File ${fname} berhasil diunduh.`, 'success');
    } catch (e) {
      console.error('exportDefektaExcel error:', e);
      if (typeof showToast === 'function') showToast('Gagal unduh Excel: ' + e.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  };
})();


/* ===== MODUL MUTASI OBAT ANTAR APOTEK ===== */
(function () {
  let _mutCart = [];
  let _mutPartners = [];
  let _mutFilterTimer = null;
  let _mutMedTimer = null;
  let _mutMedCache = [];

  const fmtRp = (n) => (typeof formatRupiah === 'function' ? formatRupiah(Number(n) || 0) : ('Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')));
  const fmtNum = (n, dec = 0) => { const d = Math.min(1, Math.max(0, Number(dec) || 0)); return (Number(n) || 0).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function _getMutFilterParams() {
    return {
      q: String(document.getElementById('mut-search')?.value || '').trim(),
      direction: String(document.getElementById('mut-filter-dir')?.value || '').trim(),
      status: String(document.getElementById('mut-filter-status')?.value || '').trim(),
      date_from: String(document.getElementById('mut-filter-from')?.value || '').trim(),
      date_to: String(document.getElementById('mut-filter-to')?.value || '').trim(),
    };
  }

  window.resetMutasiFilters = function () {
    ['mut-search', 'mut-filter-dir', 'mut-filter-status', 'mut-filter-from', 'mut-filter-to'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    if (window.__mutasiPager) window.__mutasiPager.page = 1;
    window.loadMutasiView();
  };

  window.onMutasiFilterInput = function () {
    if (_mutFilterTimer) clearTimeout(_mutFilterTimer);
    _mutFilterTimer = setTimeout(() => window.loadMutasiView(), 240);
  };

  window.loadMutasiView = async function () {
    const tbody = document.getElementById('mutasi-tbody');
    const params = _getMutFilterParams();
    if (params.date_from && params.date_to && params.date_from > params.date_to && typeof showToast === 'function') {
      showToast('Tanggal "Dari" lebih besar dari tanggal "Sampai".', 'error');
    }
    try {
      const resp = await fetch(`/api/mutasi?${new URLSearchParams(params).toString()}`, { cache: 'no-store' });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal memuat data mutasi.');

      const summ = data.summary || {};
      const rows = Array.isArray(data.rows) ? data.rows : [];
      _mutPartners = Array.isArray(data.partners) ? data.partners : [];

      const dl = document.getElementById('mut-partner-datalist');
      if (dl) dl.innerHTML = _mutPartners.map(p => `<option value="${esc(p.name)}"></option>`).join('');

      const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setT('mut-kpi-total', fmtNum(summ.total_docs || 0));
      setT('mut-kpi-batal', `Dibatalkan: ${fmtNum(summ.cnt_batal || 0)}`);
      setT('mut-kpi-out-cnt', `${fmtNum(summ.cnt_keluar || 0)} dok`);
      setT('mut-kpi-out-val', `${fmtQty(summ.qty_keluar || 0)} unit • ${fmtRp(summ.val_keluar || 0)}`);
      setT('mut-kpi-in-cnt', `${fmtNum(summ.cnt_masuk || 0)} dok`);
      setT('mut-kpi-in-val', `${fmtQty(summ.qty_masuk || 0)} unit • ${fmtRp(summ.val_masuk || 0)}`);
      setT('mut-kpi-net-val', fmtRp((Number(summ.val_masuk) || 0) - (Number(summ.val_keluar) || 0)));

      if (!tbody) return;
      window.__mutasiAllRows = rows;
      window.__renderMutasiTablePage = function () {
        const tb = document.getElementById('mutasi-tbody');
        if (!tb) return;
        const allM = Array.isArray(window.__mutasiAllRows) ? window.__mutasiAllRows : [];
        const tbl = tb.closest('table');
        const anchor = (tbl && tbl.parentElement) ? tbl.parentElement : tb.parentElement;
        let pagerEl = document.getElementById('mutasi-pager-bar');
        if (anchor && !pagerEl) {
          pagerEl = document.createElement('div');
          pagerEl.id = 'mutasi-pager-bar';
          pagerEl.className = 'px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300';
          anchor.insertAdjacentElement('afterend', pagerEl);
        }
        if (!allM.length) {
          tb.innerHTML = '<tr><td colspan="10" class="py-10 text-center text-slate-400">Belum ada dokumen mutasi obat. Klik <b>+ Mutasi Keluar</b> atau <b>+ Mutasi Masuk</b> untuk mulai mencatat.</td></tr>';
          if (pagerEl) { pagerEl.innerHTML = ''; pagerEl.classList.add('hidden'); }
          return;
        }
        const mp = window.__mutasiPager || (window.__mutasiPager = { page: 1, pageSize: 20 });
        const totalPages = Math.max(1, Math.ceil(allM.length / mp.pageSize));
        if (mp.page > totalPages) mp.page = totalPages;
        if (mp.page < 1) mp.page = 1;
        const startIdx = (mp.page - 1) * mp.pageSize;
        const pageSlice = allM.slice(startIdx, startIdx + mp.pageSize);

        tb.innerHTML = pageSlice.map(r => {
        const dirBadge = r.direction === 'keluar'
          ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300">Keluar</span>'
          : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">Masuk</span>';
        const stBadge = r.status === 'Dibatalkan'
          ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300">Dibatalkan</span>'
          : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">Selesai</span>';
        const voidBtn = r.status !== 'Dibatalkan'
          ? `<button type="button" onclick="window.voidMutasi('${escJs(r.id)}','${escJs(r.doc_no)}')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">Batal</button>`
          : '';
        const delBtn = `<button type="button" onclick="window.deleteMutasi('${escJs(r.id)}','${escJs(r.doc_no)}','${escJs(r.status)}')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">Hapus</button>`;
        return `<tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${r.status === 'Dibatalkan' ? 'opacity-60' : ''}">
          <td class="py-2 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">${esc(r.doc_no)}</td>
          <td class="py-2 px-2 text-center whitespace-nowrap">${esc(r.date_fmt)}</td>
          <td class="py-2 px-2 text-center whitespace-nowrap">${dirBadge}</td>
          <td class="py-2 px-3"><div class="font-semibold text-slate-800 dark:text-slate-100">${esc(r.partner_pharmacy)}</div>${r.partner_phone ? `<div class="text-[10px] text-slate-400">${esc(r.partner_phone)}</div>` : ''}</td>
          <td class="py-2 px-3 text-slate-600 dark:text-slate-300">${esc(r.reason || '-')}</td>
          <td class="py-2 px-2 text-center tabular-nums">${fmtNum(r.total_items)}</td>
          <td class="py-2 px-2 text-right font-semibold tabular-nums">${fmtQty(r.total_qty)}</td>
          <td class="py-2 px-2 text-right font-semibold tabular-nums">${fmtRp(r.total_value)}</td>
          <td class="py-2 px-2 text-center whitespace-nowrap">${stBadge}</td>
          <td class="py-2 px-3 text-center whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" onclick="window.openMutasiDetailModal('${escJs(r.id)}')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">Detail</button>
              <button type="button" onclick="window.printMutasi('${escJs(r.id)}','${escJs(r.doc_no)}')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300">Cetak</button>
              ${voidBtn}
              ${delBtn}
            </div>
          </td>
        </tr>`;
        }).join('');

        if (pagerEl) {
          pagerEl.classList.remove('hidden');
          const fromN = startIdx + 1;
          const toN = Math.min(allM.length, startIdx + pageSlice.length);
          pagerEl.innerHTML = `
            <div class="flex flex-wrap items-center gap-2">
              <span class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${fmtNum(fromN)}–${fmtNum(toN)}</b> dari <b class="tabular-nums">${fmtNum(allM.length)}</b> baris</span>
              <select id="mutasi-page-size" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
                ${[10, 20, 50, 100].map(sz => `<option value="${sz}" ${sz === mp.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
              </select>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-mut-nav="first" ${mp.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">« Awal</button>
              <button type="button" data-mut-nav="prev" ${mp.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">‹ Sebelumnya</button>
              <span class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${fmtNum(mp.page)} / ${fmtNum(totalPages)}</span>
              <button type="button" data-mut-nav="next" ${mp.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Berikutnya ›</button>
              <button type="button" data-mut-nav="last" ${mp.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Akhir »</button>
            </div>
          `;
          const sel = pagerEl.querySelector('#mutasi-page-size');
          if (sel) sel.onchange = () => { mp.pageSize = Number(sel.value) || 20; mp.page = 1; window.__renderMutasiTablePage(); };
          pagerEl.querySelectorAll('[data-mut-nav]').forEach(btn => {
            btn.onclick = () => {
              const act = btn.getAttribute('data-mut-nav');
              if (act === 'first') mp.page = 1;
              if (act === 'prev') mp.page = Math.max(1, mp.page - 1);
              if (act === 'next') mp.page = Math.min(totalPages, mp.page + 1);
              if (act === 'last') mp.page = totalPages;
              window.__renderMutasiTablePage();
            };
          });
        }
      };
      if (window.__mutasiPager) window.__mutasiPager.page = 1;
      window.__renderMutasiTablePage();
    } catch (e) {
      console.error('loadMutasiView error:', e);
      if (tbody) tbody.innerHTML = `<tr><td colspan="10" class="py-8 text-center text-rose-500">Gagal memuat mutasi: ${esc(e.message)}</td></tr>`;
    }
  };

  window.onMutasiDirChange = function () {
    const dir = document.getElementById('mut-in-dir')?.value || 'keluar';
    const lbl = document.getElementById('mut-lbl-partner');
    const title = document.getElementById('mut-form-title');
    if (lbl) lbl.textContent = dir === 'keluar' ? 'Nama Apotek Tujuan *' : 'Nama Apotek Asal *';
    if (title) title.textContent = dir === 'keluar' ? 'Catat Mutasi Obat Keluar (Ke Apotek Lain)' : 'Catat Mutasi Obat Masuk (Dari Apotek Lain)';
  };

  window.openMutasiFormModal = function (dir = 'keluar') {
    _mutCart = [];
    const dSel = document.getElementById('mut-in-dir');
    if (dSel) dSel.value = dir === 'masuk' ? 'masuk' : 'keluar';
    const dtEl = document.getElementById('mut-in-date');
    if (dtEl) {
      const now = new Date();
      dtEl.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }
    ['mut-in-partner', 'mut-in-phone', 'mut-in-address', 'mut-in-receiver', 'mut-in-notes', 'mut-med-search'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const senderEl = document.getElementById('mut-in-sender');
    if (senderEl) senderEl.value = _getMutActor();
    document.getElementById('mut-med-results')?.classList.add('hidden');
    window.onMutasiDirChange();
    window.renderMutasiCart();
    document.getElementById('mutasi-form-modal')?.classList.remove('hidden');

    const pIn = document.getElementById('mut-in-partner');
    if (pIn && !pIn.dataset.mutBound) {
      pIn.dataset.mutBound = '1';
      pIn.addEventListener('change', () => {
        const hit = _mutPartners.find(p => p.name.toLowerCase() === pIn.value.trim().toLowerCase());
        if (hit) {
          const ph = document.getElementById('mut-in-phone');
          const ad = document.getElementById('mut-in-address');
          if (ph && !ph.value && hit.phone) ph.value = hit.phone;
          if (ad && !ad.value && hit.address) ad.value = hit.address;
        }
      });
    }
  };

  window.closeMutasiFormModal = function () {
    document.getElementById('mutasi-form-modal')?.classList.add('hidden');
    document.getElementById('mut-med-results')?.classList.add('hidden');
  };

  window.onMutasiMedSearch = function () {
    if (_mutMedTimer) clearTimeout(_mutMedTimer);
    const q = String(document.getElementById('mut-med-search')?.value || '').trim();
    const box = document.getElementById('mut-med-results');
    if (!q) {
      box?.classList.add('hidden');
      return;
    }
    _mutMedTimer = setTimeout(async () => {
      try {
        const resp = await fetch(`/api/mutasi/medicines?q=${encodeURIComponent(q)}&limit=25`, { cache: 'no-store' });
        const data = await resp.json();
        _mutMedCache = Array.isArray(data.items) ? data.items : [];
        if (!box) return;
        if (!_mutMedCache.length) {
          box.innerHTML = '<div class="p-3 text-center text-slate-400">Obat tidak ditemukan.</div>';
        } else {
          box.innerHTML = _mutMedCache.map((m, i) => {
            const edDisp = (m.expiry_date && typeof formatDateDDMMYYYY === 'function') ? formatDateDDMMYYYY(m.expiry_date) : (m.expiry_date || '-');
            return `
            <button type="button" onclick="window.addMutasiCartItem(${i})" class="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center justify-between gap-2">
              <div>
                <div class="font-bold text-slate-900 dark:text-white">${esc(m.name)}</div>
                <div class="text-[10px] text-slate-400">${esc(m.sku || '-')} • Batch: ${esc(m.batch || '-')} • ED: ${esc(edDisp)}</div>
              </div>
              <div class="text-right shrink-0">
                <div class="font-bold ${m.stock <= 0 ? 'text-rose-600' : 'text-emerald-600'}">Stok: ${fmtQty(m.stock)} ${esc(m.unit)}</div>
                <div class="text-[10px] text-slate-400">HPP ${fmtRp(m.buy_price)}</div>
              </div>
            </button>`;
          }).join('');
        }
        box.classList.remove('hidden');
      } catch (e) {
        console.error('onMutasiMedSearch error:', e);
      }
    }, 180);
  };

  window.addMutasiCartItem = function (idx) {
    const m = _mutMedCache[idx];
    if (!m) return;
    const defBatch = (m.batches && m.batches.length) ? m.batches[0].batch : (m.batch || '');
    const defEd = (m.batches && m.batches.length) ? m.batches[0].expiryDate : (m.expiry_date || '');
    _mutCart.push({
      medicine_id: m.id,
      sku: m.sku,
      name: m.name,
      unit: m.unit,
      stock: m.stock,
      batch: defBatch,
      expiry_date: defEd,
      qty: 1,
      buy_price: m.buy_price,
      batches: m.batches || [],
    });
    const sEl = document.getElementById('mut-med-search');
    if (sEl) sEl.value = '';
    document.getElementById('mut-med-results')?.classList.add('hidden');
    window.renderMutasiCart();
  };

  window.onMutasiBatchPresetSelect = function (i, selVal) {
    if (!_mutCart[i] || selVal === '') return;
    const bIdx = parseInt(selVal, 10);
    const bObj = Array.isArray(_mutCart[i].batches) ? _mutCart[i].batches[bIdx] : null;
    if (!bObj) return;
    _mutCart[i].batch = String(bObj.batch || '').trim();
    _mutCart[i].expiry_date = String(bObj.expiryDate || '').trim().slice(0, 10);
    window.renderMutasiCart();
  };

  window.updateMutasiCartField = function (i, field, val) {
    if (!_mutCart[i]) return;
    if (field === 'qty') {
      const n = Number.parseFloat(String(val ?? '').trim().replace(',', '.'));
      _mutCart[i].qty = (Number.isFinite(n) && n > 0) ? Math.round(n * 10) / 10 : 0;
    } else if (field === 'buy_price') {
      const n = Number.parseFloat(String(val ?? '').trim().replace(',', '.'));
      _mutCart[i].buy_price = (Number.isFinite(n) && n > 0) ? Math.round(n) : 0;
    } else {
      _mutCart[i][field] = String(val || '');
    }
    window.renderMutasiCartSummary();
    const subEl = document.getElementById(`mut-sub-${i}`);
    if (subEl) subEl.textContent = fmtRp(Math.round((_mutCart[i].qty || 0) * (_mutCart[i].buy_price || 0)));
  };

  window.removeMutasiCartItem = function (i) {
    _mutCart.splice(i, 1);
    window.renderMutasiCart();
  };

  window.renderMutasiCartSummary = function () {
    const totQty = _mutCart.reduce((s, it) => s + (Number(it.qty) || 0), 0);
    const totVal = _mutCart.reduce((s, it) => s + Math.round((Number(it.qty) || 0) * (Number(it.buy_price) || 0)), 0);
    const el = document.getElementById('mut-cart-summary');
    if (el) el.textContent = `${_mutCart.length} item • Total Qty: ${fmtQty(totQty)} • Total HPP: ${fmtRp(totVal)}`;
  };

  window.renderMutasiCart = function () {
    const tbody = document.getElementById('mut-cart-tbody');
    if (!tbody) return;
    if (!_mutCart.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="py-6 text-center text-slate-400">Belum ada obat dipilih. Cari obat di kolom atas.</td></tr>';
      window.renderMutasiCartSummary();
      return;
    }
    tbody.innerHTML = _mutCart.map((it, i) => {
      const batchOpts = Array.isArray(it.batches) && it.batches.length
        ? `<select onchange="window.onMutasiBatchPresetSelect(${i}, this.value)" title="Pilih cepat dari batch aktif" class="mb-1 w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1 py-0.5 text-[10px]">
            <option value="">-- Pilih Batch --</option>
            ${it.batches.map((b, bi) => {
              const edL = (b.expiryDate && typeof formatDateDDMMYYYY === 'function') ? formatDateDDMMYYYY(b.expiryDate) : (b.expiryDate || '-');
              const isSel = String(b.batch || '').toLowerCase() === String(it.batch || '').toLowerCase() && String(b.expiryDate || '') === String(it.expiry_date || '');
              return `<option value="${bi}" ${isSel ? 'selected' : ''}>${esc(b.batch || '-')} (${esc(edL)} • ${fmtQty(b.qty)})</option>`;
            }).join('')}
          </select>`
        : '';
      return `
      <tr>
        <td class="py-2 px-2.5"><div class="font-bold text-slate-900 dark:text-white">${esc(it.name)}</div><div class="text-[10px] text-slate-400">${esc(it.sku || '-')} • ${esc(it.unit)}</div></td>
        <td class="py-2 px-2 text-center tabular-nums font-semibold ${it.stock <= 0 ? 'text-rose-600' : 'text-slate-600'}">${fmtQty(it.stock)}</td>
        <td class="py-2 px-2">${batchOpts}<input type="text" value="${esc(it.batch)}" oninput="window.updateMutasiCartField(${i}, 'batch', this.value)" placeholder="Batch" class="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-[11px]" /></td>
        <td class="py-2 px-2"><input type="date" value="${esc(it.expiry_date)}" onchange="window.updateMutasiCartField(${i}, 'expiry_date', this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-[11px]" /></td>
        <td class="py-2 px-2 text-right"><input type="number" min="0.1" step="0.1" value="${it.qty}" oninput="window.updateMutasiCartField(${i}, 'qty', this.value)" class="w-16 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-[11px] font-bold tabular-nums" /></td>
        <td class="py-2 px-2 text-right"><input type="number" min="0" step="1" value="${it.buy_price}" oninput="window.updateMutasiCartField(${i}, 'buy_price', this.value)" class="w-24 text-right rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-[11px] tabular-nums" /></td>
        <td id="mut-sub-${i}" class="py-2 px-2 text-right font-semibold tabular-nums whitespace-nowrap">${fmtRp(Math.round((it.qty || 0) * (it.buy_price || 0)))}</td>
        <td class="py-2 px-2 text-center"><button type="button" onclick="window.removeMutasiCartItem(${i})" class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-100 text-rose-700 hover:bg-rose-200">&times;</button></td>
      </tr>`;
    }).join('');
    window.renderMutasiCartSummary();
  };

  function _applyMutasiSyncResponse(data) {
    let applied = false;
    if (typeof state === 'object' && state) {
      if (Array.isArray(data?.updated_medicines) && data.updated_medicines.length) {
        if (!Array.isArray(state.medicines)) state.medicines = [];
        const byId = new Map(state.medicines.map((m, idx) => [String(m?.id || ''), idx]));
        data.updated_medicines.forEach(um => {
          if (!um || um.id === undefined || um.id === null) return;
          const key = String(um.id);
          if (byId.has(key)) {
            const idx = byId.get(key);
            state.medicines[idx] = { ...state.medicines[idx], ...um };
          } else {
            state.medicines.push(um);
            byId.set(key, state.medicines.length - 1);
          }
        });
        applied = true;
      }
      if (Array.isArray(data?.created_movements) && data.created_movements.length) {
        if (!Array.isArray(state.stockMovements)) state.stockMovements = [];
        const seenIds = new Set(state.stockMovements.map(mv => String(mv?.id || '')));
        data.created_movements.forEach(mv => {
          if (!mv || !mv.id) return;
          const mid = String(mv.id);
          if (!seenIds.has(mid)) {
            state.stockMovements.push(mv);
            seenIds.add(mid);
          }
        });
        applied = true;
      }
    }
    if (applied) {
      if (typeof invalidatePerfCaches === 'function') invalidatePerfCaches();
      if (window.ApotekSQLite && typeof window.ApotekSQLite.primeStateCache === 'function') {
        window.ApotekSQLite.primeStateCache(state);
      }
      if (typeof refreshAllViews === 'function') refreshAllViews(false);
    }
    return applied;
  }

  let _mutSaveInFlight = false;
  window.saveMutasi = function () {
    if (_mutSaveInFlight) return;
    const payload = {
      direction: document.getElementById('mut-in-dir')?.value || 'keluar',
      date: document.getElementById('mut-in-date')?.value || '',
      partner_pharmacy: document.getElementById('mut-in-partner')?.value.trim() || '',
      partner_phone: document.getElementById('mut-in-phone')?.value.trim() || '',
      partner_address: document.getElementById('mut-in-address')?.value.trim() || '',
      reason: document.getElementById('mut-in-reason')?.value || 'Pindah cabang',
      sender_name: document.getElementById('mut-in-sender')?.value.trim() || _getMutActor(),
      receiver_name: document.getElementById('mut-in-receiver')?.value.trim() || '',
      notes: document.getElementById('mut-in-notes')?.value.trim() || '',
      items: _mutCart.map(it => ({
        medicine_id: it.medicine_id,
        batch: it.batch,
        expiry_date: it.expiry_date,
        qty: Math.round((Number(it.qty) || 0) * 10) / 10,
        buy_price: Math.max(0, Number(it.buy_price) || 0),
      })),
    };
    if (!payload.partner_pharmacy) {
      if (typeof showToast === 'function') showToast('Nama apotek tujuan/asal wajib diisi.', 'error');
      return;
    }
    if (!payload.items.length) {
      if (typeof showToast === 'function') showToast('Tambahkan minimal 1 obat.', 'error');
      return;
    }
    const reqByMed = new Map();
    for (let i = 0; i < _mutCart.length; i++) {
      const it = _mutCart[i];
      const q1 = Math.round((Number(it.qty) || 0) * 10) / 10;
      if (q1 < 0.1) {
        if (typeof showToast === 'function') showToast(`Qty "${it.name}" minimal 0,1.`, 'error');
        return;
      }
      if (payload.direction === 'keluar') {
        const key = String(it.medicine_id);
        const nextReq = Math.round(((reqByMed.get(key) || 0) + q1) * 10) / 10;
        reqByMed.set(key, nextReq);
        const avail = Math.max(0, Number(it.stock) || 0);
        if (nextReq > avail + 1e-6) {
          if (typeof showToast === 'function') showToast(`Stok "${it.name}" tidak cukup untuk mutasi keluar (tersedia ${fmtQty(avail)} ${it.unit}, diminta ${fmtQty(nextReq)}).`, 'error');
          return;
        }
      }
    }

    const dirLbl = payload.direction === 'keluar' ? 'Mutasi Keluar ke' : 'Mutasi Masuk dari';
    const totQtySum = payload.items.reduce((s, x) => s + x.qty, 0);
    const confirmMsg = `Simpan ${dirLbl} "${payload.partner_pharmacy}" (${payload.items.length} item, total ${fmtQty(totQtySum)} unit) dan perbarui stok sistem?`;
    const doSave = async () => {
      if (_mutSaveInFlight) return;
      _mutSaveInFlight = true;
      const btn = document.getElementById('btn-mut-save');
      if (btn) btn.disabled = true;
      try {
        if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
          try { await window.ApotekSQLite.syncNow(); } catch (_) {}
        }
        const resp = await fetch('/api/mutasi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Gagal menyimpan mutasi.');
        window.closeMutasiFormModal();
        if (typeof showToast === 'function') showToast(`Mutasi ${data.doc_no} berhasil disimpan.`, 'success');
        const synced = _applyMutasiSyncResponse(data);
        if (!synced && typeof hydrateStateFromSqliteWithRetry === 'function') {
          try { await hydrateStateFromSqliteWithRetry(5, true); } catch (_) {}
        }
        if (typeof window.loadMutasiView === 'function') await window.loadMutasiView();
        if (typeof renderDashboard === 'function') renderDashboard();
        if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
        if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
        if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
        if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
      } catch (e) {
        if (typeof showToast === 'function') showToast('Gagal menyimpan mutasi: ' + e.message, 'error');
      } finally {
        _mutSaveInFlight = false;
        if (btn) btn.disabled = false;
      }
    };
    if (typeof requestConfirmAction === 'function') {
      requestConfirmAction('Konfirmasi Simpan Mutasi Obat', confirmMsg, doSave, 'primary');
    } else if (window.confirm(confirmMsg)) {
      doSave();
    }
  };

  window.openMutasiDetailModal = async function (id) {
    try {
      const resp = await fetch(`/api/mutasi/detail?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal memuat detail.');
      const m = data.mutation;
      const items = data.items || [];
      const title = document.getElementById('mut-det-title');
      const sub = document.getElementById('mut-det-sub');
      const body = document.getElementById('mut-det-body');
      const pBtn = document.getElementById('mut-det-print-btn');
      if (title) title.textContent = `${m.doc_no} — ${m.direction_label}`;
      if (sub) sub.textContent = `Tanggal: ${m.date_fmt} • Status: ${m.status}`;
      if (pBtn) pBtn.onclick = () => window.printMutasi(m.id, m.doc_no);
      if (body) {
        body.innerHTML = `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div><span class="text-slate-500">Apotek:</span> <b>${esc(m.partner_pharmacy)}</b></div>
            <div><span class="text-slate-500">Alasan:</span> <b>${esc(m.reason || '-')}</b></div>
            <div><span class="text-slate-500">Alamat / HP:</span> ${esc(m.partner_address || '-')} • ${esc(m.partner_phone || '-')}</div>
            <div><span class="text-slate-500">Pengirim / Penerima:</span> ${esc(m.sender_name || '-')} / ${esc(m.receiver_name || '-')}</div>
            <div class="sm:col-span-2"><span class="text-slate-500">Catatan:</span> ${esc(m.notes || '-')}</div>
          </div>
          <div class="rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
            <table class="w-full text-xs text-left">
              <thead class="bg-slate-50 dark:bg-slate-800/70 text-[11px] uppercase text-slate-500">
                <tr>
                  <th class="py-2 px-2.5">SKU</th>
                  <th class="py-2 px-2.5">Nama Obat</th>
                  <th class="py-2 px-2 text-center">Batch</th>
                  <th class="py-2 px-2 text-center">ED</th>
                  <th class="py-2 px-2 text-right">Qty</th>
                  <th class="py-2 px-2 text-right">HPP</th>
                  <th class="py-2 px-2 text-right">Subtotal</th>
                  <th class="py-2 px-2 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                ${items.map(it => `
                  <tr>
                    <td class="py-1.5 px-2.5">${esc(it.sku || '-')}</td>
                    <td class="py-1.5 px-2.5 font-semibold">${esc(it.medicine_name)}</td>
                    <td class="py-1.5 px-2 text-center">${esc(it.batch || '-')}</td>
                    <td class="py-1.5 px-2 text-center">${esc(it.expiry_fmt)}</td>
                    <td class="py-1.5 px-2 text-right font-bold tabular-nums">${fmtQty(it.qty)} ${esc(it.unit)}</td>
                    <td class="py-1.5 px-2 text-right tabular-nums">${fmtRp(it.buy_price)}</td>
                    <td class="py-1.5 px-2 text-right font-semibold tabular-nums">${fmtRp(it.subtotal)}</td>
                    <td class="py-1.5 px-2 text-center whitespace-nowrap">
                      <button type="button" onclick="window.deleteMutasiItem('${escJs(m.id)}','${escJs(it.id)}','${escJs(it.medicine_name)}','${escJs(m.doc_no)}','${escJs(m.status)}')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">Hapus</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot class="bg-slate-50 dark:bg-slate-800/70 font-bold">
                <tr>
                  <td colspan="4" class="py-2 px-2.5 text-right">TOTAL</td>
                  <td class="py-2 px-2 text-right tabular-nums">${fmtQty(m.total_qty)}</td>
                  <td></td>
                  <td class="py-2 px-2 text-right tabular-nums">${fmtRp(m.total_value)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        `;
      }
      document.getElementById('mutasi-detail-modal')?.classList.remove('hidden');
    } catch (e) {
      if (typeof showToast === 'function') showToast('Gagal membuka detail: ' + e.message, 'error');
    }
  };

  window.closeMutasiDetailModal = function () {
    document.getElementById('mutasi-detail-modal')?.classList.add('hidden');
  };

  window.printMutasi = async function (id, docNo) {
    try {
      const resp = await fetch(`/api/mutasi/print?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
      if (!resp.ok) throw new Error('Gagal menyiapkan dokumen cetak mutasi.');
      const htmlDoc = await resp.text();
      const baseName = `Surat_Mutasi_${String(docNo || id || 'Obat').replace(/[^a-zA-Z0-9_-]+/g, '_')}`;
      if (typeof openStyledPrintSheet === 'function') {
        await openStyledPrintSheet(htmlDoc, baseName, 'portrait');
      } else if (typeof triggerFastBrowserPrint === 'function') {
        triggerFastBrowserPrint(htmlDoc);
      } else {
        throw new Error('Modul cetak PDF tidak tersedia.');
      }
    } catch (e) {
      if (typeof showToast === 'function') showToast('Gagal cetak mutasi: ' + (e.message || e), 'error');
    }
  };

  let _mutDeleteInFlight = false;
  async function _runMutasiDeleteRequest(payload, successMsg, reopenDetailId) {
    if (_mutDeleteInFlight) return;
    _mutDeleteInFlight = true;
    try {
      if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
        try { await window.ApotekSQLite.syncNow(); } catch (_) {}
      }
      const resp = await fetch('/api/mutasi/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, actor: _getMutActor() }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) throw new Error(data.error || 'Gagal menghapus data mutasi.');
      if (typeof showToast === 'function') showToast(successMsg(data), 'success');
      const synced = _applyMutasiSyncResponse(data);
      if (!synced && typeof hydrateStateFromSqliteWithRetry === 'function') {
        try { await hydrateStateFromSqliteWithRetry(5, true); } catch (_) {}
      }
      if (typeof window.loadMutasiView === 'function') await window.loadMutasiView();
      if (reopenDetailId) {
        if (data.deleted_doc) {
          window.closeMutasiDetailModal();
        } else {
          await window.openMutasiDetailModal(reopenDetailId);
        }
      }
      if (typeof renderDashboard === 'function') renderDashboard();
      if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
      if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
      if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    } catch (e) {
      if (typeof showToast === 'function') showToast('Gagal menghapus: ' + (e.message || e), 'error');
    } finally {
      _mutDeleteInFlight = false;
    }
  }

  window.deleteMutasi = function (id, docNo, statusStr) {
    const isVoid = String(statusStr || '').trim().toLowerCase() === 'dibatalkan';
    const desc = isVoid
      ? `Hapus permanen dokumen mutasi ${docNo}? (Stok sudah dikembalikan saat dokumen dibatalkan sebelumnya.)`
      : `Hapus dokumen mutasi ${docNo}? Stok & batch seluruh obat pada dokumen ini akan otomatis dikembalikan.`;
    const doDel = () => _runMutasiDeleteRequest(
      { id },
      (d) => d.stock_reversed ? `Mutasi ${docNo} dihapus & stok dikembalikan.` : `Mutasi ${docNo} berhasil dihapus.`,
      ''
    );
    if (typeof requestConfirmAction === 'function') {
      requestConfirmAction('Konfirmasi Hapus Mutasi Obat', desc, doDel, 'danger');
    } else if (window.confirm(desc)) {
      doDel();
    }
  };

  window.deleteMutasiItem = function (mutId, itemId, medName, docNo, statusStr) {
    const isVoid = String(statusStr || '').trim().toLowerCase() === 'dibatalkan';
    const desc = isVoid
      ? `Hapus item "${medName}" dari dokumen ${docNo}?`
      : `Hapus item "${medName}" dari dokumen ${docNo}? Stok & batch obat ini akan otomatis dikembalikan.`;
    const doDelItem = () => _runMutasiDeleteRequest(
      { id: mutId, item_id: itemId },
      (d) => d.deleted_doc
        ? `Item "${medName}" & dokumen ${docNo} dihapus${d.stock_reversed ? ' (stok dikembalikan)' : ''}.`
        : `Item "${medName}" dihapus dari ${docNo}${d.stock_reversed ? ' & stok dikembalikan' : ''}.`,
      mutId
    );
    if (typeof requestConfirmAction === 'function') {
      requestConfirmAction('Konfirmasi Hapus Item Mutasi', desc, doDelItem, 'danger');
    } else if (window.confirm(desc)) {
      doDelItem();
    }
  };

  let _mutVoidInFlight = false;
  window.voidMutasi = async function (id, docNo) {
    const doVoid = async (rawReason) => {
      if (_mutVoidInFlight) return;
      _mutVoidInFlight = true;
      const reason = String(rawReason || '').trim() || 'Salah input';
      try {
        if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
          try { await window.ApotekSQLite.syncNow(); } catch (_) {}
        }
        const resp = await fetch('/api/mutasi/void', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, reason, actor: _getMutActor() }),
        });
        const data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Gagal membatalkan.');
        if (typeof showToast === 'function') showToast(`Mutasi ${docNo} dibatalkan & stok dikembalikan.`, 'success');
        const synced = _applyMutasiSyncResponse(data);
        if (!synced && typeof hydrateStateFromSqliteWithRetry === 'function') {
          try { await hydrateStateFromSqliteWithRetry(5, true); } catch (_) {}
        }
        if (typeof activeView === 'undefined' || activeView !== 'mutasi' || typeof refreshAllViews !== 'function') {
          window.loadMutasiView();
        }
        if (typeof renderDashboard === 'function') renderDashboard();
        if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
        if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
        if (typeof window.loadShiftsView === 'function') window.loadShiftsView();
        if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
      } catch (e) {
        if (typeof showToast === 'function') showToast('Gagal membatalkan: ' + e.message, 'error');
      } finally {
        _mutVoidInFlight = false;
      }
    };
    if (typeof window.requestPromptAction === 'function') {
      window.requestPromptAction(
        'Konfirmasi Batalkan Mutasi',
        `Batalkan mutasi ${docNo}? Stok obat akan otomatis dikembalikan.`,
        {
          label: 'Alasan pembatalan:',
          defaultValue: 'Salah input',
          placeholder: 'Masukkan alasan pembatalan',
          variant: 'danger',
          okText: 'Batalkan Mutasi',
        },
        doVoid
      );
      return;
    }
    const reason = window.prompt(`Batalkan mutasi ${docNo}?
Stok obat akan otomatis dikembalikan.
Masukkan alasan pembatalan:`, 'Salah input');
    if (reason === null) return;
    await doVoid(reason);
  };

  window.exportMutasiExcel = async function () {
    const btn = document.getElementById('btn-mutasi-excel');
    if (btn) btn.disabled = true;
    try {
      const resp = await fetch('/api/mutasi/export-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ params: _getMutFilterParams() }),
      });
      const ctMut = (resp.headers.get('content-type') || '').toLowerCase();
      if (ctMut.includes('application/json')) {
        const data = await resp.json();
        if (!resp.ok || !data.ok) throw new Error(data.error || 'Gagal export Excel mutasi.');
        if (data.cancelled) {
          if (typeof showToast === 'function') showToast('Penyimpanan file dibatalkan.', 'info');
        } else if (typeof showToast === 'function') {
          showToast(`Excel tersimpan: ${data.savedPath || data.filename}`, 'success');
        }
        return;
      }
      if (!resp.ok) throw new Error('Gagal export Excel mutasi.');
      const blob = await resp.blob();
      const cd = resp.headers.get('content-disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const _mlTag = (typeof getTodayISO === 'function' ? getTodayISO() : (() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })()).replace(/-/g, '');
      const fname = m ? m[1] : `Mutasi_Obat_${_mlTag}.xlsx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      if (typeof showToast === 'function') showToast(`File ${fname} berhasil diunduh.`, 'success');
    } catch (e) {
      if (typeof showToast === 'function') showToast('Gagal unduh Excel: ' + e.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  };
})();


// =============================================================================
// MODUL DATA PELANGGAN & AUTOCOMPLETE KASIR PC (v29)
// =============================================================================
(function () {
  const fmtRp = (n) => (typeof formatRupiah === 'function' ? formatRupiah(Number(n) || 0) : ('Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')));
  const fmtNum = (n, dec = 0) => { const d = Math.min(1, Math.max(0, Number(dec) || 0)); return (Number(n) || 0).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let _custFilterTimer = null;
  let _custSuggestTimer = null;
  let _custLastSuggest = [];
  window.__custPage = 1;
  window.__custPageSize = 25;

  function _getCustFilters(pageOverride) {
    return {
      q: String(document.getElementById('cust-search')?.value || '').trim(),
      filter_type: String(document.getElementById('cust-filter-type')?.value || '').trim(),
      sort: String(document.getElementById('cust-sort')?.value || 'newest').trim(),
      page: Number(pageOverride || window.__custPage || 1),
      page_size: Math.max(10, Math.min(100, Number(window.__custPageSize) || 25)),
    };
  }

  window.setCustomerPageSize = function (sz) {
    window.__custPageSize = Math.max(10, Math.min(100, Number(sz) || 25));
    window.loadCustomersView(1);
  };

  window.onCustomerFilterInput = function () {
    clearTimeout(_custFilterTimer);
    _custFilterTimer = setTimeout(() => window.loadCustomersView(1), 240);
  };

  window.loadCustomersView = async function (page) {
    if (page) window.__custPage = Math.max(1, Number(page) || 1);
    const tbody = document.getElementById('customers-tbody');
    const params = _getCustFilters(window.__custPage);
    try {
      const resp = await fetch(`/api/customers?${new URLSearchParams(params).toString()}`);
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal memuat data pelanggan.');

      const summ = data.summary || {};
      const pag = data.pagination || { page: 1, total_pages: 1, total: 0 };
      window.__custPage = pag.page || 1;

      const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setT('cust-kpi-total', fmtNum(summ.total_active || 0));
      setT('cust-kpi-inactive', `Nonaktif: ${fmtNum(summ.total_inactive || 0)}`);
      setT('cust-kpi-phone', fmtNum(summ.with_phone || 0));
      setT('cust-kpi-allergy', fmtNum(summ.with_allergy || 0));
      setT('cust-kpi-new', fmtNum(summ.new_this_month || 0));
      const curP = Math.max(1, Number(pag.page) || 1);
      const totP = Math.max(1, Number(pag.total_pages) || 1);
      const totC = Math.max(0, Number(pag.total) || 0);
      const szC = Number(window.__custPageSize) || 25;
      const fromC = totC ? ((curP - 1) * szC + 1) : 0;
      const toC = Math.min(totC, (curP - 1) * szC + (data.rows || []).length);
      setT('cust-page-info', `Hal ${fmtNum(curP)} / ${fmtNum(totP)} (${fmtNum(totC)} baris)`);
      const custPagerBar = document.getElementById('cust-pager-bar');
      if (custPagerBar) {
        custPagerBar.innerHTML = `
          <div class="flex flex-wrap items-center gap-2">
            <span id="cust-pagination-summary" class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${fmtNum(fromC)}–${fmtNum(toC)}</b> dari <b class="tabular-nums">${fmtNum(totC)}</b> baris</span>
            <select onchange="window.setCustomerPageSize(this.value)" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
              ${[10, 25, 50, 100].map(sz => `<option value="${sz}" ${sz === szC ? 'selected' : ''}>${sz} / hal</option>`).join('')}
            </select>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="window.loadCustomersView(1)" ${curP <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">« Awal</button>
            <button type="button" id="cust-prev-btn" onclick="window.loadCustomersView(${curP - 1})" ${curP <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">‹ Sebelumnya</button>
            <span class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${fmtNum(curP)} / ${fmtNum(totP)}</span>
            <button type="button" id="cust-next-btn" onclick="window.loadCustomersView(${curP + 1})" ${curP >= totP ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Berikutnya ›</button>
            <button type="button" onclick="window.loadCustomersView(${totP})" ${curP >= totP ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Akhir »</button>
          </div>
        `;
      } else {
        setT('cust-pagination-summary', totC ? `Menampilkan ${fmtNum(fromC)}–${fmtNum(toC)} dari ${fmtNum(totC)} baris` : 'Tidak ada data');
        const prevBtn = document.getElementById('cust-prev-btn');
        const nextBtn = document.getElementById('cust-next-btn');
        if (prevBtn) prevBtn.disabled = curP <= 1;
        if (nextBtn) nextBtn.disabled = curP >= totP;
      }

      const rows = Array.isArray(data.rows) ? data.rows : [];
      if (!tbody) return;
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="10" class="py-8 text-center text-slate-400">Belum ada data pelanggan sesuai filter.</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(c => {
        const allergyHtml = c.allergies
          ? `<span class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">${esc(c.allergies)}</span>`
          : '<span class="text-slate-400">-</span>';
        const statusHtml = c.is_active
          ? '<span class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">Aktif</span>'
          : '<span class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">Nonaktif</span>';
        const lastVis = c.last_visit ? String(c.last_visit).slice(0, 16).replace('T', ' ') : '-';
        const actionBtns = c.is_active
          ? `<button type="button" onclick="window.openCustomerFormModal('${esc(c.id)}')" title="Edit" aria-label="Edit" class="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zM19.5 7.125L18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"/></svg></button>
             <button type="button" onclick="window.toggleCustomerStatus('${esc(c.id)}','deactivate')" title="Nonaktifkan" aria-label="Nonaktifkan" class="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg></button>`
          : `<button type="button" onclick="window.toggleCustomerStatus('${esc(c.id)}','restore')" title="Aktifkan" aria-label="Aktifkan" class="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></button>`;
        return `
          <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
            <td class="py-2.5 px-3 font-mono font-semibold text-slate-700 dark:text-slate-200">${esc(c.code || '-')}</td>
            <td class="py-2.5 px-3">
              <button type="button" onclick="window.openCustomerDetailModal('${esc(c.id)}')" class="font-bold text-brand-700 dark:text-brand-400 hover:underline text-left">${esc(c.name)}</button>
            </td>
            <td class="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-300">${esc(c.phone || '-')}</td>
            <td class="py-2.5 px-3 text-slate-600 dark:text-slate-300 max-w-[200px] truncate" title="${esc(c.address || '')}">${esc(c.address || '-')}</td>
            <td class="py-2.5 px-2">${allergyHtml}</td>
            <td class="py-2.5 px-2 text-center font-semibold">${fmtNum(c.tx_count || 0)}</td>
            <td class="py-2.5 px-2 text-right font-semibold">${fmtRp(c.total_spend || 0)}</td>
            <td class="py-2.5 px-2 text-center text-slate-500">${esc(lastVis)}</td>
            <td class="py-2.5 px-2 text-center">${statusHtml}</td>
            <td class="py-2.5 px-3 text-center whitespace-nowrap space-x-1">
              <button type="button" onclick="window.openCustomerDetailModal('${esc(c.id)}')" title="Riwayat" aria-label="Riwayat" class="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-18 0 10 10 0 0118 0z"/></svg></button>
              ${actionBtns}
              <button type="button" onclick="window.toggleCustomerStatus('${esc(c.id)}','delete')" title="Hapus (transaksi tidak ikut terhapus)" aria-label="Hapus" class="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
            </td>
          </tr>`;
      }).join('');
    } catch (err) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="10" class="py-8 text-center text-rose-600">${esc(err.message)}</td></tr>`;
    }
  };

  window.openCustomerFormModal = async function (customerId) {
    const modal = document.getElementById('customer-form-modal');
    const titleEl = document.getElementById('cust-form-title');
    document.getElementById('cust-in-id').value = '';
    document.getElementById('cust-in-name').value = '';
    document.getElementById('cust-in-phone').value = '';
    document.getElementById('cust-in-gender').value = '';
    document.getElementById('cust-in-birth').value = '';
    document.getElementById('cust-in-email').value = '';
    document.getElementById('cust-in-address').value = '';
    document.getElementById('cust-in-allergies').value = '';
    document.getElementById('cust-in-notes').value = '';

    if (customerId) {
      titleEl.textContent = 'Edit Pelanggan';
      try {
        const resp = await fetch(`/api/customers/detail?id=${encodeURIComponent(customerId)}`);
        const data = await resp.json();
        if (data.ok && data.customer) {
          const c = data.customer;
          document.getElementById('cust-in-id').value = c.id || '';
          document.getElementById('cust-in-name').value = c.name || '';
          document.getElementById('cust-in-phone').value = c.phone || '';
          document.getElementById('cust-in-gender').value = c.gender || '';
          document.getElementById('cust-in-birth').value = c.birth_date || '';
          document.getElementById('cust-in-email').value = c.email || '';
          document.getElementById('cust-in-address').value = c.address || '';
          document.getElementById('cust-in-allergies').value = c.allergies || '';
          document.getElementById('cust-in-notes').value = c.notes || '';
        }
      } catch (_) {}
    } else {
      titleEl.textContent = 'Tambah Pelanggan';
    }
    if (modal) modal.classList.remove('hidden');
    setTimeout(() => document.getElementById('cust-in-name')?.focus(), 40);
  };

  window.closeCustomerFormModal = function () {
    document.getElementById('customer-form-modal')?.classList.add('hidden');
  };

  let _custSaveInFlight = false;
  window.submitCustomerForm = async function (ev) {
    ev.preventDefault();
    if (_custSaveInFlight) return;
    _custSaveInFlight = true;
    const btn = document.getElementById('cust-save-btn');
    if (btn) btn.disabled = true;
    const payload = {
      id: document.getElementById('cust-in-id').value.trim(),
      name: document.getElementById('cust-in-name').value.trim(),
      phone: document.getElementById('cust-in-phone').value.trim(),
      gender: document.getElementById('cust-in-gender').value.trim(),
      birth_date: document.getElementById('cust-in-birth').value.trim(),
      email: document.getElementById('cust-in-email').value.trim(),
      address: document.getElementById('cust-in-address').value.trim(),
      allergies: document.getElementById('cust-in-allergies').value.trim(),
      notes: document.getElementById('cust-in-notes').value.trim(),
    };
    try {
      const resp = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal menyimpan pelanggan.');
      if (typeof showToast === 'function') showToast('Data pelanggan berhasil disimpan.', 'success');
      window.closeCustomerFormModal();
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
      window.loadCustomersView();
    } catch (err) {
      if (typeof showToast === 'function') showToast(err.message, 'error');
    } finally {
      _custSaveInFlight = false;
      if (btn) btn.disabled = false;
    }
  };

  window.toggleCustomerStatus = function (cid, action) {
    const doToggle = async () => {
      try {
        const resp = await fetch('/api/customers/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: cid, action }),
        });
        const data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'Gagal mengubah status pelanggan.');
        const msg = action === 'restore'
          ? 'Pelanggan diaktifkan kembali.'
          : (action === 'delete' ? 'Data pelanggan berhasil dihapus (transaksi tetap aman).' : 'Pelanggan dinonaktifkan.');
        if (typeof showToast === 'function') showToast(msg, 'success');
        if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
        window.loadCustomersView();
      } catch (err) {
        if (typeof showToast === 'function') showToast(err.message, 'error');
      }
    };
    let title = 'Konfirmasi Status Pelanggan';
    let confirmMsg = 'Yakin ingin mengubah status pelanggan ini?';
    let variant = 'primary';
    if (action === 'deactivate') {
      title = 'Nonaktifkan Pelanggan';
      confirmMsg = 'Yakin ingin menonaktifkan pelanggan ini?';
      variant = 'warning';
    } else if (action === 'delete') {
      title = 'Hapus Data Pelanggan';
      confirmMsg = 'Yakin ingin menghapus data pelanggan ini? Riwayat transaksi TIDAK akan ikut terhapus.';
      variant = 'danger';
    } else if (action === 'restore') {
      title = 'Aktifkan Pelanggan';
      confirmMsg = 'Yakin ingin mengaktifkan kembali pelanggan ini?';
      variant = 'primary';
    }
    if (typeof requestConfirmAction === 'function') {
      requestConfirmAction(title, confirmMsg, doToggle, variant);
    } else if (window.confirm(confirmMsg)) {
      doToggle();
    }
  };

  window.syncCustomersFromTx = async function () {
    const btn = document.getElementById('cust-sync-btn');
    if (btn) btn.disabled = true;
    try {
      const resp = await fetch('/api/customers/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal tarik data pelanggan.');
      if (typeof showToast === 'function') showToast(`Sinkronisasi selesai: +${data.added || 0} baru, ${data.updated || 0} diperbarui.`, 'success');
      if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
      window.loadCustomersView(1);
    } catch (err) {
      if (typeof showToast === 'function') showToast(err.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.exportCustomersExcel = async function () {
    const btn = document.getElementById('cust-export-btn');
    if (btn) btn.disabled = true;
    try {
      const params = _getCustFilters(1);
      const resp = await fetch('/api/customers/export-excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ params }),
      });
      const ctCust = (resp.headers.get('content-type') || '').toLowerCase();
      if (ctCust.includes('application/json')) {
        const data = await resp.json();
        if (!resp.ok || !data.ok) throw new Error(data.error || 'Gagal membuat file Excel.');
        if (data.cancelled) {
          if (typeof showToast === 'function') showToast('Penyimpanan file dibatalkan.', 'info');
        } else if (typeof showToast === 'function') {
          showToast(`Excel tersimpan: ${data.savedPath || data.filename}`, 'success');
        }
        return;
      }
      if (!resp.ok) throw new Error('Gagal membuat file Excel.');
      const blob = await resp.blob();
      const cd = resp.headers.get('Content-Disposition') || '';
      const m = cd.match(/filename="?([^"]+)"?/i);
      const fname = m ? m[1] : 'Data_Pelanggan.xlsx';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      if (typeof showToast === 'function') showToast(`File ${fname} berhasil diunduh.`, 'success');
    } catch (err) {
      if (typeof showToast === 'function') showToast(err.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.openCustomerDetailModal = async function (cid) {
    const modal = document.getElementById('customer-detail-modal');
    const titleEl = document.getElementById('cust-det-title');
    const subEl = document.getElementById('cust-det-sub');
    const bodyEl = document.getElementById('cust-det-body');
    const editBtn = document.getElementById('cust-det-edit-btn');
    if (modal) modal.classList.remove('hidden');
    if (bodyEl) bodyEl.innerHTML = '<div class="py-6 text-center text-slate-400">Memuat riwayat pelanggan...</div>';
    try {
      const resp = await fetch(`/api/customers/detail?id=${encodeURIComponent(cid)}`);
      const data = await resp.json();
      if (!data.ok) throw new Error(data.error || 'Gagal memuat detail.');
      const c = data.customer || {};
      const st = data.stats || {};
      const txs = Array.isArray(data.transactions) ? data.transactions : [];
      if (titleEl) titleEl.textContent = `${c.name || '-'} (${c.code || '-'})`;
      if (subEl) subEl.textContent = `${c.phone || 'Tanpa No. HP'} • ${c.address || 'Alamat belum diisi'}`;
      if (editBtn) editBtn.onclick = () => { window.closeCustomerDetailModal(); window.openCustomerFormModal(c.id); };

      const allergyBox = c.allergies
        ? `<div class="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 font-semibold">⚠️ Alergi Obat: ${esc(c.allergies)}</div>`
        : '';
      const txHtml = txs.length
        ? `<table class="w-full text-xs text-left border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
             <thead class="bg-slate-50 dark:bg-slate-800 text-[11px] uppercase text-slate-500">
               <tr>
                 <th class="py-2 px-2.5">Invoice</th>
                 <th class="py-2 px-2.5">Tanggal</th>
                 <th class="py-2 px-2.5">Jenis</th>
                 <th class="py-2 px-2.5">Bayar</th>
                 <th class="py-2 px-2.5 text-center">Item</th>
                 <th class="py-2 px-2.5 text-right">Total</th>
                 <th class="py-2 px-2.5 text-center">Status</th>
               </tr>
             </thead>
             <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
               ${txs.map(t => `
                 <tr class="${t.is_void ? 'opacity-50 line-through' : ''}">
                   <td class="py-2 px-2.5 font-mono">${esc(t.invoice_no)}</td>
                   <td class="py-2 px-2.5">${esc(t.date_fmt || t.date)}</td>
                   <td class="py-2 px-2.5">${esc(t.sale_type)}</td>
                   <td class="py-2 px-2.5">${esc(t.payment_method)}</td>
                   <td class="py-2 px-2.5 text-center">${fmtNum(t.item_count || 0)}</td>
                   <td class="py-2 px-2.5 text-right font-semibold">${fmtRp(t.total || 0)}</td>
                   <td class="py-2 px-2.5 text-center">${esc(t.status)}</td>
                 </tr>`).join('')}
             </tbody>
           </table>`
        : '<div class="py-6 text-center text-slate-400">Belum ada riwayat transaksi untuk pelanggan ini.</div>';

      bodyEl.innerHTML = `
        ${allergyBox}
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div class="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5">
            <div class="text-[10px] text-slate-500">Total Transaksi</div>
            <div class="text-sm font-bold">${fmtNum(st.tx_count || 0)}</div>
          </div>
          <div class="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5">
            <div class="text-[10px] text-slate-500">Total Belanja</div>
            <div class="text-sm font-bold text-emerald-600">${fmtRp(st.total_spend || 0)}</div>
          </div>
          <div class="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5">
            <div class="text-[10px] text-slate-500">Rata-rata Nota</div>
            <div class="text-sm font-bold">${fmtRp(st.avg_basket || 0)}</div>
          </div>
          <div class="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5">
            <div class="text-[10px] text-slate-500">Sisa Piutang</div>
            <div class="text-sm font-bold ${Number(st.unpaid_amount || 0) > 0 ? 'text-rose-600' : 'text-slate-700'}">${fmtRp(st.unpaid_amount || 0)}</div>
          </div>
        </div>
        <div class="text-[11px] text-slate-500">Kunjungan pertama: <b>${esc(st.first_visit || '-')}</b> • Terakhir: <b>${esc(st.last_visit || '-')}</b> • Resep: <b>${fmtNum(st.rx_count || 0)}</b></div>
        <div class="overflow-x-auto">${txHtml}</div>`;
    } catch (err) {
      if (bodyEl) bodyEl.innerHTML = `<div class="py-6 text-center text-rose-600">${esc(err.message)}</div>`;
    }
  };

  window.closeCustomerDetailModal = function () {
    document.getElementById('customer-detail-modal')?.classList.add('hidden');
  };

  window.clearPosCustomerAllergyBanner = function () {
    const banner = document.getElementById('pos-customer-allergy-banner');
    if (banner) banner.classList.add('hidden');
  };

  function _showPosAllergyBanner(name, allergies) {
    const banner = document.getElementById('pos-customer-allergy-banner');
    const txt = document.getElementById('pos-customer-allergy-text');
    if (!banner || !txt) return;
    if (!allergies) {
      banner.classList.add('hidden');
      return;
    }
    txt.textContent = `⚠️ Alergi obat (${name || 'Pelanggan'}): ${allergies}`;
    banner.classList.remove('hidden');
  }

  function _hidePosSuggest() {
    document.getElementById('pos-customer-suggest')?.classList.add('hidden');
  }

  function _renderPosSuggest(items) {
    const box = document.getElementById('pos-customer-suggest');
    if (!box) return;
    _custLastSuggest = Array.isArray(items) ? items : [];
    if (!_custLastSuggest.length) {
      box.innerHTML = '<div class="px-3 py-2 text-[11px] text-slate-400">Tidak ada pelanggan cocok.</div>';
      box.classList.remove('hidden');
      return;
    }
    box.innerHTML = _custLastSuggest.map((it, idx) => {
      const badge = it.allergies
        ? `<span class="ml-1.5 inline-flex px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">Alergi: ${esc(it.allergies)}</span>`
        : (it.source === 'history' ? '<span class="ml-1.5 text-[10px] text-slate-400">Riwayat</span>' : '');
      return `
        <button type="button" data-cust-idx="${idx}" class="w-full text-left px-3 py-2 hover:bg-brand-50 dark:hover:bg-slate-800 transition flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">${esc(it.name)}${badge}</div>
            <div class="text-[11px] text-slate-500 truncate">${esc(it.phone || '-')}${it.address ? ' • ' + esc(it.address) : ''}</div>
          </div>
          ${it.code ? `<span class="text-[10px] font-mono text-slate-400 shrink-0">${esc(it.code)}</span>` : ''}
        </button>`;
    }).join('');
    box.classList.remove('hidden');
    box.querySelectorAll('[data-cust-idx]').forEach(btn => {
      btn.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        const item = _custLastSuggest[Number(btn.dataset.custIdx)];
        if (!item) return;
        const nameInp = document.getElementById('pos-customer-name');
        const phoneInp = document.getElementById('pos-customer-phone');
        if (nameInp) nameInp.value = item.name || '';
        if (phoneInp) phoneInp.value = item.phone || '';
        const addrInp = document.getElementById('pos-rx-address');
        if (addrInp && item.address && !addrInp.value.trim()) addrInp.value = item.address;
        _showPosAllergyBanner(item.name, item.allergies);
        _hidePosSuggest();
      });
    });
  }

  async function _fetchPosSuggest(q) {
    try {
      const resp = await fetch(`/api/customers/suggest?q=${encodeURIComponent(q)}&limit=8`);
      const data = await resp.json();
      if (data && data.ok) _renderPosSuggest(data.items || []);
    } catch (_) {}
  }

  document.addEventListener('DOMContentLoaded', () => {
    const nameInp = document.getElementById('pos-customer-name');
    const phoneInp = document.getElementById('pos-customer-phone');
    const wrap = document.getElementById('pos-customer-ac-wrap');
    const onInp = () => {
      const q = (nameInp?.value || '').trim() || (phoneInp?.value || '').trim();
      clearTimeout(_custSuggestTimer);
      _custSuggestTimer = setTimeout(() => _fetchPosSuggest(q), 180);
    };
    nameInp?.addEventListener('input', onInp);
    nameInp?.addEventListener('focus', onInp);
    phoneInp?.addEventListener('input', onInp);
    phoneInp?.addEventListener('focus', onInp);
    document.addEventListener('click', (ev) => {
      if (wrap && !wrap.contains(ev.target)) _hidePosSuggest();
    });
  });
})();


// ===================== ATUR MENU (SEMBUNYIKAN / TAMPILKAN TANPA HAPUS) =====================
(function () {
  const HIDDEN_MENUS_KEY = 'apotek_kasirku_hidden_menus_v1';

  const MENU_CONFIG = [
    {
      group: 'Utama',
      items: [
        { key: 'dashboard', label: 'Dashboard', selector: 'button[data-nav="dashboard"]' },
        { key: 'pos', label: 'Kasir (POS)', selector: 'button[data-nav="pos"]' },
      ],
    },
    {
      group: 'Pelayanan & Retur',
      items: [
        { key: 'prescription', label: 'Resep & Racikan', selector: 'button[data-nav="prescription"]' },
        { key: 'returns', label: 'Retur Obat', selector: 'button[data-nav="returns"]' },
        { key: 'shifts', label: 'Shift Pegawai', selector: 'button[data-nav="shifts"]' },
        { key: 'customers', label: 'Data Pelanggan', selector: 'button[data-nav="customers"]' },
      ],
    },
    {
      group: 'Obat & Gudang',
      items: [
        { key: 'inventory', label: 'Obat & Stok', selector: 'button[data-nav="inventory"]' },
        { key: 'stock-card', label: 'Kartu Stok', selector: 'button[data-nav="stock-card"]' },
        { key: 'stock-opname', label: 'Stock Opname', selector: 'button[data-nav="stock-opname"]' },
        { key: 'mutasi', label: 'Mutasi Obat', selector: 'button[data-nav="mutasi"]' },
        { key: 'fefo', label: 'Batch & FEFO', selector: 'button[data-nav="fefo"]' },
        { key: 'categories', label: 'Harga Jual', selector: 'button[data-nav="categories"]' },
        { key: 'import', label: 'Import Obat', selector: 'button[data-nav="import"]' },
      ],
    },
    {
      group: 'Pembelian & PBF',
      items: [
        { key: 'defekta', label: 'Defekta Obat', selector: 'button[data-nav="defekta"]' },
        { key: 'orders', label: 'Pesanan (SP)', selector: 'button[data-nav="orders"]' },
        { key: 'receiving', label: 'Penerimaan', selector: 'button[data-nav="receiving"]' },
        { key: 'suppliers', label: 'Daftar PBF', selector: 'button[data-nav="suppliers"]' },
      ],
    },
    {
      group: 'Rekap & Laporan',
      items: [
        { key: 'expenses', label: 'Biaya Operasional', selector: 'button[data-nav="expenses"]' },
        {
          key: 'reports',
          label: 'Rekap dan Laporan Apotek',
          selector: 'button[data-nav="reports"]',
          children: [
            { key: 'rv2:penjualan', label: 'Penjualan', selector: 'button[data-rv2-nav="penjualan"]' },
            { key: 'rv2:pembelian', label: 'Pembelian', selector: 'button[data-rv2-nav="pembelian"]' },
            { key: 'rv2:stok', label: 'Stok', selector: 'button[data-rv2-nav="stok"]' },
            { key: 'rv2:keuangan', label: 'Keuangan & Audit', selector: 'button[data-rv2-nav="keuangan"]' },
          ],
        },
        {
          key: 'analysis',
          label: 'Analisis',
          selector: 'button[data-nav="analysis"]',
          children: [
            { key: 'anv2:produk_stok', label: 'Produk & Stok', selector: 'button[data-anv2-nav="produk_stok"]' },
            { key: 'anv2:penjualan', label: 'Penjualan', selector: 'button[data-anv2-nav="penjualan"]' },
            { key: 'anv2:sdm_mitra', label: 'SDM & Mitra', selector: 'button[data-anv2-nav="sdm_mitra"]' },
          ],
        },
        { key: 'pareto', label: 'Perencanaan & Stok', selector: 'button[data-nav="pareto"]' },
        { key: 'target-omset', label: 'Hitung Target Omset', selector: 'button[data-nav="target-omset"]' },
      ],
    },
  ];

  function _readHiddenMenus() {
    if (typeof state === 'object' && state && state.settings && Array.isArray(state.settings.hiddenMenus)) {
      return new Set(state.settings.hiddenMenus.map(String));
    }
    try {
      const raw = localStorage.getItem(HIDDEN_MENUS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return new Set(arr.map(String));
      }
    } catch (_) {}
    return new Set();
  }

  async function _writeHiddenMenus(hiddenSet) {
    const arr = Array.from(hiddenSet).filter(k => k && k !== 'settings');
    try {
      localStorage.setItem(HIDDEN_MENUS_KEY, JSON.stringify(arr));
    } catch (_) {}
    if (typeof state === 'object' && state) {
      if (!state.settings || typeof state.settings !== 'object') state.settings = {};
      state.settings.hiddenMenus = arr;
      if (typeof saveState === 'function') {
        try { await saveState(); } catch (_) {}
      }
    }
  }

  window.applyHiddenMenus = function (overrideSet) {
    const hidden = overrideSet instanceof Set ? overrideSet : _readHiddenMenus();
    MENU_CONFIG.forEach(grp => {
      grp.items.forEach(item => {
        const btn = document.querySelector(`#sidebar ${item.selector}`);
        const isHidden = hidden.has(item.key);
        if (btn) btn.classList.toggle('hidden', isHidden);
        if (item.children) {
          const wrap = btn ? btn.parentElement : null;
          if (wrap && btn && wrap.tagName === 'DIV') {
            wrap.classList.toggle('hidden', isHidden);
          }
          item.children.forEach(ch => {
            const cbtn = document.querySelector(`#sidebar ${ch.selector}`);
            if (cbtn) cbtn.classList.toggle('hidden', isHidden || hidden.has(ch.key));
          });
        }
      });
    });
  };

  let _draftHidden = new Set();

  function _updateSummary() {
    const el = document.getElementById('atur-menu-summary');
    if (!el) return;
    const count = _draftHidden.size;
    el.textContent = count > 0 ? `${count} menu disembunyikan` : 'Semua menu tampil';
  }

  function _escMenuHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function _renderAturMenuList() {
    const box = document.getElementById('atur-menu-list');
    if (!box) return;
    let html = '';
    MENU_CONFIG.forEach(grp => {
      html += `<div class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div class="px-3 py-2 bg-slate-100/80 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">${_escMenuHtml(grp.group)}</div>
        <div class="divide-y divide-slate-100 dark:divide-slate-800/80">`;
      grp.items.forEach(item => {
        const checked = !_draftHidden.has(item.key);
        html += `<label class="flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer">
          <span class="font-semibold text-slate-800 dark:text-slate-100">${_escMenuHtml(item.label)}</span>
          <input type="checkbox" data-menu-key="${_escMenuHtml(item.key)}" ${checked ? 'checked' : ''} class="w-4 h-4 accent-brand-600 rounded cursor-pointer" onchange="window._toggleAturMenuDraft('${_escMenuHtml(item.key)}', this.checked)" />
        </label>`;
        if (item.children) {
          item.children.forEach(ch => {
            const cChecked = !_draftHidden.has(ch.key);
            html += `<label class="flex items-center justify-between gap-3 pl-8 pr-3 py-1.5 bg-slate-50/50 dark:bg-slate-900/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 cursor-pointer">
              <span class="text-[11px] text-slate-600 dark:text-slate-300">↳ ${_escMenuHtml(ch.label)}</span>
              <input type="checkbox" data-menu-key="${_escMenuHtml(ch.key)}" data-parent-key="${_escMenuHtml(item.key)}" ${cChecked ? 'checked' : ''} class="w-3.5 h-3.5 accent-brand-600 rounded cursor-pointer" onchange="window._toggleAturMenuDraft('${_escMenuHtml(ch.key)}', this.checked)" />
            </label>`;
          });
        }
      });
      html += `</div></div>`;
    });
    box.innerHTML = html;
    _updateSummary();
  }

  window._toggleAturMenuDraft = function (key, isVisible) {
    if (isVisible) _draftHidden.delete(key);
    else _draftHidden.add(key);
    _updateSummary();
  };

  window.openAturMenuModal = function () {
    _draftHidden = new Set(_readHiddenMenus());
    _renderAturMenuList();
    const modal = document.getElementById('modal-atur-menu');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  };

  window.closeAturMenuModal = function () {
    const modal = document.getElementById('modal-atur-menu');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  };

  window.resetAturMenuDefaults = function () {
    _draftHidden = new Set();
    _renderAturMenuList();
  };

  window.saveAturMenuModal = async function () {
    window.applyHiddenMenus(_draftHidden);
    window.closeAturMenuModal();
    await _writeHiddenMenus(_draftHidden);
    if (typeof showToast === 'function') {
      showToast('Pengaturan tampilan menu berhasil disimpan.', 'success');
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(() => window.applyHiddenMenus(), 150));
  } else {
    setTimeout(() => window.applyHiddenMenus(), 150);
  }
})();

/* =========================================================================
 * PUSAT NOTIFIKASI HEADER (Modal Tengah — Stok, ED, Jatuh Tempo, Harga)
 * ========================================================================= */
