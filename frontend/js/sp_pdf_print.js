// =========================================================================
// sp_pdf_print.js — Modul Terbilang, Format & Cetak PDF Surat Pesanan (v75)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function terbilangIndonesia(num) {
  const n = Math.floor(Number(num) || 0);
  if (n === 0) return 'Nol';
  const satuan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
  const spell = (x) => {
    x = Math.floor(x);
    if (x < 12) return satuan[x];
    if (x < 20) return spell(x - 10) + ' Belas';
    if (x < 100) return spell(x / 10) + ' Puluh' + (x % 10 ? ' ' + spell(x % 10) : '');
    if (x < 200) return 'Seratus' + (x - 100 ? ' ' + spell(x - 100) : '');
    if (x < 1000) return spell(x / 100) + ' Ratus' + (x % 100 ? ' ' + spell(x % 10) : '');
    if (x < 2000) return 'Seribu' + (x - 1000 ? ' ' + spell(x - 1000) : '');
    if (x < 1000000) return spell(x / 1000) + ' Ribu' + (x % 1000 ? ' ' + spell(x % 1000) : '');
    if (x < 1000000000) return spell(x / 1000000) + ' Juta' + (x % 1000000 ? ' ' + spell(x % 1000000) : '');
    return String(x);
  };
  return spell(n).replace(/\s+/g, ' ').trim();
}

function findMedicineMetaForSpItem(item) {
  const meds = Array.isArray(state?.medicines) ? state.medicines : [];
  const skuNorm = String(item?.sku || '').trim().toLowerCase();
  const nameNorm = String(item?.name || '').trim().toLowerCase();
  return (
    meds.find(m => item?.medicineId && String(m.id) === String(item.medicineId)) ||
    meds.find(m => skuNorm && String(m.sku || '').trim().toLowerCase() === skuNorm) ||
    meds.find(m => nameNorm && String(m.name || '').trim().toLowerCase() === nameNorm) ||
    null
  );
}

