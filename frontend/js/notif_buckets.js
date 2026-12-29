// =========================================================================
// notif_buckets.js — Modul Pengumpul Bucket Notifikasi (v68)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function collectAppNotificationBuckets() {
  const st = (typeof state === 'object' && state) ? state : {};
  const dismissed = _getDismissedNotifKeys();
  const stock = [];
  const ed = [];
  const due = [];
  const ar = [];
  const price = [];
  const nearDays = Math.max(7, Number(st.settings?.edWarningDays) || 90);
  const fmtMoney = (v) => (typeof fmtRp === 'function') ? fmtRp(v) : ('Rp ' + Math.round(Number(v || 0)).toLocaleString('id-ID'));
  const fmtQty1 = (v) => (Math.round(Math.max(0, Number(v) || 0) * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 });
  const fmtDmy = (iso) => (typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(iso) : String(iso || '-'));

  // 1. Stok Mau Habis & Obat Mau ED
  const meds = Array.isArray(st.medicines) ? st.medicines : [];
  for (let i = 0; i < meds.length; i++) {
    const m = meds[i];
    if (!m) continue;
    const mid = String(m.id || m.sku || m.name || i);
    const rawQty = (typeof getEffectiveMedicineStock === 'function') ? getEffectiveMedicineStock(m) : (Number(m.stock) || 0);
    const qty = Math.round(Math.max(0, Number(rawQty) || 0) * 10) / 10;
    const minStock = Math.round(Math.max(0, Number(m.minStock) || 0) * 10) / 10;
    const unit = m.unit || 'Unit';
    const name = m.name || m.sku || 'Obat';

    if (qty <= 0) {
      const key = `stock:${mid}:0`;
      if (!dismissed.has(key)) {
        stock.push({
          key, severity: 1, title: name,
          desc: `Batas minimum: ${fmtQty1(minStock)} ${unit}`,
          badge: 'HABIS',
          target: 'inventory',
          cardCls: 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30',
          badgeCls: 'bg-rose-600 text-white'
        });
      }
    } else if (minStock > 0 && qty <= minStock) {
      const key = `stock:${mid}:${qty}`;
      if (!dismissed.has(key)) {
        stock.push({
          key, severity: 2, title: name,
          desc: `Sisa stok: ${fmtQty1(qty)} ${unit} • Batas minimum: ${fmtQty1(minStock)} ${unit}`,
          badge: 'MENIPIS',
          target: 'inventory',
          cardCls: 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30',
          badgeCls: 'bg-amber-600 text-white'
        });
      }
    }

    if (qty > 0) {
      let earliestEd = '';
      if (Array.isArray(m.batches) && m.batches.length) {
        const bDates = m.batches
          .filter(b => (Number(b?.qty) || 0) > 0 && b?.expiryDate)
          .map(b => String(b.expiryDate).trim().slice(0, 10))
          .filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s))
          .sort();
        if (bDates.length) earliestEd = bDates[0];
      }
      if (!earliestEd) {
        const fbEd = String(m.expiryDate || '').trim().slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(fbEd)) earliestEd = fbEd;
      }
      const dEd = earliestEd ? _notifDaysUntil(earliestEd) : null;
      if (dEd !== null) {
        const edKey = `ed:${mid}:${earliestEd}`;
        const edDisp = fmtDmy(earliestEd);
        if (dEd < 0 && !dismissed.has(edKey)) {
          ed.push({
            key: edKey, severity: 1, title: name,
            desc: `ED: ${edDisp} • Sudah lewat ${Math.abs(dEd)} hari`,
            badge: 'SUDAH ED',
            target: 'fefo',
            cardCls: 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30',
            badgeCls: 'bg-rose-600 text-white'
          });
        } else if (dEd <= nearDays && !dismissed.has(edKey)) {
          ed.push({
            key: edKey, severity: dEd <= 30 ? 2 : 3, title: name,
            desc: `ED: ${edDisp} • ${dEd === 0 ? 'Hari ini' : dEd + ' hari lagi'}`,
            badge: dEd <= 30 ? '≤ 30 HARI' : 'MAU ED',
            target: 'fefo',
            cardCls: dEd <= 30 ? 'border-orange-200 bg-orange-50/70 dark:border-orange-900/60 dark:bg-orange-950/30' : 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30',
            badgeCls: dEd <= 30 ? 'bg-orange-600 text-white' : 'bg-amber-600 text-white'
          });
        }
      }
    }
  }

  // 2. Jatuh Tempo Bayar (Khusus Hutang PBF, muncul mulai H-30 s/d lewat jatuh tempo)
  const rcvs = Array.isArray(st.receivings) ? st.receivings : [];
  for (let i = 0; i < rcvs.length; i++) {
    const r = rcvs[i];
    if (!r) continue;
    const pStat = String(r.paymentStatus || '').toLowerCase();
    if (pStat === 'lunas' || pStat === 'tunai') continue;
    const tot = Number(r.totalPurchaseValue) || 0;
    const paid = Number(r.paidAmount) || 0;
    const rem = Math.max(0, tot - paid);
    if (tot > 0 && rem <= 0) continue;
    const dDue = _notifDaysUntil(r.dueDate || '');
    if (dDue !== null && dDue <= 30) {
      const key = `ap:${r.id || r.invoiceNo || i}:${r.dueDate || ''}`;
      if (!dismissed.has(key)) {
        due.push({
          key, severity: dDue < 0 ? 1 : (dDue <= 7 ? 2 : 3),
          title: `Hutang PBF: ${r.supplier || 'Supplier'}`,
          desc: `${r.invoiceNo || r.id} • ${fmtMoney(rem || tot)} • ${dDue < 0 ? 'Lewat ' + Math.abs(dDue) + ' hari' : (dDue === 0 ? 'Hari ini' : dDue + ' hari lagi')}`,
          badge: dDue < 0 ? 'JATUH TEMPO' : (dDue === 0 ? 'HARI INI' : 'SEGERA JT'),
          target: 'receiving',
          cardCls: dDue < 0 ? 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30' : (dDue <= 7 ? 'border-orange-200 bg-orange-50/70 dark:border-orange-900/60 dark:bg-orange-950/30' : 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30'),
          badgeCls: dDue < 0 ? 'bg-rose-600 text-white' : (dDue <= 7 ? 'bg-orange-600 text-white' : 'bg-amber-600 text-white')
        });
      }
    }
  }

  // 2b. Piutang Pelanggan (dipisah ke tab tersendiri) 

  const txs = Array.isArray(st.transactions) ? st.transactions : [];
  for (let i = 0; i < txs.length; i++) {
    const t = txs[i];
    if (!t) continue;
    const status = String(t.status || '').toLowerCase();
    const method = String(t.paymentMethod || '').toLowerCase();
    const isCredit = status.includes('belum lunas') || status.includes('sebagian') || status.includes('tempo') || method.includes('piutang') || method.includes('tempo') || method.includes('kredit') || method.includes('klaim') || method.includes('bpjs');
    if (!isCredit || status === 'lunas' || status === 'batal' || status === 'void' || status === 'dibatalkan' || status === 'cancelled' || status === 'canceled') continue;
    const tot = Number(t.total) || 0;
    const paid = Number(t.paidAmount) || 0;
    const rem = Math.max(0, tot - paid);
    if (tot > 0 && rem <= 0) continue;
    const dDue = _notifDaysUntil(t.dueDate || '');
    const key = `ar:${t.id || t.invoiceNo || i}:${t.dueDate || ''}`;
    if (!dismissed.has(key)) {
      ar.push({
        key, severity: (dDue !== null && dDue < 0) ? 1 : 2,
        title: `Piutang: ${t.customer || t.customerName || 'Umum'}`,
        desc: `${t.invoiceNo || t.id} • ${fmtMoney(rem || tot)}${dDue !== null ? (dDue < 0 ? ' • Lewat ' + Math.abs(dDue) + ' hari' : (dDue === 0 ? ' • Hari ini' : ' • ' + dDue + ' hari lagi')) : ''}`,
        badge: (dDue !== null && dDue < 0) ? 'LEWAT JT' : 'PIUTANG',
        target: 'ar_report',
        cardCls: (dDue !== null && dDue < 0) ? 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30' : 'border-sky-200 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/30',
        badgeCls: (dDue !== null && dDue < 0) ? 'bg-rose-600 text-white' : 'bg-sky-600 text-white'
      });
    }
  }

  // 3. Perubahan Harga (30 hari terakhir dari state.priceHistory — terbaru di index 0)
  const ph = Array.isArray(st.priceHistory) ? st.priceHistory : [];
  for (let i = 0; i < ph.length && price.length < 100; i++) {
    const p = ph[i];
    if (!p) continue;
    const dAge = _notifDaysUntil(p.date || p.timestamp || '');
    if (dAge !== null && dAge < -30) continue;
    const oldP = Number(p.oldSellPrice ?? p.oldPrice ?? 0);
    const newP = Number(p.newSellPrice ?? p.newPrice ?? 0);
    const pDateIso = String(p.date || p.timestamp || '').trim().slice(0, 10);
    const key = `price:${p.id || p.medicineId || p.medicineName || i}:${pDateIso}:${newP}`;
    if (dismissed.has(key)) continue;
    const isUp = newP >= oldP;
    price.push({
      key, severity: 2,
      title: p.medicineName || p.name || 'Obat',
      desc: `${fmtMoney(oldP)} → ${fmtMoney(newP)}${pDateIso ? ' • ' + fmtDmy(pDateIso) : ''}`,
      badge: isUp ? 'NAIK' : 'TURUN',
      target: 'categories',
      cardCls: isUp ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30' : 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30',
      badgeCls: isUp ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
    });
  }

  stock.sort((a, b) => a.severity - b.severity);
  ed.sort((a, b) => a.severity - b.severity);
  due.sort((a, b) => a.severity - b.severity);
  ar.sort((a, b) => a.severity - b.severity);
  return { stock, ed, due, ar, price };
}
