// =========================================================================
// dashboard_render.js — Modul Render Utama Dashboard (v206)
// =========================================================================

let _dashKpiReqSeq = 0;

function _parseDashTxEpochMs(t) {
  if (!t) return 0;
  const rawDate = String(t.date || '').trim();
  const normLocal = rawDate.replace('T', ' ').replace('t', ' ');
  const m = normLocal.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m && m[4]) {
    const dt = new Date(
      Number(m[1]), Number(m[2]) - 1, Number(m[3]),
      Number(m[4]), Number(m[5]), Number(m[6] || 0)
    );
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  const rawTs = String(t.timestamp || '').trim();
  if (rawTs) {
    const ms = Date.parse(rawTs);
    if (Number.isFinite(ms)) return ms;
  }
  if (m) {
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  return 0;
}

function _renderDashShiftBadge(shiftObj) {
  const el = document.getElementById('dash-shift-badge');
  if (!el) return;
  if (shiftObj && (shiftObj.shift_name || shiftObj.employee_name)) {
    const shName = String(shiftObj.shift_name || 'Aktif').trim();
    const empName = String(shiftObj.employee_name || '').trim();
    el.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse"></span><span>Shift Aktif: ${escapeHtml(shName)}${empName ? ' (' + escapeHtml(empName) + ')' : ''}</span>`;
  } else {
    el.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-300"></span><span>Shift: Belum Dibuka</span>`;
  }
}

function renderDashboard() {
  const today = getTodayISO();
  const thisMonth = today.slice(0, 7);
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];
  const medArr = Array.isArray(state?.medicines) ? state.medicines : [];
  const dateLbl = document.getElementById('dash-date-label');
  if (dateLbl) dateLbl.textContent = formatDateDDMMYYYY(today);

  _renderDashShiftBadge(
    (window.__activeEmployeeShift && String(window.__activeEmployeeShift.status || 'open').toLowerCase() === 'open')
      ? window.__activeEmployeeShift
      : null
  );

  const _isVoidDash = (st) => {
    const low = String(st || '').trim().toLowerCase();
    return low === 'batal' || low === 'void' || low === 'dibatalkan' || low === 'cancelled' || low === 'canceled';
  };
  const validTxArr = txArr.filter(t => t && !_isVoidDash(t.status));
  const todayTx = validTxArr.filter(t => normalizeIsoDateForDash(t?.date || t?.timestamp) === today);
  const monthTx = validTxArr.filter(t => normalizeIsoDateForDash(t?.date || t?.timestamp).startsWith(thisMonth));

  // Agregasi omset & HPP persis sama dengan backend /api/dashboard/kpi (tanpa clamp negatif per hari sebelum dijumlah bulanan)
  const dailyMap = new Map();
  monthTx.forEach(t => {
    const d = normalizeIsoDateForDash(t?.date || t?.timestamp);
    if (!d) return;
    if (!dailyMap.has(d)) dailyMap.set(d, { omset: 0, hpp: 0 });
    const g = dailyMap.get(d);
    g.omset += resolveTxTotalAmount(t);
    g.hpp += resolveTxHppAmount(t);
  });

  const retList = Array.isArray(state?.returns) ? state.returns : [];
  retList.forEach(ret => {
    if (!ret || _isVoidDash(ret.status)) return;
    const rtLow = String(ret.type || ret.returnType || 'Retur Penjualan').trim().toLowerCase();
    if (rtLow && !rtLow.includes('jual')) return;
    const d = normalizeIsoDateForDash(ret?.date);
    if (!d || !d.startsWith(thisMonth)) return;
    if (!dailyMap.has(d)) dailyMap.set(d, { omset: 0, hpp: 0 });
    const g = dailyMap.get(d);
    const rawRetVal = Number(ret?.value ?? ret?.total);
    const retVal = Number.isFinite(rawRetVal) ? rawRetVal : parseCurrencyNum(ret?.value ?? ret?.total);
    const rawRetHpp = Number(getSalesReturnHpp(ret));
    const retHpp = Number.isFinite(rawRetHpp) ? rawRetHpp : 0;
    g.omset -= (Number.isFinite(retVal) ? Math.max(0, retVal) : 0);
    g.hpp -= (Number.isFinite(retHpp) ? Math.max(0, retHpp) : 0);
  });

  const todayDayEntry = dailyMap.get(today) || { omset: 0, hpp: 0 };
  const omsetToday = Math.max(0, Number(todayDayEntry.omset) || 0);
  let rawOmsetMonth = 0;
  let rawHppMonth = 0;
  dailyMap.forEach(g => {
    rawOmsetMonth += (Number(g.omset) || 0);
    rawHppMonth += (Number(g.hpp) || 0);
  });
  const omsetMonth = Math.max(0, rawOmsetMonth);
  const hppMonth = Math.max(0, rawHppMonth);
  const labaKotorMonth = omsetMonth - hppMonth;

  const expList = Array.isArray(state?.expenses) ? state.expenses : [];
  const expMonthLocal = expList
    .filter(e => e && normalizeIsoDateForDash(e.date).startsWith(thisMonth))
    .reduce((s, e) => s + Math.max(0, Number(e.amount) || 0), 0);
  const pphPctLocal = typeof getPphFinalPct === 'function' ? getPphFinalPct() : Math.max(0, Number(state?.settings?.pphFinalPct) || 0);
  const pphMonthLocal = omsetMonth * (pphPctLocal / 100);
  const incSoLocal = typeof isPnlIncludeSoVariance === 'function' ? isPnlIncludeSoVariance() : Boolean(state?.settings?.pnlIncludeSoVariance);
  const soVarLocal = incSoLocal
    ? (Array.isArray(state?.stockOpnames) ? state.stockOpnames : [])
        .filter(s => s && !_isVoidDash(s.status) && normalizeIsoDateForDash(s.date).startsWith(thisMonth))
        .reduce((sum, r) => sum + (Number(r.valueImpact) || 0), 0)
    : 0;
  const labaBersihLocal = labaKotorMonth - expMonthLocal - pphMonthLocal + soVarLocal;

  const _renderLabaLine = (el, grossProfit, netProfit) => {
    if (!el) return;
    const netCls = netProfit < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400';
    el.innerHTML = `<span class="${netCls}">Bersih: ${formatRupiah(netProfit)}</span> <span class="text-slate-400 font-normal">• Kotor: ${formatRupiah(grossProfit)}</span>`;
  };

  // Single-pass medicine scan (O(M) berkat O(1) cached getEffectiveMinMax)
  let stockValueHpp = 0;
  let lowOrEmptyCount = 0;
  let expiredCount = 0;
  let expSoonCount = 0;
  const alertEntries = [];
  for (let i = 0; i < medArr.length; i++) {
    const m = medArr[i];
    if (!m) continue;
    const stQty = Math.max(0, Number(m.stock) || 0);
    stockValueHpp += stQty * parseCurrencyNum(m.buyPrice);
    const mm = getEffectiveMinMax(m);
    if (stQty <= 0 || (mm.minStock > 0 && stQty <= mm.minStock)) {
      lowOrEmptyCount += 1;
    }
    const earliestEd = typeof getMedEarliestActiveExpiry === 'function' ? getMedEarliestActiveExpiry(m) : String(m.expiryDate || '').slice(0, 10);
    if (stQty > 0 && earliestEd) {
      if (typeof isExpiredDate === 'function' && isExpiredDate(earliestEd)) {
        expiredCount += 1;
      } else if (isExpiringSoon(earliestEd)) {
        expSoonCount += 1;
      }
    }
    const stInfo = getStockStatus(m, mm);
    if (stInfo.label !== 'Aman' && stInfo.label !== 'Data Kurang') {
      alertEntries.push({
        med: m,
        st: stInfo,
        stock: stQty,
        earliestEd: earliestEd || '9999-12-31',
        priority: Number.isFinite(stInfo.priority) ? stInfo.priority : 9
      });
    }
  }

  // Hutang PBF lokal (hanya hitung urgent jika dueDate valid & <= H+7)
  const rcvListDash = Array.isArray(state?.receivings) ? state.receivings : [];
  let apUnpaidTotal = 0;
  let apUnpaidCount = 0;
  let apUrgentCount = 0;
  const dueThresholdIso = typeof getDaysFromNowISO === 'function' ? getDaysFromNowISO(7) : today;
  rcvListDash.forEach(r => {
    const pLow = String(r?.paymentStatus || 'Lunas').trim().toLowerCase();
    if (pLow === 'lunas' || pLow === 'tunai') return;
    const totVal = Math.max(0, Number(r?.totalPurchaseValue) || 0);
    const paidVal = (r?.paidAmount !== null && r?.paidAmount !== undefined && r?.paidAmount !== '')
      ? Math.max(0, Number(r.paidAmount) || 0)
      : 0;
    const remVal = Math.max(0, totVal - paidVal);
    if (remVal <= 0) return;
    apUnpaidTotal += remVal;
    apUnpaidCount += 1;
    const dDate = String(r?.dueDate || '').trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(dDate) && dDate <= dueThresholdIso) {
      apUrgentCount += 1;
    }
  });

  // Piutang Pelanggan lokal
  let arUnpaidTotal = 0;
  let arUnpaidCount = 0;
  validTxArr.forEach(t => {
    const stLow = String(t.status || '').trim().toLowerCase();
    if (stLow === 'lunas') return;
    const pmLow = String(t.paymentMethod || '').trim().toLowerCase();
    const isAr = ['piutang', 'tempo', 'kredit', 'klaim', 'bpjs'].includes(pmLow)
      || ['piutang', 'belum lunas', 'sebagian'].includes(stLow);
    if (!isAr) return;
    const totV = resolveTxTotalAmount(t);
    const paidV = (t.paidAmount !== null && t.paidAmount !== undefined && t.paidAmount !== '')
      ? Math.max(0, Number(t.paidAmount) || 0)
      : 0;
    const remV = Math.max(0, totV - paidV);
    if (remV <= 0) return;
    arUnpaidTotal += remV;
    arUnpaidCount += 1;
  });

  const elToday = document.getElementById('kpi-omset-today');
  const elTxToday = document.getElementById('kpi-tx-today');
  const elMonth = document.getElementById('kpi-omset-month');
  const elMargin = document.getElementById('kpi-margin-month');
  const elStock = document.getElementById('kpi-stock-value');
  const elSku = document.getElementById('kpi-total-sku');
  const elLow = document.getElementById('kpi-low-stock');
  const elExp = document.getElementById('kpi-exp-soon');
  const kpiApEl = document.getElementById('kpi-ap-unpaid');
  const kpiApInfoEl = document.getElementById('kpi-ap-due-info');
  const kpiArEl = document.getElementById('kpi-ar-unpaid');
  const kpiArInfoEl = document.getElementById('kpi-ar-info');

  if (elToday) elToday.textContent = formatRupiah(omsetToday);
  if (elTxToday) elTxToday.textContent = `${todayTx.length} transaksi`;
  if (elMonth) elMonth.textContent = formatRupiah(omsetMonth);
  _renderLabaLine(elMargin, labaKotorMonth, labaBersihLocal);
  if (elStock) elStock.textContent = formatRupiah(stockValueHpp);
  if (elSku) elSku.textContent = `${medArr.length.toLocaleString('id-ID')} obat`;
  if (elLow) elLow.textContent = lowOrEmptyCount.toLocaleString('id-ID');
  if (elExp) {
    const expParts = [];
    if (expiredCount > 0) expParts.push(`${expiredCount} sudah ED`);
    expParts.push(`${expSoonCount} dekat ED`);
    elExp.textContent = expParts.join(' • ');
  }
  if (kpiApEl) kpiApEl.textContent = formatRupiah(apUnpaidTotal);
  if (kpiApInfoEl) {
    kpiApInfoEl.textContent = apUrgentCount > 0
      ? `${apUrgentCount} faktur jatuh tempo / ≤7 hr`
      : (apUnpaidCount > 0 ? `${apUnpaidCount} faktur tempo (aman)` : 'Tidak ada hutang tempo');
  }
  if (kpiArEl) kpiArEl.textContent = formatRupiah(arUnpaidTotal);
  if (kpiArInfoEl) {
    kpiArInfoEl.textContent = arUnpaidCount > 0
      ? `${arUnpaidCount} nota belum lunas`
      : 'Tidak ada piutang aktif';
  }

  // Sinkronkan angka otoritatif dari SQLite /api/dashboard/kpi (cache 15 dtk valid + anti race-condition)
  try {
    const _applyDashKpi = (kpi) => {
      if (!kpi || !kpi.ok) return;
      if (window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function' && window.ApotekSQLite.getStatus().hasPending) return;
      const srvOmsetToday = Number(kpi.omsetToday);
      const srvTxToday = Number(kpi.todayTxCount);
      const srvOmsetMonth = Number(kpi.omsetMonth);
      const srvLabaMonth = Number(kpi.labaMonth);
      const srvLabaBersih = Number(kpi.labaBersihMonth);
      if (Number.isFinite(srvTxToday) && typeof window.updateTodayTxCache === 'function') {
        window.updateTodayTxCache(srvTxToday, today);
      }
      if (elToday && Number.isFinite(srvOmsetToday)) elToday.textContent = formatRupiah(srvOmsetToday);
      if (elTxToday && Number.isFinite(srvTxToday)) elTxToday.textContent = `${srvTxToday} transaksi`;
      if (elMonth && Number.isFinite(srvOmsetMonth)) elMonth.textContent = formatRupiah(srvOmsetMonth);
      if (elMargin && Number.isFinite(srvLabaMonth) && Number.isFinite(srvLabaBersih)) {
        _renderLabaLine(elMargin, srvLabaMonth, srvLabaBersih);
      }
      if (elStock && Number.isFinite(Number(kpi.stockValueHpp))) {
        elStock.textContent = formatRupiah(Number(kpi.stockValueHpp));
      }
      if (elSku && Number.isFinite(Number(kpi.totalSku))) {
        elSku.textContent = `${Number(kpi.totalSku).toLocaleString('id-ID')} obat`;
      }
      if (kpiApEl && Number.isFinite(Number(kpi.apUnpaidTotal))) {
        kpiApEl.textContent = formatRupiah(Number(kpi.apUnpaidTotal));
      }
      if (kpiApInfoEl && Number.isFinite(Number(kpi.apUrgentCount))) {
        const uCnt = Number(kpi.apUrgentCount);
        const tCnt = Number(kpi.apUnpaidCount) || 0;
        kpiApInfoEl.textContent = uCnt > 0
          ? `${uCnt} faktur jatuh tempo / ≤7 hr`
          : (tCnt > 0 ? `${tCnt} faktur tempo (aman)` : 'Tidak ada hutang tempo');
      }
      if (kpiArEl && Number.isFinite(Number(kpi.arUnpaidTotal))) {
        kpiArEl.textContent = formatRupiah(Number(kpi.arUnpaidTotal));
      }
      if (kpiArInfoEl && Number.isFinite(Number(kpi.arUnpaidCount))) {
        const arCnt = Number(kpi.arUnpaidCount);
        kpiArInfoEl.textContent = arCnt > 0 ? `${arCnt} nota belum lunas` : 'Tidak ada piutang aktif';
      }
      if ('activeShift' in kpi) {
        _renderDashShiftBadge(kpi.activeShift || null);
      }
    };

    const _hasPendingSync = Boolean(window.ApotekSQLite && typeof window.ApotekSQLite.getStatus === 'function' && window.ApotekSQLite.getStatus().hasPending);
    const _topTxId = txArr.length ? String(txArr[0]?.id || '') : '';
    const _soLen = Array.isArray(state?.stockOpnames) ? state.stockOpnames.length : 0;
    const _rcvLen = rcvListDash.length;
    const _kpiKey = `${today}|${txArr.length}|${_topTxId}|${retList.length}|${expList.length}|${_soLen}|${_rcvLen}|${medArr.length}`;
    if (!_hasPendingSync && _dashKpiCache && _dashKpiCache.data && _dashKpiCache.key === _kpiKey && (Date.now() - (_dashKpiCache.ts || 0)) < 15000) {
      _applyDashKpi(_dashKpiCache.data);
    } else if (!_hasPendingSync) {
      const reqSeq = ++_dashKpiReqSeq;
      fetch('/api/dashboard/kpi?today=' + encodeURIComponent(today), { cache: 'no-store' })
        .then(r => (r && r.ok) ? r.json() : null)
        .then(kpi => {
          if (reqSeq !== _dashKpiReqSeq || !kpi || !kpi.ok) return;
          _dashKpiCache = { key: _kpiKey, ts: Date.now(), data: kpi };
          _applyDashKpi(kpi);
        })
        .catch(() => {});
    }
  } catch (_) {}

  // Urutkan peringatan stok berdasarkan urgensi (Habis -> Sudah ED -> Menipis -> Mendekati ED)
  alertEntries.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.priority === 1 || a.priority === 3) return a.earliestEd.localeCompare(b.earliestEd);
    return a.stock - b.stock;
  });
  const alertsTbody = document.getElementById('dashboard-alerts-tbody');
  if (alertsTbody) {
    if (!alertEntries.length) {
      alertsTbody.innerHTML = `<tr><td colspan="4" class="py-5 text-center text-xs text-slate-400">Semua stok aman &amp; belum mendekati ED.</td></tr>`;
    } else {
      alertsTbody.innerHTML = alertEntries.slice(0, 5).map(entry => {
        const m = entry.med;
        const st = entry.st;
        const dispEd = entry.earliestEd !== '9999-12-31' ? entry.earliestEd : m.expiryDate;
        const stkFmt = (Math.round(entry.stock * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
        return `
          <tr>
            <td class="py-2 pr-2 font-semibold text-left col-med-name">${escapeHtml(m.name)}</td>
            <td class="py-2 px-2 tabular-nums font-bold text-center">${stkFmt}</td>
            <td class="py-2 px-2 text-xs tabular-nums text-center">${escapeHtml(formatDateDDMMYYYY(dispEd))}</td>
            <td class="py-2 pl-2 text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${st.badgeClass}">${escapeHtml(st.label)}</span></td>
          </tr>
        `;
      }).join('');
    }
  }

  // Transaksi Terbaru (hanya transaksi sah / non-void, urut waktu lokal kronologis terbaru)
  const sortedTx = validTxArr
    .map(t => ({ tx: t, ms: _parseDashTxEpochMs(t) }))
    .sort((a, b) => (b.ms - a.ms) || String(b.tx.id || '').localeCompare(String(a.tx.id || '')))
    .slice(0, 5);
  const txTbody = document.getElementById('dashboard-tx-tbody');
  if (txTbody) {
    if (!sortedTx.length) {
      txTbody.innerHTML = `<tr><td colspan="4" class="py-5 text-center text-xs text-slate-400">Belum ada transaksi.</td></tr>`;
    } else {
      txTbody.innerHTML = sortedTx.map(({ tx: t }) => {
        const pm = String(t.paymentMethod || 'Tunai').trim();
        const pmCls = pm.toLowerCase() === 'piutang'
          ? 'text-purple-600 dark:text-purple-400'
          : 'text-slate-400';
        const dtSub = typeof formatTxDateTime === 'function' ? formatTxDateTime(t) : formatDateDDMMYYYY(t.date);
        return `
          <tr>
            <td class="py-2 pr-2 text-center">
              <div class="font-mono text-xs font-semibold">${escapeHtml(t.id)}</div>
              <div class="text-[10px] text-slate-400 tabular-nums">${escapeHtml(dtSub)}</div>
            </td>
            <td class="py-2 px-2 text-center">
              <div class="font-medium">${escapeHtml(t.customer || 'Umum')}</div>
              <div class="text-[10px] font-semibold ${pmCls}">${escapeHtml(pm)}</div>
            </td>
            <td class="py-2 px-2 font-bold tabular-nums text-center">${formatRupiah(resolveTxTotalAmount(t))}</td>
            <td class="py-2 pl-2 text-center">${iconActionBtn('Struk', 'text-sky-600', `openReceiptModal('${escapeJsAttr(t.id)}')`, ICON_RECEIPT)}</td>
          </tr>
        `;
      }).join('');
    }
  }
}
