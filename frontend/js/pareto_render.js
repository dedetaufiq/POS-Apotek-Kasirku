// =========================================================================
// pareto_render.js — Modul Render Pareto & Min-Max (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function renderParetoAndMinMax() {
  if (typeof syncAnalysisTabUI === 'function') syncAnalysisTabUI();
  if (typeof syncMinMaxParamInputsFromSettings === 'function') syncMinMaxParamInputsFromSettings();
  const medArr = Array.isArray(state?.medicines) ? state.medicines : [];
  const medById = new Map(medArr.map(m => [String(m.id), m]));
  const txArr = Array.isArray(state?.transactions) ? state.transactions : [];

  // Tab Pareto dipindahkan ke Analisis → Pareto / ABC (server-side SQLite); lewati komputasi duplikat bila panel tersembunyi
  if (activeAnalysisTab === 'pareto') {
    const periodMode = document.getElementById('pareto-period-select')?.value || 'all';
    const startIso = document.getElementById('pareto-date-from')?.value || '';
    const endIso = document.getElementById('pareto-date-to')?.value || '';
    const allPareto = getParetoRankedRows({ periodMode, startIso, endIso });
    updateParetoSummaryBanner(allPareto, periodMode, startIso, endIso);
    const paretoSearch = String(document.getElementById('pareto-search-input')?.value || '').trim().toLowerCase();
    const paretoRows = allPareto.filter(r => {
      if (!paretoSearch) return true;
      return String(r.name || '').toLowerCase().includes(paretoSearch) ||
        String(r.sku || '').toLowerCase().includes(paretoSearch) ||
        String(r.abcClass || '').toLowerCase() === paretoSearch;
    });
    const paretoTbody = document.getElementById('pareto-tbody');
    if (paretoTbody) {
      paretoTbody.innerHTML = paretoRows.length ? paretoRows.map(r => {
        const unitLbl = r.unit || (medById.get(String(r.sku)) ? getMedSellUnitName(medById.get(String(r.sku))) : 'Strip');
        const retBadge = r.returnQty > 0
          ? `<div class="text-[10px] font-medium text-rose-600 dark:text-rose-400">Retur: -${Number(r.returnQty).toLocaleString('id-ID')} ${escapeHtml(unitLbl)} (-${formatRupiah(r.returnValue)})</div>`
          : '';
        return `
          <tr>
            <td class="py-2 pr-2 text-xs tabular-nums text-center">${r.rank}</td>
            <td class="py-2 px-2 font-mono text-xs text-center">${escapeHtml(r.sku)}</td>
            <td class="py-2 px-2 font-semibold text-left col-med-name">
              <div>${escapeHtml(r.name)}</div>
              ${retBadge}
            </td>
            <td class="py-2 px-2 text-xs text-slate-600 dark:text-slate-300 text-center">${escapeHtml(unitLbl)}</td>
            <td class="py-2 px-2 tabular-nums text-center">${Number(r.qty || 0).toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
            <td class="py-2 px-2 tabular-nums font-bold text-center">${formatRupiah(r.value)}</td>
            <td class="py-2 px-2 tabular-nums text-xs text-center">${Number(r.cumPct || 0).toFixed(1)}%</td>
            <td class="py-2 pl-2 text-center"><span class="px-2 py-0.5 rounded-full text-xs font-bold ${r.badge}">${r.abcClass}</span></td>
          </tr>
        `;
      }).join('') : `<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">Tidak ada data analisis Pareto pada periode ini.</td></tr>`;
    }
  }

  const mmSearch = String(document.getElementById('minmax-search-input')?.value || '').trim().toLowerCase();
  const mmList = medArr.filter(m => {
    if (!mmSearch) return true;
    return String(m.name || '').toLowerCase().includes(mmSearch) || String(m.sku || '').toLowerCase().includes(mmSearch);
  });
  const mmTbody = document.getElementById('minmax-tbody');
  if (mmTbody) {
    const spInfoMap = getActiveSpInfoMap();
    mmTbody.innerHTML = mmList.length ? mmList.map(m => {
      const stock = Number(m.stock) || 0;
      const unitLbl = getMedSellUnitName(m);
      const mm = getEffectiveMinMax(m);
      const minS = mm.minStock;
      const maxS = mm.maxStock;
      const stInfo = getStockStatus(m);
      const rec = (stock <= 0 || (minS > 0 && stock <= minS)) ? Math.max(1, Math.ceil(Math.max(maxS, minS, 1) - Math.max(0, stock))) : 0;
      const activeSpList = getActiveSpInfoForMedicine(m, spInfoMap);
      const spBadgeHtml = activeSpList.length
        ? `<div class="mt-1 flex flex-wrap items-center gap-1">${activeSpList.map(sp =>
            `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${sp.isDraft ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'}">Sudah di SP: ${escapeHtml(sp.label)} (${escapeHtml(sp.statusText)})</span>`
          ).join('')}</div>`
        : '';
      const formulaSub = (mm.avgDailySales > 0)
        ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Rata-rata (${mm.avgDays || 30} hr): ${Number(mm.avgDailySales).toFixed(1)} ${escapeHtml(unitLbl)}/hr • LT: ${mm.leadTimeDays} hr • SS: ${mm.safetyStock} ${escapeHtml(unitLbl)} (${mm.safetyDays} hr) • Siklus: ${mm.cycleDays} hr</div>`
        : '';
      const noteHtml = mm.missingNote
        ? `<div class="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">${escapeHtml(mm.missingNote)}</div>`
        : '';
      const reorderBtnClass = rec > 0
        ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm'
        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200';
      return `
        <tr>
          <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(m.sku)}</td>
          <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
            <div>${escapeHtml(m.name)}</div>
            ${formulaSub}
            ${noteHtml}
            ${spBadgeHtml}
          </td>
          <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${stock.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums align-middle text-center">${minS > 0 ? `${minS.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}` : '-'}</td>
          <td class="py-2.5 px-2 tabular-nums align-middle text-center">${maxS > 0 ? `${maxS.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}` : '-'}</td>
          <td class="py-2.5 px-2 align-middle text-center"><span class="inline-block px-2 py-0.5 rounded-full text-xs font-bold ${stInfo.badgeClass}">${escapeHtml(stInfo.label)}</span></td>
          <td class="py-2.5 px-2 text-center tabular-nums font-bold align-middle ${rec > 0 ? 'text-amber-600' : 'text-slate-400'}">${rec > 0 ? '+' + rec.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
          <td class="py-2.5 px-2 align-middle text-center">
            <button type="button" onclick="reorderSingleMedicineToSp('${escapeJsAttr(m.id)}')"
              class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${reorderBtnClass}">
              Reorder
            </button>
          </td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Tidak ada data obat.</td></tr>`;
  }

  const consTbody = document.getElementById('consumption-tbody');
  if (consTbody) {
    const consSearch = String(document.getElementById('consumption-search-input')?.value || '').trim().toLowerCase();
    const consList = computeConsumptionAnalysisRows(consSearch);
    const spInfoMap = getActiveSpInfoMap();

    consTbody.innerHTML = consList.length ? consList.map(r => {
      const unitLbl = r.unitLbl;
      const activeSpList = getActiveSpInfoForMedicine(r.med, spInfoMap);
      const spBadgeHtml = activeSpList.length
        ? `<div class="mt-1 flex flex-wrap items-center gap-1">${activeSpList.map(sp =>
            `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${sp.isDraft ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'}">Sudah di SP: ${escapeHtml(sp.label)} (${escapeHtml(sp.statusText)})</span>`
          ).join('')}</div>`
        : '';
      const subFormula = r.soldQty > 0
        ? `<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Periode: ${r.leadMonths} bln • Buffer: ${r.bufferPct}% • Basis: ${Math.round(r.activeDays)} hr</div>`
        : `<div class="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">Data kurang: belum ada riwayat penjualan bersih.</div>`;
      const orderBtnClass = r.orderPlan > 0
        ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm'
        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200';
      return `
        <tr>
          <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(r.sku)}</td>
          <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
            <div>${escapeHtml(r.name)}</div>
            ${subFormula}
            ${spBadgeHtml}
          </td>
          <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums align-middle text-center">${r.soldQty.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums align-middle text-center">${r.avgPerMonth > 0 ? Number(r.avgPerMonth).toFixed(1) + ' ' + escapeHtml(unitLbl) : '-'}</td>
          <td class="py-2.5 px-2 tabular-nums font-semibold align-middle text-center">${r.totalNeed > 0 ? r.totalNeed.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
          <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${r.curStock.toLocaleString('id-ID')} ${escapeHtml(unitLbl)}</td>
          <td class="py-2.5 px-2 text-center tabular-nums font-bold align-middle ${r.orderPlan > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${r.orderPlan > 0 ? '+' + r.orderPlan.toLocaleString('id-ID') + ' ' + escapeHtml(unitLbl) : '-'}</td>
          <td class="py-2.5 px-2 align-middle text-center">
            <button type="button" onclick="orderSingleConsumptionItemToSp('${escapeJsAttr(r.id)}', ${Number(r.orderPlan) || 0})"
              class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${orderBtnClass}">
              Reorder
            </button>
          </td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="9" class="py-6 text-center text-xs text-slate-400">Tidak ada data perencanaan obat.</td></tr>`;
  }

  const deathTbody = document.getElementById('deathstock-tbody');
  if (deathTbody) {
    const minIdleDays = Math.max(1, parseInt(document.getElementById('deathstock-days-select')?.value, 10) || 90);
    const deathSearch = String(document.getElementById('deathstock-search-input')?.value || '').trim().toLowerCase();
    const deathRows = computeDeathStockRows(deathSearch, minIdleDays);
    const dsInfoEl = document.getElementById('deathstock-summary-info');
    if (dsInfoEl) {
      const totalDeadVal = deathRows.reduce((s, r) => s + (Number(r.deadValue) || 0), 0);
      dsInfoEl.textContent = `${deathRows.length.toLocaleString('id-ID')} item • Total Nilai Stok Mati: ${formatRupiah(totalDeadVal)}`;
    }

    deathTbody.innerHTML = deathRows.length ? deathRows.map(r => {
      const lastTrxLbl = r.hasSaleRecord ? formatDateDDMMYYYY(r.lastSaleDate) : 'Belum pernah terjual';
      const idleLbl = r.hasSaleRecord ? `${r.idleDays.toLocaleString('id-ID')} hari` : '-';
      return `
        <tr>
          <td class="py-2.5 px-2 font-mono text-xs font-semibold align-middle text-center">${escapeHtml(r.sku)}</td>
          <td class="py-2.5 px-2 font-semibold align-middle text-left col-med-name">
            <div>${escapeHtml(r.name)}</div>
          </td>
          <td class="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300 align-middle text-center">${escapeHtml(r.unitLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${r.stockQty.toLocaleString('id-ID')} ${escapeHtml(r.unitLbl)}</td>
          <td class="py-2.5 px-2 text-xs tabular-nums align-middle text-center">${escapeHtml(lastTrxLbl)}</td>
          <td class="py-2.5 px-2 tabular-nums font-semibold ${r.hasSaleRecord ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'} align-middle text-center">${idleLbl}</td>
          <td class="py-2.5 px-2 tabular-nums font-bold align-middle text-center">${formatRupiah(r.deadValue)}</td>
        </tr>
      `;
    }).join('') : `<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">Tidak ada obat yang memenuhi kriteria Death Stock.</td></tr>`;
  }
}
