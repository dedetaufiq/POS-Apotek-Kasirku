// =========================================================================
// settings_logo.js — Modul Upload Logo Apotek (v47)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function handleLogoUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    let dataUrl = String(e.target?.result || '');
    try {
      if (dataUrl.startsWith('data:image/') && dataUrl.length > 180000) {
        const img = new Image();
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
          img.src = dataUrl;
        });
        if (img.width && img.height) {
          const maxDim = 256;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            dataUrl = canvas.toDataURL('image/png');
          }
        }
      }
    } catch (_) {}
    state.settings.customLogo = dataUrl;
    try { await saveState(); } catch (_) {}
    if (window.ApotekSQLite && typeof window.ApotekSQLite.syncNow === 'function') {
      try { await window.ApotekSQLite.syncNow(); } catch (_) {}
    }
    try {
      await fetch('/api/delta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upserts: {}, deletes: {}, meta: { settings: state.settings, theme: state.theme || 'light' } })
      });
    } catch (_) {}
    renderBranding();
    if (typeof renderSettingsReceiptPreview === 'function') renderSettingsReceiptPreview();
    showToast('Logo diperbarui & tersimpan permanen.');
  };
  reader.readAsDataURL(file);
}

