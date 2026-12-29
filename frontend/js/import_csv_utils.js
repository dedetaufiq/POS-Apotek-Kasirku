// =========================================================================
// import_csv_utils.js — Modul Utilitas Template & Parser CSV/XLSX Impor Obat (v215)
// =========================================================================

function _isValidCalendarYmd(y, m, d) {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === m && dt.getUTCDate() === d;
}

function normalizeImportExpiryISO(rawVal) {
  const s = String(rawVal ?? '').trim();
  if (!s || s === '-' || s.toLowerCase() === 'null' || s.toLowerCase() === 'none') return '';

  // Serial angka tanggal Excel (mis. 46752 -> 2027-12-31)
  if (/^\d{5}(?:\.\d+)?$/.test(s)) {
    const serial = Number(s);
    if (serial >= 20000 && serial <= 90000) {
      const epochMs = Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000;
      const dt = new Date(epochMs);
      const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
      if (_isValidCalendarYmd(y, m, d)) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
    return '';
  }

  // YYYY-MM-DD atau YYYY/MM/DD
  const ymd = s.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})(?:[T\s].*)?$/);
  if (ymd) {
    const y = parseInt(ymd[1], 10), m = parseInt(ymd[2], 10), d = parseInt(ymd[3], 10);
    if (_isValidCalendarYmd(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return '';
  }

  // DD/MM/YYYY atau DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:[T\s].*)?$/);
  if (dmy) {
    const d = parseInt(dmy[1], 10), m = parseInt(dmy[2], 10), y = parseInt(dmy[3], 10);
    if (_isValidCalendarYmd(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return '';
  }

  // Format kemasan obat: MM/YYYY atau MM-YYYY -> hari terakhir bulan tsb
  const my = s.match(/^(\d{1,2})[\/-](\d{4})$/);
  if (my) {
    const m = parseInt(my[1], 10), y = parseInt(my[2], 10);
    if (y >= 1990 && y <= 2100 && m >= 1 && m <= 12) {
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    }
    return '';
  }

  // Format kemasan obat: YYYY-MM atau YYYY/MM -> hari terakhir bulan tsb
  const ym = s.match(/^(\d{4})[\/-](\d{1,2})$/);
  if (ym) {
    const y = parseInt(ym[1], 10), m = parseInt(ym[2], 10);
    if (y >= 1990 && y <= 2100 && m >= 1 && m <= 12) {
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    }
    return '';
  }

  return '';
}

function parseImportMoneyNumber(rawVal) {
  let s = String(rawVal ?? '').trim();
  if (!s) return 0;
  s = s.replace(/rp\.?/gi, '').replace(/\s+/g, '').replace(/[^0-9.,-]/g, '');
  if (!s || s === '-') return 0;
  const hasDot = s.includes('.');
  const hasComma = s.includes(',');
  if (hasDot && hasComma) {
    // Separator terakhir adalah desimal, sisanya pemisah ribuan
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasDot) {
    const dotCount = (s.match(/\./g) || []).length;
    if (dotCount > 1 || /^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
  } else if (hasComma) {
    const commaCount = (s.match(/,/g) || []).length;
    if (commaCount > 1 || /^-?\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, '');
    } else {
      s = s.replace(',', '.');
    }
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function parseImportStockNumber(rawVal) {
  let s = String(rawVal ?? '').trim();
  if (!s) return 0;
  s = s.replace(/\s+/g, '').replace(/[^0-9.,-]/g, '');
  if (!s || s === '-') return 0;
  const hasDot = s.includes('.');
  const hasComma = s.includes(',');
  if (hasDot && hasComma) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasDot) {
    const dotCount = (s.match(/\./g) || []).length;
    if (dotCount > 1 || /^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
  } else if (hasComma) {
    const commaCount = (s.match(/,/g) || []).length;
    if (commaCount > 1 || /^-?\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, '');
    } else {
      s = s.replace(',', '.');
    }
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : 0;
}
window.parseImportMoneyNumber = parseImportMoneyNumber;
window.parseImportStockNumber = parseImportStockNumber;

function normalizeImportBatchValue(rawVal) {
  const s = String(rawVal ?? '').trim();
  if (!s || s === '-' || s.toLowerCase() === 'null' || s.toLowerCase() === 'none') return '';
  return s;
}

function resolveMatchedCategoryName(rawCat) {
  const cleaned = String(rawCat || '').trim();
  const cats = Array.isArray(state?.categories) ? state.categories : [];
  if (cleaned) {
    const matched = cats.find(c => String(c?.name || '').trim().toLowerCase() === cleaned.toLowerCase());
    if (matched) return String(matched.name).trim();
    return cleaned;
  }
  return String(cats[0]?.name || 'Obat Bebas').trim();
}

function getAppCategoryNamesOnly() {
  const names = [];
  const seen = new Set();
  (Array.isArray(state?.categories) ? state.categories : []).forEach(c => {
    const n = String(c?.name || '').trim();
    if (n && !seen.has(n.toLowerCase())) {
      seen.add(n.toLowerCase());
      names.push(n);
    }
  });
  return names;
}

function getCategoryOptionChoices() {
  const names = getAppCategoryNamesOnly();
  if (names.length > 0) return names;
  return ['Obat Bebas', 'Obat Bebas Terbatas', 'Obat Keras', 'Antibiotik', 'Alkes'];
}

async function downloadImportTemplateXlsx() {
  const appCategories = getAppCategoryNamesOnly();
  try {
    if (typeof startBusy === 'function') startBusy('Menyiapkan Template Excel (.xlsx)...');
    const resp = await fetch('/api/import-template-xlsx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categories: appCategories })
    });
    const data = await resp.json().catch(function () { return null; });
    if (!resp.ok || !data || !data.ok) {
      throw new Error((data && data.error) || ('HTTP ' + resp.status));
    }
    if (typeof showToast === 'function') {
      if (data.cancelled) {
        showToast('Penyimpanan Template Excel dibatalkan.');
      } else if (data.savedPath) {
        showToast('Template Excel (.xlsx) tersimpan di: ' + data.savedPath);
      } else {
        showToast('Template Excel (template_import_obat.xlsx) berhasil disimpan.');
      }
    }
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast('Gagal menyimpan Template Excel: ' + (err && err.message ? err.message : err), 'error');
    }
  } finally {
    if (typeof stopBusy === 'function') stopBusy();
  }
}

function getNextAutoSkuNumber(includeStaged = false) {
  let maxNum = 0;
  (Array.isArray(state?.medicines) ? state.medicines : []).forEach(m => {
    const match = String(m?.sku || '').match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  });
  if (includeStaged) {
    (Array.isArray(stagedImportRows) ? stagedImportRows : []).forEach(r => {
      const match = String(r?.sku || '').match(/(\d+)$/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
      }
    });
  }
  return maxNum + 1;
}

function parseImportCsvLine(line, delimiter = ',') {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function computeAutoSellPrice(buyPrice, categoryName) {
  const buy = Math.max(0, Number(buyPrice) || 0);
  if (buy <= 0) return 0;
  if (typeof computeStandardSellPrice === 'function') {
    return Math.max(0, Number(computeStandardSellPrice(buy, categoryName)) || 0);
  }
  const catObj = (Array.isArray(state?.categories) ? state.categories : []).find(
    c => String(c?.name || '').trim().toLowerCase() === String(categoryName || '').trim().toLowerCase()
  );
  const markupPct = Number(catObj?.markupPct ?? catObj?.markup ?? 25) || 25;
  const ppnPct = typeof getActivePpnPct === 'function' ? (Number(getActivePpnPct()) || 0) : 0;
  const rawPrice = buy * (1 + ppnPct / 100) * (1 + markupPct / 100);
  return typeof applyPriceRounding === 'function' ? applyPriceRounding(rawPrice) : Math.round(rawPrice);
}

function fillSampleImportText() {
  const defaultCat = resolveMatchedCategoryName('');
  importedRawSpreadsheetText = [
    'nama_obat,golongan,satuan_jual_eceran,satuan_beli_besar,isi_per_satuan_beli,stok_awal,ed,batch,harga_beli_eceran,harga_jual_eceran,catatan',
    `Paracetamol 500mg Tablet,${defaultCat},Strip,Box,10,100,2027-12-31,PCM-001,4500,,Rak A1`,
    `Amoxicillin 500mg Kaplet,${defaultCat},Strip,Box,10,50,2027-10-15,AMX-002,9000,11700,Resep dokter`
  ].join('\n');
  previewImportRows();
}

function formatCsvCellForTextarea(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' ').trim();
  if (s.includes(',') || s.includes('"')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, sub);
  }
  return btoa(binary);
}