function getSpFormatSpec(spType) {
  const t = String(spType || 'SP Reguler').trim();
  const lower = t.toLowerCase();
  if (lower.includes('narkotika')) {
    return {
      code: 'NARKOTIKA',
      docTitle: 'SURAT PESANAN NARKOTIKA',
      subtitle: 'Pesanan Khusus Bahan Baku / Obat Mengandung Narkotika',
      legalNote: 'Ketentuan SP Narkotika: Digunakan khusus untuk pemesanan Narkotika kepada Pedagang Besar Farmasi (PBF) yang memiliki izin penyalur narkotika sesuai ketentuan peraturan perundang-undangan kefarmasian.',
      singleItemWarning: true,
      columns: [
        { label: 'No.', align: 'center', width: '5%' },
        { label: 'Nama Obat Narkotika', align: 'left', width: '28%' },
        { label: 'Zat Aktif & Kekuatan', align: 'center', width: '22%' },
        { label: 'Bentuk Sediaan', align: 'center', width: '15%' },
        { label: 'Satuan', align: 'center', width: '10%' },
        { label: 'Jumlah (Angka & Terbilang)', align: 'center', width: '20%' }
      ],
      signerTitle: 'Apoteker Penanggung Jawab (APA)'
    };
  }
  if (lower.includes('psikotropika')) {
    return {
      code: 'PSIKOTROPIKA',
      docTitle: 'SURAT PESANAN PSIKOTROPIKA',
      subtitle: 'Pesanan Khusus Obat Mengandung Psikotropika',
      legalNote: 'Ketentuan SP Psikotropika: Digunakan khusus untuk pemesanan obat golongan Psikotropika kepada Distributor / PBF resmi sesuai ketentuan yang berlaku.',
      singleItemWarning: false,
      columns: [
        { label: 'No.', align: 'center', width: '5%' },
        { label: 'Nama Obat Psikotropika', align: 'left', width: '27%' },
        { label: 'Zat Aktif & Kekuatan', align: 'center', width: '22%' },
        { label: 'Bentuk Sediaan', align: 'center', width: '15%' },
        { label: 'Satuan', align: 'center', width: '10%' },
        { label: 'Jumlah (Angka & Terbilang)', align: 'center', width: '21%' }
      ],
      signerTitle: 'Apoteker Penanggung Jawab (APA)'
    };
  }
  if (lower.includes('prekursor')) {
    return {
      code: 'PREKURSOR',
      docTitle: 'SURAT PESANAN OBAT MENGANDUNG PREKURSOR FARMASI',
      subtitle: 'Pesanan Obat Mengandung Prekursor Farmasi',
      legalNote: 'Ketentuan SP Prekursor: Digunakan khusus untuk pemesanan obat yang mengandung Prekursor Farmasi dengan pencatatan jumlah angka dan terbilang yang jelas.',
      singleItemWarning: false,
      columns: [
        { label: 'No.', align: 'center', width: '5%' },
        { label: 'Nama Obat Prekursor', align: 'left', width: '25%' },
        { label: 'Zat Aktif Prekursor', align: 'center', width: '20%' },
        { label: 'Bentuk & Kekuatan', align: 'center', width: '16%' },
        { label: 'Satuan', align: 'center', width: '9%' },
        { label: 'Jumlah (Angka & Terbilang)', align: 'center', width: '25%' }
      ],
      signerTitle: 'Apoteker Penanggung Jawab'
    };
  }
  if (lower.includes('oot')) {
    return {
      code: 'OOT',
      docTitle: 'SURAT PESANAN OBAT-OBAT TERTENTU (OOT)',
      subtitle: 'Pesanan Khusus Obat-Obat Tertentu',
      legalNote: 'Ketentuan SP OOT: Digunakan khusus untuk pemesanan golongan Obat-Obat Tertentu (OOT) dengan pengawasan administrasi dan mutasi stok yang tertib.',
      singleItemWarning: false,
      columns: [
        { label: 'No.', align: 'center', width: '5%' },
        { label: 'Nama Obat OOT', align: 'left', width: '25%' },
        { label: 'Zat Aktif & Kekuatan', align: 'center', width: '21%' },
        { label: 'Bentuk Sediaan', align: 'center', width: '15%' },
        { label: 'Satuan', align: 'center', width: '9%' },
        { label: 'Jumlah (Angka & Terbilang)', align: 'center', width: '25%' }
      ],
      signerTitle: 'Apoteker Penanggung Jawab'
    };
  }
  return {
    code: 'REGULER',
    docTitle: 'SURAT PESANAN OBAT REGULER',
    subtitle: 'Pesanan Obat Bebas, Obat Bebas Terbatas, Obat Keras & Alat Kesehatan/BMHP',
    legalNote: 'Mohon diproses sesuai daftar item pesanan tercantum dengan memperhatikan kelengkapan faktur, nomor batch, dan tanggal kedaluwarsa (ED) yang layak.',
    singleItemWarning: false,
    columns: [
      { label: 'No.', align: 'center', width: '5%' },
      { label: 'Kode / SKU', align: 'center', width: '13%' },
      { label: 'Nama Obat / Item Pesanan', align: 'left', width: '37%' },
      { label: 'Satuan', align: 'center', width: '11%' },
      { label: 'Qty Pesan', align: 'center', width: '11%' },
      { label: 'Keterangan', align: 'center', width: '23%' }
    ],
    signerTitle: 'Apoteker Penanggung Jawab'
  };
}

