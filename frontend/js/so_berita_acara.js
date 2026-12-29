// =========================================================================
// so_berita_acara.js — Modul Berita Acara & Riwayat Stock Opname (v73)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function getGroupedSoHistoryDates() {
  const list = Array.isArray(state.stockOpnames) ? state.stockOpnames : [];
  const map = new Map();
  list.forEach(s => {
    if (!s) return;
    const d = String(s.date || '').slice(0, 10);
    if (!d) return;
    const sd = String(s.startDate || d).slice(0, 10);
    const fd = String(s.finishDate || d).slice(0, 10);
    const sat = String(s.startedAt || '');
    const fat = String(s.finishedAt || '');
    if (!map.has(d)) {
      map.set(d, { date: d, startDate: sd, finishDate: fd, startedAt: sat, finishedAt: fat, items: [], itemCount: 0, diffCount: 0, plusValue: 0, minusValue: 0, netValue: 0 });
    }
    const g = map.get(d);
    if (sd && (!g.startDate || sd < g.startDate)) g.startDate = sd;
    if (fd && (!g.finishDate || fd > g.finishDate)) g.finishDate = fd;
    if (sat && (!g.startedAt || sat < g.startedAt)) g.startedAt = sat;
    if (fat && (!g.finishedAt || fat > g.finishedAt)) g.finishedAt = fat;
    const v = Number(s.variance) || 0;
    const imp = Number(s.valueImpact);
    const effImp = Number.isFinite(imp) ? imp : (v * (Number(s.buyPrice) || 0));
    g.items.push(s);
    g.itemCount += 1;
    if (v !== 0) g.diffCount += 1;
    if (effImp > 0) g.plusValue += effImp;
    if (effImp < 0) g.minusValue += effImp;
    g.netValue = g.plusValue + g.minusValue;
  });
  return [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
}

function openSoBeritaAcaraHistoryModal() {
  const modal = document.getElementById('so-ba-history-modal');
  if (!modal) {
    printStockOpnameBeritaAcara();
    return;
  }
  const sEl = document.getElementById('so-ba-history-search');
  if (sEl) sEl.value = '';
  renderSoBeritaAcaraHistoryList();
  modal.classList.remove('hidden');
}

function closeSoBeritaAcaraHistoryModal() {
  const modal = document.getElementById('so-ba-history-modal');
  if (modal) modal.classList.add('hidden');
}

