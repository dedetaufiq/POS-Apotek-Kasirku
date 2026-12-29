// =========================================================================
// export_helpers.js — Modul Helper Ekspor Excel & Blob (v72)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function buildExcelBrandHeaderHtml(reportTitle) {
  const sName = escapeHtml(state?.settings?.storeName || 'POS Apotek Kasirku');
  const sAddr = escapeHtml(state?.settings?.storeAddress || '');
  const apoteker = escapeHtml(state?.settings?.apotekerName || '-');
  const sia = escapeHtml(state?.settings?.siaNumber || '-');
  const sipa = escapeHtml(state?.settings?.sipaNumber || '-');
  const logo = String(state?.settings?.customLogo || '').trim();
  const logoCell = logo.startsWith('data:image/')
    ? `<td rowspan="3" style="width:58px;vertical-align:middle;text-align:center;padding:4px;"><img src="${escapeHtml(logo)}" width="48" height="48" style="object-fit:contain;" /></td>`
    : '';
  return `
    <table style="border-collapse:collapse;margin-bottom:10px;font-family:Arial,sans-serif;">
      <tr>${logoCell}<td style="font-size:15px;font-weight:bold;color:#0f766e;">${sName}</td></tr>
      <tr><td style="font-size:11px;color:#475569;">${sAddr}</td></tr>
      <tr><td style="font-size:10px;color:#64748b;">Apoteker: ${apoteker} | SIA: ${sia} | SIPA: ${sipa}</td></tr>
    </table>
    <h3 style="margin:6px 0 8px 0;font-family:Arial,sans-serif;color:#0f172a;">${escapeHtml(reportTitle)}</h3>
  `;
}

function buildExcelSignatureFooterHtml() {
  const apoteker = escapeHtml(state?.settings?.apotekerName || '-');
  const titimangsa = escapeHtml(formatTitimangsa(getTodayISO()));
  return `
    <br/>
    <table style="border-collapse:collapse;margin-top:14px;font-family:Arial,sans-serif;width:100%;">
      <tr>
        <td style="width:65%;"></td>
        <td style="text-align:center;font-size:11px;">${titimangsa}</td>
      </tr>
      <tr>
        <td class="text-center"></td>
        <td style="text-align:center;font-size:11px;">Mengetahui,</td>
      </tr>
      <tr><td class="text-center"></td><td style="height:44px;"></td></tr>
      <tr>
        <td class="text-center"></td>
        <td style="text-align:center;font-size:11px;font-weight:bold;text-decoration:underline;">${apoteker}</td>
      </tr>
      <tr>
        <td class="text-center"></td>
        <td style="text-align:center;font-size:10px;color:#475569;">Apoteker Pengelola Apotek</td>
      </tr>
    </table>
  `;
}

async function saveExportBlob(blob, filename) {
  const safeName = String(filename || `export_apotek_${getTodayISO()}.xls`).trim();
  const triggerBrowserDownload = () => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (typeof showToast === 'function') {
      showToast(`File berhasil diunduh: ${safeName}`, 'success');
    }
  };

  if (typeof showToast === 'function') {
    showToast('Menyiapkan file Excel untuk disimpan...', 'info');
  }

  try {
    const base64Data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const commaIdx = res.indexOf(',');
        resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
      };
      reader.onerror = () => reject(reader.error || new Error('Gagal membaca data file ekspor.'));
      reader.readAsDataURL(blob);
    });

    const resp = await fetch('/api/export-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: safeName,
        contentBase64: base64Data
      })
    });
    const data = await resp.json().catch(() => null);
    if (resp.ok && data && data.ok) {
      if (typeof showToast === 'function') {
        if (data.cancelled) {
          showToast('Penyimpanan file dibatalkan.', 'info');
        } else if (data.savedPath) {
          showToast(`File Excel berhasil disimpan di: ${data.savedPath}`, 'success');
        } else {
          showToast(`File Excel berhasil disimpan: ${data.filename || safeName}`, 'success');
        }
      }
      return data;
    }
    if (data && data.error) {
      if (typeof showToast === 'function') {
        showToast(data.error, 'error');
      }
      return data;
    }
  } catch (_) {
    // Fallback unduhan browser standar jika backend lokal tidak merespons
  }

  try {
    triggerBrowserDownload();
  } catch (err) {
    if (typeof showToast === 'function') {
      showToast('Gagal menyimpan file ekspor: ' + (err?.message || err), 'error');
    }
  }
}
