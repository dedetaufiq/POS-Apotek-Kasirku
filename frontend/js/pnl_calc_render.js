// =========================================================================
// pnl_calc_render.js — Modul Kalkulasi & Render Laba Rugi (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function computeProfitLossData({ dateFrom = '', dateTo = '', yearFilter = '', query = '', groupMode = 'daily' } = {}) {
  const q = String(query || '').toLowerCase().trim();
  const pphPct = getPphFinalPct();
  const includeSo = isPnlIncludeSoVariance();
  const pkFn = (d) => {
    const s = String(d || '').trim().slice(0, 10);
    if (groupMode === 'monthly') return s.slice(0, 7);
    if (groupMode === 'yearly') return s.slice(0, 4);
    return s;
  };
  const inFilter = (d) => {
    const iso = String(d || '').trim().slice(0, 10);
    if (!iso) return false;
    if (typeof isDateInRange === 'function' && !isDateInRange(iso, dateFrom, dateTo)) return false;
    if (yearFilter && !iso.startsWith(yearFilter)) return false;
    return true;
  };

  const map = new Map();
  const ensure = (k) => {
    if (!map.has(k)) map.set(k, { period: k, grossSales: 0, retSales: 0, grossHpp: 0, retHpp: 0, expenses: 0, rugiBap: 0, soVar: 0 });
    return map.get(k);
  };

  const _isVoidStatus = (st) => {
    const low = String(st || '').trim().toLowerCase();
    return low === 'batal' || low === 'void' || low === 'dibatalkan' || low === 'cancelled' || low === 'canceled';
  };

  (state.transactions || []).forEach(t => {
    if (!t || _isVoidStatus(t.status)) return;
    if (!inFilter(t?.date || t?.timestamp)) return;
    if (q && !String(t?.customer || '').toLowerCase().includes(q) && !String(t?.id || '').toLowerCase().includes(q)) return;
    const g = ensure(pkFn(t?.date || t?.timestamp));
    g.grossSales += (typeof resolveTxTotalAmount === 'function' ? resolveTxTotalAmount(t) : (Number(t?.total) || 0));
    g.grossHpp += (typeof resolveTxHppAmount === 'function' ? resolveTxHppAmount(t) : (Number(t?.hppTotal) || 0));
  });

  (state.returns || []).forEach(ret => {
    if (!ret || _isVoidStatus(ret.status) || (ret.type || 'Retur Penjualan') !== 'Retur Penjualan') return;
    if (!inFilter(ret.date)) return;
    if (q && !String(ret.medicineName || '').toLowerCase().includes(q) && !String(ret.refNo || '').toLowerCase().includes(q) && !String(ret.id || '').toLowerCase().includes(q)) return;
    const g = ensure(pkFn(ret.date));
    g.retSales += Math.max(0, Number(ret.value) || 0);
    g.retHpp += Math.max(0, typeof getSalesReturnHpp === 'function' ? getSalesReturnHpp(ret) : 0);
  });

  const expList = [];
  (state.expenses || []).forEach(e => {
    if (!inFilter(e?.date)) return;
    if (q && !String(e?.title || '').toLowerCase().includes(q) && !String(e?.category || '').toLowerCase().includes(q)) return;
    const amt = Math.max(0, Number(e?.amount) || 0);
    ensure(pkFn(e.date)).expenses += amt;
    expList.push(e);
  });

  const soList = [];
  (state.stockOpnames || []).forEach(s => {
    if (!s || _isVoidStatus(s.status)) return;
    if (!inFilter(s?.date)) return;
    if (q && !String(s?.medicineName || '').toLowerCase().includes(q) && !String(s?.sku || '').toLowerCase().includes(q)) return;
    const imp = Number(s?.valueImpact) || 0;
    ensure(pkFn(s.date)).soVar += imp;
    soList.push(s);
  });

  const destrList = [];
  (state.stockDestructions || []).forEach(d => {
    if (!d || _isVoidStatus(d.status)) return;
    if (!inFilter(d?.date)) return;
    if (q && !String(d?.medicineName || '').toLowerCase().includes(q) && !String(d?.docNo || d?.id || '').toLowerCase().includes(q) && !String(d?.reason || '').toLowerCase().includes(q)) return;
    const loss = Math.max(0, Number(d?.valueLoss ?? d?.value_loss) || 0);
    if (loss <= 0) return;
    ensure(pkFn(d.date)).rugiBap += loss;
    destrList.push(d);
  });

  const rows = [...map.values()].sort((a, b) => b.period.localeCompare(a.period)).map(g => {
    const netSales = Math.max(0, g.grossSales - g.retSales);
    const netHpp = Math.max(0, g.grossHpp - g.retHpp);
    const grossProfit = netSales - netHpp;
    const pphFinal = netSales * (pphPct / 100);
    const soApplied = includeSo ? g.soVar : 0;
    const netProfit = grossProfit - g.expenses - g.rugiBap - pphFinal + soApplied;
    return { ...g, netSales, netHpp, grossProfit, pphFinal, soApplied, netProfit };
  });

  const totGrossSales = rows.reduce((s, r) => s + r.grossSales, 0);
  const totRetSales = rows.reduce((s, r) => s + r.retSales, 0);
  const totNetSales = rows.reduce((s, r) => s + r.netSales, 0);
  const totNetHpp = rows.reduce((s, r) => s + r.netHpp, 0);
  const totGrossProfit = totNetSales - totNetHpp;
  const totExpenses = rows.reduce((s, r) => s + r.expenses, 0);
  const totRugiBap = rows.reduce((s, r) => s + r.rugiBap, 0);
  const totPphFinal = totNetSales * (pphPct / 100);
  const totSoVar = rows.reduce((s, r) => s + r.soVar, 0);
  const totSoApplied = includeSo ? totSoVar : 0;
  const totNetProfit = totGrossProfit - totExpenses - totRugiBap - totPphFinal + totSoApplied;

  return {
    pphPct,
    includeSo,
    rows,
    expList,
    destrList,
    soList,
    totGrossSales,
    totRetSales,
    totNetSales,
    totNetHpp,
    totGrossProfit,
    totExpenses,
    totRugiBap,
    totPphFinal,
    totSoVar,
    totSoApplied,
    totNetProfit
  };
}

