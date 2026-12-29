// =========================================================================
// date_format_utils.js — Modul Utilitas Format Tanggal & Waktu ID (v78)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function getTodayISO() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function getLocalDateTimeSQL(dt = new Date()) {
  const d = (dt instanceof Date && !Number.isNaN(dt.getTime())) ? dt : new Date(dt);
  if (Number.isNaN(d.getTime())) return getTodayISO();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}:${ss}`;
}

function extractLocalHMS(val) {
  const raw = String(val ?? '').trim();
  if (!raw) return '';
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(raw)) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}:${String(parsed.getSeconds()).padStart(2, '0')}`;
    }
  }
  const mFull = raw.match(/[T\s](\d{2}:\d{2}:\d{2})/);
  if (mFull) return mFull[1];
  const mHm = raw.match(/[T\s](\d{2}:\d{2})(?!:)/);
  if (mHm) return `${mHm[1]}:00`;
  return '';
}

function mergeDateWithTime(newDateIso, existingDate = '', existingTs = '') {
  const dPart = String(newDateIso || existingDate || getTodayISO()).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dPart)) return String(newDateIso || existingDate || '').trim();
  const hms = extractLocalHMS(existingDate) || extractLocalHMS(existingTs);
  return hms ? `${dPart} ${hms}` : dPart;
}

const BULAN_ID_FULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function formatDateDDMMYYYY(val) {
  const raw = String(val ?? '').trim();
  if (!raw || raw === '-') return raw || '-';
  if (/^\d{4}-\d{2}-\d{2}[T\s].*(Z|[+-]\d{2}:?\d{2})$/i.test(raw)) {
    const dtTz = new Date(raw);
    if (!Number.isNaN(dtTz.getTime())) {
      const d = String(dtTz.getDate()).padStart(2, '0');
      const m = String(dtTz.getMonth() + 1).padStart(2, '0');
      const y = dtTz.getFullYear();
      const hh = String(dtTz.getHours()).padStart(2, '0');
      const mm = String(dtTz.getMinutes()).padStart(2, '0');
      const ss = String(dtTz.getSeconds()).padStart(2, '0');
      return `${d}/${m}/${y} ${hh}:${mm}:${ss}`;
    }
  }
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}:\d{2}(?::\d{2})?))?/);
  if (isoMatch) {
    const [, y, m, d, tm] = isoMatch;
    if (!tm) return `${d}/${m}/${y}`;
    const fullTm = tm.length === 5 ? `${tm}:00` : tm;
    return `${d}/${m}/${y} ${fullTm}`;
  }
  const ymMatch = raw.match(/^(\d{4})-(\d{2})$/);
  if (ymMatch) {
    return `${ymMatch[2]}/${ymMatch[1]}`;
  }
  const dt = new Date(raw);
  if (!Number.isNaN(dt.getTime())) {
    const d = String(dt.getDate()).padStart(2, '0');
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const y = dt.getFullYear();
    return `${d}/${m}/${y}`;
  }
  return raw;
}

function formatTxDateTime(trx) {
  const rawDate = String(trx?.date || '').trim();
  const rawTs = String(trx?.timestamp || '').trim();
  if (rawDate) {
    const dOnly = rawDate.slice(0, 10);
    const dFmt = formatDateDDMMYYYY(dOnly);
    const hms = extractLocalHMS(rawDate) || extractLocalHMS(rawTs);
    return hms ? `${dFmt} ${hms}` : dFmt;
  }
  if (rawTs) return formatDateDDMMYYYY(rawTs);
  return '-';
}

function extractCityFromAddress(addr) {
  const raw = String(addr ?? '').trim();
  if (!raw) return '';
  const beforeBullet = raw.split('•')[0].trim();
  const parts = beforeBullet.split(',').map(p => p.trim()).filter(Boolean);
  let city = parts.length > 1 ? parts[parts.length - 1] : beforeBullet;
  city = city.replace(/^(Kabupaten|Kab\.|Kota)\s+/i, '').trim();
  return city;
}

function formatDateLongID(val) {
  const raw = String(val ?? '').trim() || getTodayISO();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const mIdx = parseInt(m, 10) - 1;
    const mName = (mIdx >= 0 && mIdx < 12) ? BULAN_ID_FULL[mIdx] : m;
    return `${d} ${mName} ${y}`;
  }
  const dmyMatch = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const mIdx = parseInt(m, 10) - 1;
    const mName = (mIdx >= 0 && mIdx < 12) ? BULAN_ID_FULL[mIdx] : m;
    return `${d} ${mName} ${y}`;
  }
  const dt = new Date(raw);
  if (!Number.isNaN(dt.getTime())) {
    const d = String(dt.getDate()).padStart(2, '0');
    const mName = BULAN_ID_FULL[dt.getMonth()];
    return `${d} ${mName} ${dt.getFullYear()}`;
  }
  return raw;
}

function formatTitimangsa(dateVal) {
  const explicitCity = String(state?.settings?.storeCity ?? '').trim();
  const place = explicitCity || extractCityFromAddress(state?.settings?.storeAddress || '');
  const dateStr = formatDateLongID(dateVal || getTodayISO());
  return place ? `${place}, ${dateStr}` : dateStr;
}

function formatReceiptDateTime(trx) {
  const fallbackDate = formatDateDDMMYYYY(trx?.date || getTodayISO());
  const ts = trx?.timestamp;
  if (!ts) return fallbackDate;

  const parsed = new Date(ts);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    const hh = String(parsed.getHours()).padStart(2, '0');
    const mm = String(parsed.getMinutes()).padStart(2, '0');
    const ss = String(parsed.getSeconds()).padStart(2, '0');
    return `${d}/${m}/${y} ${hh}:${mm}:${ss}`;
  }

  const timeMatch = String(ts).match(/T(\d{2}:\d{2}(?::\d{2})?)/);
  return timeMatch ? `${fallbackDate} ${timeMatch[1]}` : fallbackDate;
}

function getDaysFromNowISO(days) {
  const d = new Date(Date.now() + (Number(days) || 0) * 86400000);
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 10);
}

function getYearMonthOffset(monthsAgo) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - (Number(monthsAgo) || 0));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getYearOffset(yearsAgo) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - yearsAgo);
  return String(d.getFullYear());
}