function renderSpPdfHtml(spObj) {
  const storeName = state.settings.storeName || 'POS Apotek Kasirku';
  const storeAddress = state.settings.storeAddress || '-';
  const apotekerName = spObj.apotekerName || state.settings.apotekerName || '-';
  const siaNumber = spObj.siaNumber || state.settings.siaNumber || '-';
  const sipaNumber = spObj.sipaNumber || state.settings.sipaNumber || '-';
  const spType = spObj.spType || 'SP Reguler';
  const spec = getSpFormatSpec(spType);
  const items = Array.isArray(spObj.items) ? spObj.items : [];

  const supplierName = spObj.supplier || 'Umum';
  const supplierObj = (state.suppliers || []).find(
    s => String(s.name || '').trim().toLowerCase() === String(supplierName).trim().toLowerCase()
  ) || {};

  const totalUnits = items.reduce((sum, it) => sum + (Number(it.qtyOrdered) || 0), 0);
  const itemCount = items.length;

  const thHtml = spec.columns.map(c => {
    const isMedName = /nama obat/i.test(c.label);
    const align = isMedName ? 'left' : (c.align || 'center');
    const cls = isMedName ? 'col-med-name' : '';
    return `<th class="${cls}" style="border:1px solid #1e293b;background:#f1f5f9;color:#0f172a;padding:6px 7px;font-size:10.5px;font-weight:700;text-align:${align};width:${c.width};">${escapeHtml(c.label)}</th>`;
  }).join('');

  const rowsHtml = items.map((it, idx) => {
    const qty = Number(it.qtyOrdered) || 0;
    const unit = it.unit || 'Strip';
    const med = findMedicineMetaForSpItem(it);
    const activeIngredient = String(it.activeIngredient || '').trim() || '-';
    const dosageForm = String(it.dosageForm || '').trim() || '-';
    const qtyTerbilang = `${qty} ${unit} (${terbilangIndonesia(qty)} ${unit})`;
    const noteText = '';

    if (spec.code === 'NARKOTIKA' || spec.code === 'PSIKOTROPIKA') {
      return `
        <tr>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${idx + 1}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;font-weight:700;text-align:left;vertical-align:middle;">${escapeHtml(it.name)}<div style="font-size:9px;font-weight:400;color:#475569;font-family:monospace;">SKU: ${escapeHtml(it.sku || '-')}</div></td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(activeIngredient)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(dosageForm)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(unit)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;"><strong>${escapeHtml(qtyTerbilang)}</strong></td>
        </tr>
      `;
    }
    if (spec.code === 'PREKURSOR' || spec.code === 'OOT') {
      return `
        <tr>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${idx + 1}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;font-weight:700;text-align:left;vertical-align:middle;">${escapeHtml(it.name)}<div style="font-size:9px;font-weight:400;color:#475569;font-family:monospace;">SKU: ${escapeHtml(it.sku || '-')}</div></td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(activeIngredient)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(dosageForm)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(unit)}</td>
          <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;"><strong>${escapeHtml(qtyTerbilang)}</strong></td>
        </tr>
      `;
    }
    return `
      <tr>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${idx + 1}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;font-family:monospace;text-align:center;vertical-align:middle;">${escapeHtml(it.sku || '-')}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;font-weight:700;text-align:left;vertical-align:middle;">${escapeHtml(it.name)}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;vertical-align:middle;">${escapeHtml(unit)}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10.5px;text-align:center;font-weight:700;vertical-align:middle;">${qty}</td>
        <td style="border:1px solid #334155;padding:6px 7px;font-size:10px;color:#334155;text-align:center;vertical-align:middle;">${escapeHtml(noteText)}</td>
      </tr>
    `;
  }).join('');

  const narkotikaNotice = (spec.singleItemWarning && itemCount > 1)
    ? `<div style="margin-bottom:8px;padding:6px 10px;border:1px solid #b45309;background:#fffbeb;color:#92400e;font-size:10px;font-weight:700;">Catatan: SP Narkotika ini memuat ${itemCount} jenis item. Untuk kepatuhan administrasi, pastikan 1 lembar SP Narkotika digunakan sesuai ketentuan 1 jenis obat narkotika.</div>`
    : '';

  return `
    <div class="sp-pdf-page" style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;background:#ffffff;max-width:100%;">
      <!-- KOP APOTEK -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;">
        <div style="max-width:72%;display:flex;align-items:center;gap:10px;">
          ${typeof getApotekPdfLogoHtml === 'function'
            ? getApotekPdfLogoHtml(44)
            : ((state?.settings?.customLogo && String(state.settings.customLogo).startsWith('data:image/'))
              ? `<img src="${escapeHtml(state.settings.customLogo)}" alt="Logo" style="width:44px;height:44px;object-fit:contain;border-radius:6px;border:1px solid #cbd5e1;background:#fff;padding:2px;flex-shrink:0;" />`
              : '')}
          <div>
            <div style="font-size:15px;font-weight:800;letter-spacing:0.3px;text-transform:uppercase;">${escapeHtml(storeName)}</div>
          <div style="font-size:10.5px;color:#334155;margin-top:2px;">${escapeHtml(storeAddress)}</div>
          <div style="font-size:10px;color:#1e293b;margin-top:3px;">
            <strong>No. SIA:</strong> ${escapeHtml(siaNumber)} &nbsp;|&nbsp;
            <strong>Apoteker:</strong> ${escapeHtml(apotekerName)} &nbsp;|&nbsp;
            <strong>No. SIPA:</strong> ${escapeHtml(sipaNumber)}
          </div>
          </div>
        </div>
        <div style="text-align:right;font-size:10px;color:#334155;">
          <div style="display:inline-block;padding:3px 8px;border:1px solid #0f172a;font-weight:700;font-size:9.5px;text-transform:uppercase;">${escapeHtml(spType)}</div>
          <div style="margin-top:4px;font-family:monospace;"><strong>No. SP:</strong> ${escapeHtml(spObj.id || '-')}</div>
          <div><strong>Tanggal:</strong> ${escapeHtml(formatDateDDMMYYYY(spObj.date || getTodayISO()))}</div>
        </div>
      </div>

      <!-- JUDUL SURAT PESANAN -->
      <div style="text-align:center;margin:8px 0 12px;">
        <div style="font-size:13.5px;font-weight:800;text-decoration:underline;letter-spacing:0.4px;">${escapeHtml(spec.docTitle)}</div>
        <div style="font-size:10px;color:#475569;margin-top:2px;">${escapeHtml(spec.subtitle)}</div>
      </div>

      ${narkotikaNotice}

      <!-- BLOK PEMESAN & TUJUAN PBF -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:10.5px;">
        <tr>
          <td style="width:50%;border:1px solid #cbd5e1;padding:7px 9px;vertical-align:top;">
            <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:3px;">Pihak Pemesan (Apotek)</div>
            <div><strong>Apoteker:</strong> ${escapeHtml(apotekerName)}</div>
            <div><strong>Jabatan:</strong> ${escapeHtml(spec.signerTitle)}</div>
            <div><strong>No. SIPA:</strong> ${escapeHtml(sipaNumber)} &nbsp;|&nbsp; <strong>No. SIA:</strong> ${escapeHtml(siaNumber)}</div>
            <div><strong>Alamat:</strong> ${escapeHtml(storeAddress)}</div>
          </td>
          <td style="width:50%;border:1px solid #cbd5e1;padding:7px 9px;vertical-align:top;">
            <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:3px;">Kepada Yth. Distributor / PBF</div>
            <div><strong>Nama PBF:</strong> ${escapeHtml(supplierName)}</div>
            <div><strong>No. Izin PBF:</strong> ${escapeHtml(supplierObj.licenseNo || '-')}</div>
            <div><strong>Kontak / Telp:</strong> ${escapeHtml(supplierObj.phone || supplierObj.contactPerson || '-')}</div>
            <div><strong>Alamat PBF:</strong> ${escapeHtml(supplierObj.address || '-')}</div>
          </td>
        </tr>
      </table>

      <!-- TABEL RINCIAN PESANAN OBAT -->
      <table class="sp-pdf-table" style="width:100%;border-collapse:collapse;margin-bottom:8px;">
        <thead>
          <tr>${thHtml}</tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <!-- CATATAN & KLAUSUL -->
      <div style="font-size:10px;color:#334155;line-height:1.45;margin-bottom:14px;">
        <div><strong>Ketentuan:</strong> ${escapeHtml(spec.legalNote)}</div>
        ${spObj.notes ? `<div style="margin-top:3px;"><strong>Catatan Pesanan:</strong> ${escapeHtml(spObj.notes)}</div>` : ''}
      </div>

      <!-- BLOK TANDA TANGAN APOTEKER -->
      <div style="display:flex;justify-content:flex-end;margin-top:8px;">
        <div style="width:260px;text-align:center;font-size:10.5px;">
          <div>${escapeHtml(formatTitimangsa(spObj.date || getTodayISO()))}</div>
          <div style="font-weight:700;margin-top:2px;">${escapeHtml(spec.signerTitle)}</div>
          <div style="height:56px;border-bottom:1px dashed #94a3b8;margin:6px 14px 4px;display:flex;align-items:center;justify-content:center;font-size:9px;color:#64748b;">(TTD &amp; Stempel Apotek)</div>
          <div style="font-weight:700;text-decoration:underline;">${escapeHtml(apotekerName)}</div>
          <div style="font-size:9.5px;color:#334155;">No. SIPA: ${escapeHtml(sipaNumber)}</div>
        </div>
      </div>
    </div>
  `;
}

function executePrintSpPdf(spObj) {
  if (!spObj || !Array.isArray(spObj.items) || !spObj.items.length) {
    showToast('Daftar item SP kosong.', 'error');
    return;
  }
  const spCode = String(spObj.id || 'SP').replace(/[^a-zA-Z0-9_-]/g, '_');
  openStyledPrintSheet(renderSpPdfHtml(spObj), `Surat_Pesanan_${spCode}`, 'portrait');
}

function printDraftSpPdf() {
  const checked = typeof _validateSpDraftBeforeAction === 'function' ? _validateSpDraftBeforeAction(false) : null;
  if (!checked) return;
  const { spType, supplier, date, notes } = checked;
  const spNumber = getNextSpNumber(spType);

  executePrintSpPdf({
    id: spNumber,
    spType,
    date,
    supplier,
    apotekerName: state.settings.apotekerName || '-',
    siaNumber: state.settings.siaNumber || '-',
    sipaNumber: state.settings.sipaNumber || '-',
    notes,
    items: spDraftItems
  });
}

function printSavedSpPdf(spId) {
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === String(spId));
  if (!sp) {
    showToast('Data Surat Pesanan tidak ditemukan.', 'error');
    return;
  }
  executePrintSpPdf(sp);
}
