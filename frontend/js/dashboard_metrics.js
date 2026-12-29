// =========================================================================
// dashboard_metrics.js — Modul Utilitas Nominal & Tanggal Dashboard (v77)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function normalizeIsoDateForDash(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return s.slice(0, 10);
}

function parseCurrencyNum(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const s = String(val ?? '').trim();
  if (!s) return 0;
  const cleaned = s.replace(/[^0-9.-]+/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function resolveTxTotalAmount(t) {
  if (!t || typeof t !== 'object') return 0;
  const numDirect = Number(t.total ?? t.grandTotal ?? t.amount);
  if (Number.isFinite(numDirect) && numDirect > 0) return numDirect;
  const parsedDirect = parseCurrencyNum(t.total ?? t.grandTotal ?? t.amount ?? 0);
  if (parsedDirect > 0) return parsedDirect;
  if (Array.isArray(t.items) && t.items.length) {
    const itemsSum = t.items.reduce((acc, it) => {
      const numSub = Number(it?.subtotal);
      if (Number.isFinite(numSub) && numSub > 0) return acc + numSub;
      const lineSub = parseCurrencyNum(it?.subtotal);
      if (lineSub > 0) return acc + lineSub;
      const q = Number(it?.qty) || 0;
      const p = Number(it?.sellPrice ?? it?.price) || parseCurrencyNum(it?.sellPrice ?? it?.price ?? 0);
      return acc + (q * p);
    }, 0);
    const rxFee = Number(t.rxFee) || parseCurrencyNum(t.rxFee || 0);
    const disc = Number(t.discount) || parseCurrencyNum(t.discount || 0);
    return Math.max(0, itemsSum + rxFee - disc);
  }
  return 0;
}

function resolveTxHppAmount(t) {
  if (!t || typeof t !== 'object') return 0;
  const numDirect = Number(t.hppTotal ?? t.hpp);
  if (Number.isFinite(numDirect) && numDirect > 0) return numDirect;
  const parsedDirect = parseCurrencyNum(t.hppTotal ?? t.hpp ?? 0);
  if (parsedDirect > 0) return parsedDirect;
  if (Array.isArray(t.items) && t.items.length) {
    const meds = (typeof state === 'object' && state && Array.isArray(state.medicines)) ? state.medicines : [];
    return t.items.reduce((acc, it) => {
      if (it?.isServiceFee) return acc;
      const q = Number(it?.qty) || 0;
      if (q <= 0) return acc;
      const bp = Number(it?.buyPrice) || parseCurrencyNum(it?.buyPrice ?? 0);
      // it.buyPrice sudah mengikuti satuan transaksi (per Box saat unitMode='purchase'); konversi hanya untuk fallback med.buyPrice
      if (bp > 0) return acc + (q * bp);
      const mid = String(it?.id ?? it?.medicineId ?? '').trim();
      const m = mid ? meds.find(x => String(x?.id || '') === mid) : null;
      const medBp = m ? (Number(m.buyPrice) || parseCurrencyNum(m.buyPrice ?? 0)) : 0;
      if (medBp <= 0) return acc;
      let factor = 1;
      if (String(it?.unitMode || '').trim().toLowerCase() === 'purchase') {
        const directConv = Number(it?.unitConversion);
        if (Number.isFinite(directConv) && directConv > 1) {
          factor = directConv;
        } else if (m && typeof getMedUnitFactor === 'function') {
          factor = Math.max(1, Number(getMedUnitFactor(m)) || 1);
        } else if (m && Number(m.unitConversion) > 1) {
          factor = Number(m.unitConversion);
        }
      }
      return acc + (q * factor * medBp);
    }, 0);
  }
  return 0;
}