function renderPnlAnalysis() {
  if (typeof syncPnlSettingsUI === 'function') syncPnlSettingsUI();
  const fromEl = document.getElementById('pnl-date-from');
  const toEl = document.getElementById('pnl-date-to');
  const grpEl = document.getElementById('pnl-group-select');
  if (fromEl && !fromEl.value) {
    const t = getTodayISO();
    fromEl.value = t.slice(0, 7) + '-01';
    const dEl = document.getElementById('pnl-date-from-display');
    if (dEl) dEl.value = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(fromEl.value) : fromEl.value;
  }
  if (toEl && !toEl.value) {
    toEl.value = getTodayISO();
    const dEl = document.getElementById('pnl-date-to-display');
    if (dEl) dEl.value = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(toEl.value) : toEl.value;
  }
  const data = computeProfitLossData({
    dateFrom: fromEl?.value || '',
    dateTo: toEl?.value || '',
    groupMode: grpEl?.value || 'daily'
  });
  const pphLbl = String(data.pphPct).replace('.', ',') + '%';
  const cardsEl = document.getElementById('pnl-kpi-cards');
  if (cardsEl) {
    cardsEl.innerHTML = `
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
        <span class="text-[11px] font-semibold text-slate-500">Omset Bersih</span>
        <p class="text-base font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">${formatRupiah(data.totNetSales)}</p>
        <p class="text-[10px] text-slate-400">Retur: -${formatRupiah(data.totRetSales)}</p>
      </div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
        <span class="text-[11px] font-semibold text-slate-500">Laba Kotor</span>
        <p class="text-base font-extrabold text-brand-700 dark:text-brand-400 tabular-nums mt-0.5">${formatRupiah(data.totGrossProfit)}</p>
        <p class="text-[10px] text-slate-400">HPP: ${formatRupiah(data.totNetHpp)}</p>
      </div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
        <span class="text-[11px] font-semibold text-slate-500">Beban Ops, BAP &amp; PPh (${escapeHtml(pphLbl)})</span>
        <p class="text-base font-extrabold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">${formatRupiah(data.totExpenses + (data.totRugiBap || 0) + data.totPphFinal)}</p>
        <p class="text-[10px] text-slate-400">Ops ${formatRupiah(data.totExpenses)}${(data.totRugiBap || 0) > 0 ? ` • BAP ${formatRupiah(data.totRugiBap)}` : ''} • PPh ${formatRupiah(data.totPphFinal)}</p>
      </div>
      <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
        <span class="text-[11px] font-semibold text-slate-500">Selisih SO (${data.includeSo ? 'Aktif' : 'Catatan'})</span>
        <p class="text-base font-extrabold ${data.totSoVar < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'} tabular-nums mt-0.5">${formatRupiah(data.totSoVar)}</p>
        <p class="text-[10px] text-slate-400">${data.includeSo ? 'Ikut memotong/menambah laba' : 'Tidak memotong laba bersih'}</p>
      </div>
      <div class="rounded-xl ${data.totNetProfit >= 0 ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800'} border p-3">
        <span class="text-[11px] font-bold ${data.totNetProfit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}">Laba Bersih</span>
        <p class="text-base font-extrabold ${data.totNetProfit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'} tabular-nums mt-0.5">${formatRupiah(data.totNetProfit)}</p>
        <p class="text-[10px] text-slate-500">Margin: ${data.totNetSales > 0 ? ((data.totNetProfit / data.totNetSales) * 100).toFixed(1) : '0.0'}%</p>
      </div>
    `;
  }
  const stBody = document.getElementById('pnl-statement-tbody');
  if (stBody) {
    const pct = (v) => data.totNetSales > 0 ? ((v / data.totNetSales) * 100).toFixed(1) + '%' : '0.0%';
    stBody.innerHTML = `
      <tr><td class="py-2 px-3">1. Penjualan Kotor (Omset Bruto)</td><td class="py-2 px-3 text-right tabular-nums">${formatRupiah(data.totGrossSales)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">-</td></tr>
      <tr><td class="py-2 px-3">2. (-) Retur Penjualan</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totRetSales)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">-</td></tr>
      <tr class="bg-slate-50 dark:bg-slate-800/40 font-semibold"><td class="py-2 px-3">3. Penjualan Bersih (Net Sales)</td><td class="py-2 px-3 text-right tabular-nums">${formatRupiah(data.totNetSales)}</td><td class="py-2 px-3 text-center text-xs">100%</td></tr>
      <tr><td class="py-2 px-3">4. (-) Harga Pokok Penjualan (HPP Bersih)</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totNetHpp)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">${pct(data.totNetHpp)}</td></tr>
      <tr class="bg-brand-50/50 dark:bg-brand-950/20 font-bold"><td class="py-2 px-3">5. Laba Kotor (Gross Profit)</td><td class="py-2 px-3 text-right tabular-nums text-brand-700 dark:text-brand-400">${formatRupiah(data.totGrossProfit)}</td><td class="py-2 px-3 text-center text-xs">${pct(data.totGrossProfit)}</td></tr>
      <tr><td class="py-2 px-3">6. (-) Beban Operasional (${data.expList.length} catatan)</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totExpenses)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">${pct(data.totExpenses)}</td></tr>
      <tr><td class="py-2 px-3">7. (-) Kerugian Pemusnahan Obat / BAP (${(data.destrList || []).length} baris)</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totRugiBap || 0)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">${pct(data.totRugiBap || 0)}</td></tr>
      <tr><td class="py-2 px-3">8. (-) Estimasi PPh Final (${escapeHtml(pphLbl)})</td><td class="py-2 px-3 text-right tabular-nums text-rose-600">-${formatRupiah(data.totPphFinal)}</td><td class="py-2 px-3 text-center text-xs text-slate-500">${escapeHtml(pphLbl)}</td></tr>
      <tr><td class="py-2 px-3">9. Selisih Stock Opname (${data.soList.length} baris)</td><td class="py-2 px-3 text-right tabular-nums ${data.totSoVar < 0 ? 'text-rose-600' : 'text-slate-700 dark:text-slate-200'}">${formatRupiah(data.totSoVar)}</td><td class="py-2 px-3 text-center text-[11px] font-semibold ${data.includeSo ? 'text-rose-600' : 'text-slate-400'}">${data.includeSo ? 'Masuk Laba' : 'Catatan'}</td></tr>
      <tr class="bg-emerald-50/70 dark:bg-emerald-950/30 font-extrabold text-sm"><td class="py-2.5 px-3">10. LABA BERSIH (Net Profit)</td><td class="py-2.5 px-3 text-right tabular-nums ${data.totNetProfit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600'}">${formatRupiah(data.totNetProfit)}</td><td class="py-2.5 px-3 text-center text-xs">${pct(data.totNetProfit)}</td></tr>
    `;
  }
  const periodBody = document.getElementById('pnl-period-tbody');
  if (periodBody) {
    periodBody.innerHTML = data.rows.length
      ? data.rows.map(r => `
          <tr>
            <td class="py-2 px-3 text-center tabular-nums font-semibold">${escapeHtml(typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(r.period) : r.period)}</td>
            <td class="py-2 px-3 text-right tabular-nums">${formatRupiah(r.netSales)}</td>
            <td class="py-2 px-3 text-right tabular-nums">${formatRupiah(r.netHpp)}</td>
            <td class="py-2 px-3 text-right tabular-nums font-semibold text-brand-700 dark:text-brand-400">${formatRupiah(r.grossProfit)}</td>
            <td class="py-2 px-3 text-right tabular-nums text-rose-600">${formatRupiah(r.expenses + (r.rugiBap || 0))}${(r.rugiBap || 0) > 0 ? `<div class="text-[9px] text-slate-400">BAP: ${formatRupiah(r.rugiBap)}</div>` : ""}</td>
            <td class="py-2 px-3 text-right tabular-nums text-amber-700 dark:text-amber-400">${formatRupiah(r.pphFinal)}</td>
            <td class="py-2 px-3 text-right tabular-nums ${r.soVar < 0 ? 'text-rose-600' : 'text-slate-600 dark:text-slate-300'}">${formatRupiah(r.soVar)}</td>
            <td class="py-2 px-3 text-right tabular-nums font-extrabold ${r.netProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}">${formatRupiah(r.netProfit)}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="8" class="py-5 text-center text-xs text-slate-400">Belum ada data pada periode ini.</td></tr>`;
  }
}