function renderSoBeritaAcaraHistoryList() {
  const tbody = document.getElementById('so-ba-history-tbody');
  const countEl = document.getElementById('so-ba-history-count');
  if (!tbody) return;
  const q = String(document.getElementById('so-ba-history-search')?.value || '').toLowerCase().trim();
  const groups = getGroupedSoHistoryDates().filter(g => {
    if (!q) return true;
    const disp = (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(g.date) : g.date).toLowerCase();
    return g.date.toLowerCase().includes(q) || disp.includes(q);
  });
  if (countEl) countEl.textContent = `${groups.length.toLocaleString('id-ID')} tanggal SO`;

  const tbl = tbody.closest('table');
  const anchor = (tbl && tbl.parentElement) ? tbl.parentElement : tbody.parentElement;
  let pagerEl = document.getElementById('so-ba-history-pager');
  if (anchor && !pagerEl) {
    pagerEl = document.createElement('div');
    pagerEl.id = 'so-ba-history-pager';
    pagerEl.className = 'w-full flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300';
    anchor.insertAdjacentElement('afterend', pagerEl);
  }

  if (!groups.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-xs text-slate-400">Belum ada riwayat Stock Opname yang selesai. Selesaikan sesi SO terlebih dahulu untuk mencetak Berita Acara.</td></tr>`;
    if (pagerEl) { pagerEl.innerHTML = ''; pagerEl.classList.add('hidden'); }
    return;
  }

  const pager = window.__soBaHistoryPager || (window.__soBaHistoryPager = { page: 1, pageSize: 10, lastKey: '' });
  const key = `${q}|${groups.length}`;
  if (pager.lastKey !== key) { pager.lastKey = key; pager.page = 1; }
  const totalPages = Math.max(1, Math.ceil(groups.length / pager.pageSize));
  if (pager.page > totalPages) pager.page = totalPages;
  if (pager.page < 1) pager.page = 1;
  const startIdx = (pager.page - 1) * pager.pageSize;
  const pageGroups = groups.slice(startIdx, startIdx + pager.pageSize);

  tbody.innerHTML = pageGroups.map(g => {
    const dispDate = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(g.date) : g.date;
    const sStart = String(g.startDate || g.date).slice(0, 10);
    const sFinish = String(g.finishDate || g.date).slice(0, 10);
    const dispStart = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(sStart) : sStart;
    const dispFinish = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(sFinish) : sFinish;
    const dateCellHtml = sStart !== sFinish
      ? `${escapeHtml(dispFinish)}<div class="text-[10px] font-normal text-slate-500">Mulai: ${escapeHtml(dispStart)}</div>`
      : escapeHtml(dispDate);
    const netCls = g.netValue > 0 ? 'text-emerald-600' : (g.netValue < 0 ? 'text-rose-600' : 'text-slate-600 dark:text-slate-300');
    const safeDateJs = escapeJsAttr(g.date);
    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
        <td class="py-2.5 px-2 text-center font-bold tabular-nums whitespace-nowrap">${dateCellHtml}</td>
        <td class="py-2.5 px-2 text-center tabular-nums">${g.itemCount.toLocaleString('id-ID')}</td>
        <td class="py-2.5 px-2 text-center tabular-nums font-semibold ${g.diffCount > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500'}">${g.diffCount.toLocaleString('id-ID')}</td>
        <td class="py-2.5 px-2 text-right tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">${formatRupiah(g.plusValue)}</td>
        <td class="py-2.5 px-2 text-right tabular-nums text-rose-600 dark:text-rose-400 font-semibold">${formatRupiah(g.minusValue)}</td>
        <td class="py-2.5 px-2 text-right tabular-nums font-extrabold ${netCls}">${formatRupiah(g.netValue)}</td>
        <td class="py-2.5 px-2 text-center whitespace-nowrap">
          <div class="inline-flex items-center gap-1.5">
            <button type="button" onclick="printStockOpnameBeritaAcara('${safeDateJs}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-600 hover:bg-brand-700 text-white">Cetak Berita Acara</button>
            ${typeof exportSoDetailToPdf === 'function' ? `<button type="button" onclick="exportSoDetailToPdf('${safeDateJs}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200">Rincian PDF</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');

  if (pagerEl) {
    pagerEl.classList.remove('hidden');
    const fromNum = startIdx + 1;
    const toNum = Math.min(groups.length, startIdx + pageGroups.length);
    pagerEl.innerHTML = `
      <div class="flex flex-wrap items-center gap-2">
        <span class="whitespace-nowrap">Menampilkan <b class="tabular-nums">${fromNum.toLocaleString('id-ID')}–${toNum.toLocaleString('id-ID')}</b> dari <b class="tabular-nums">${groups.length.toLocaleString('id-ID')}</b> baris</span>
        <select id="so-ba-page-size" class="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-semibold whitespace-nowrap">
          ${[10, 20, 50, 100].map(sz => `<option value="${sz}" ${sz === pager.pageSize ? 'selected' : ''}>${sz} / hal</option>`).join('')}
        </select>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" data-soba-nav="first" ${pager.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">« Awal</button>
        <button type="button" data-soba-nav="prev" ${pager.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">‹ Sebelumnya</button>
        <span class="px-2 font-bold tabular-nums whitespace-nowrap">Hal ${pager.page.toLocaleString('id-ID')} / ${totalPages.toLocaleString('id-ID')}</span>
        <button type="button" data-soba-nav="next" ${pager.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Berikutnya ›</button>
        <button type="button" data-soba-nav="last" ${pager.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold whitespace-nowrap">Akhir »</button>
      </div>
    `;
    const sel = pagerEl.querySelector('#so-ba-page-size');
    if (sel) sel.onchange = () => { pager.pageSize = Number(sel.value) || 10; pager.page = 1; renderSoBeritaAcaraHistoryList(); };
    pagerEl.querySelectorAll('[data-soba-nav]').forEach(btn => {
      btn.onclick = () => {
        const act = btn.getAttribute('data-soba-nav');
        if (act === 'first') pager.page = 1;
        if (act === 'prev') pager.page = Math.max(1, pager.page - 1);
        if (act === 'next') pager.page = Math.min(totalPages, pager.page + 1);
        if (act === 'last') pager.page = totalPages;
        renderSoBeritaAcaraHistoryList();
      };
    });
  }
}

function printStockOpnameBeritaAcara(targetDate = '') {
  const groups = getGroupedSoHistoryDates();
  if (!groups.length) {
    showToast('Belum ada riwayat Stock Opname yang selesai untuk dicetak sebagai Berita Acara.', 'error');
    return;
  }
  const cleanTarget = String(targetDate || '').slice(0, 10);
  const selectedGroup = cleanTarget
    ? groups.find(g => g.date === cleanTarget)
    : groups[0];
  if (!selectedGroup) {
    const dispMissing = (typeof formatDateDDMMYYYY === 'function' && cleanTarget) ? formatDateDDMMYYYY(cleanTarget) : cleanTarget;
    showToast(`Tidak ditemukan riwayat Stock Opname selesai untuk tanggal ${dispMissing}.`, 'error');
    return;
  }

  const activeSoDate = selectedGroup.date;
  const startSoDate = String(selectedGroup.startDate || activeSoDate).slice(0, 10);
  const finishSoDate = String(selectedGroup.finishDate || activeSoDate).slice(0, 10);
  const dispStart = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(startSoDate) : startSoDate;
  const dispFinish = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(finishSoDate) : finishSoDate;
  const dispStartDateTime = formatSoDateTimeLabel(selectedGroup.startedAt, startSoDate);
  const dispFinishDateTime = formatSoDateTimeLabel(selectedGroup.finishedAt, finishSoDate);
  const baPeriodeLine = `Mulai SO: <b>${escapeHtml(dispStartDateTime)}</b> | SO Selesai: <b>${escapeHtml(dispFinishDateTime)}</b>`;
  const baCatatanTanggal = startSoDate === finishSoDate
    ? `Penghitungan fisik & penyesuaian stok Kartu Stok dilakukan pada <b>${escapeHtml(dispFinish)}</b>.`
    : `Penghitungan fisik dilakukan pada <b>${escapeHtml(dispStart)}</b> s.d. <b>${escapeHtml(dispFinish)}</b>; penyesuaian stok dicatat pada Kartu Stok per <b>${escapeHtml(dispFinish)}</b>.`;
  const storeName = escapeHtml(state?.settings?.storeName || 'POS Apotek Kasirku');
  const apaName = escapeHtml(state?.settings?.apotekerName || 'Apoteker Penanggung Jawab');
  const siaNo = escapeHtml(state?.settings?.siaNumber || '-');

  const plusValue = selectedGroup.plusValue;
  const minusValue = selectedGroup.minusValue;
  const netValue = selectedGroup.netValue;
  const checkedCount = selectedGroup.itemCount;
  const diffRows = [];

  selectedGroup.items.forEach(s => {
    const sysStock = Number(s.systemStock) || 0;
    const physStock = Number(s.physicalStock) || 0;
    const variance = Number(s.variance) || 0;
    const rawImp = Number(s.valueImpact);
    const impact = Number.isFinite(rawImp) ? rawImp : (variance * (Number(s.buyPrice) || 0));
    const noteStr = String(s.notes || '').trim();
    const hasCustomNote = noteStr !== '' && noteStr.toLowerCase() !== 'sesuai';
    if (variance !== 0 || hasCustomNote) {
      const bg = (diffRows.length & 1) === 1 ? '#f8fafc' : '#ffffff';
      diffRows.push(`<tr style="background:${bg};">
        <td style="border:1px solid #cbd5e1;padding:5px 7px;font-family:monospace;">${escapeHtml(s.sku || '')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;font-weight:600;">${escapeHtml(s.medicineName || '')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;">${(Math.round(sysStock * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;">${(Math.round(physStock * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;font-weight:700;">${variance > 0 ? '+' + (Math.round(variance * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : (Math.round(variance * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:right;">${formatRupiah(impact)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;">${escapeHtml(noteStr)}</td>
      </tr>`);
    }
  });

  const html = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;font-size:11.5px;padding:4px;">
      <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:12px;">
        ${typeof getApotekPdfLogoHtml === 'function' ? getApotekPdfLogoHtml(46) : ''}
        <div style="flex:1;">
          <div style="font-size:16px;font-weight:800;color:#0f766e;">BERITA ACARA HASIL STOCK OPNAME</div>
          <div style="font-size:11px;color:#475569;margin-top:3px;">Sarana: <b>${storeName}</b> (SIA: ${siaNo}) | ${baPeriodeLine} | Total Obat Dicatat: <b>${checkedCount.toLocaleString('id-ID')}</b> | Item Berselisih: <b>${selectedGroup.diffCount.toLocaleString('id-ID')}</b></div>
          <div style="font-size:10px;color:#64748b;margin-top:2px;">${baCatatanTanggal}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;">
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Selisih Lebih (HPP)</div>
          <div style="font-size:14px;font-weight:800;color:#0f766e;margin-top:2px;">${formatRupiah(plusValue)}</div>
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Selisih Kurang (HPP)</div>
          <div style="font-size:14px;font-weight:800;color:#be123c;margin-top:2px;">${formatRupiah(minusValue)}</div>
        </div>
        <div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;background:#f8fafc;">
          <div style="font-size:10px;color:#64748b;font-weight:700;text-transform:uppercase;">Selisih Neto (HPP)</div>
          <div style="font-size:14px;font-weight:800;color:#0f172a;margin-top:2px;">${formatRupiah(netValue)}</div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:10.5px;">
        <thead>
          <tr>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:85px;text-align:left;">SKU</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;text-align:left;">Obat Dengan Selisih / Catatan</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:65px;text-align:right;">Sistem</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:65px;text-align:right;">Fisik</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:65px;text-align:right;">Selisih</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:105px;text-align:right;">Nilai HPP</th>
            <th style="border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 7px;width:140px;text-align:left;">Catatan</th>
          </tr>
        </thead>
        <tbody>${diffRows.join('') || '<tr><td colspan="7" style="border:1px solid #cbd5e1;padding:12px;text-align:center;color:#64748b;">Seluruh stok fisik sesuai dengan stok sistem (selisih 0).</td></tr>'}</tbody>
      </table>
      <div style="margin-top:26px;display:flex;justify-content:space-between;font-size:11px;color:#334155;">
        <div style="width:42%;text-align:center;">Petugas Pelaksana SO,<br><br><br><br>${(() => { const off = (selectedGroup.items || []).map(x => String(x?.officer || '').trim()).find(Boolean); return off ? `<b>${escapeHtml(off)}</b>` : '( _______________________ )'; })()}</div>
        <div style="width:42%;text-align:center;">Apoteker Penanggung Jawab,<br><br><br><br><b>${apaName}</b></div>
      </div>
    </div>
  `;

  if (typeof openStyledPrintSheet === 'function') {
    openStyledPrintSheet(html, `Berita_Acara_SO_${activeSoDate}`, 'portrait');
  } else if (typeof triggerFastBrowserPrint === 'function') {
    triggerFastBrowserPrint(html);
  }
}

function applySingleSoVariance(medId) {
  markSingleSoChecked(medId);
}

function applyAllSoVariances() {
  handleFinishStockOpnameClick();
}
