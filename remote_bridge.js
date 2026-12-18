/**
 * remote_bridge.js — Bridge real-time Komputer Kasir <-> Remote HP (v10.230)
 * Komputer tetap menjadi satu-satunya yang menulis ke SQLite & memproses pembayaran.
 * - Menggunakan window.state & window.getEffectiveMedicineStock(m) langsung.
 * - Sinkronisasi penuh keranjang (unitMode, unitLabel, signa), meta Kasir (pelanggan, metode,
 *   petugas, diskon, bayar, resep dokter), katalog obat lengkap, dan riwayat transaksi.
 * - Input SO dari HP disimpan sebagai draft ke state.liveSoSession.items sampai SO Selesai diklik di PC.
 */
(function () {
  let lastCartSig = '';
  let lastMedsSig = '';
  let lastMetaSig = '';
  let lastHistSig = '';
  let lastSoSessionSig = '';
  let soSessionState = { active: false, sessionId: '', startedAt: '', date: '', checkedIds: [] };
  let lastStateRef = null;
  let lastMovSig = '';
  let es = null;

  function getLiveState() {
    if (typeof window !== 'undefined' && window.state && typeof window.state === 'object') {
      return window.state;
    }
    if (typeof state !== 'undefined' && state && typeof state === 'object') {
      return state;
    }
    return null;
  }

  function getMovementsSig(st) {
    const movs = Array.isArray(st?.stockMovements) ? st.stockMovements : [];
    const len = movs.length;
    if (!len) return '0';
    const first = movs[0];
    const last = movs[len - 1];
    return `${len}|${first?.id || ''}|${last?.id || ''}|${last?.balanceAfter ?? ''}|${last?.timestamp || last?.date || ''}`;
  }

  function callInvalidatePerfCaches() {
    try {
      if (typeof window !== 'undefined' && typeof window.invalidatePerfCaches === 'function') {
        window.invalidatePerfCaches();
      } else if (typeof invalidatePerfCaches === 'function') {
        invalidatePerfCaches();
      }
    } catch (e) {}
  }

  function maybeResetPerfCaches(st, force = false) {
    if (!st) return;
    const movSig = getMovementsSig(st);
    if (force || st !== lastStateRef || movSig !== lastMovSig) {
      callInvalidatePerfCaches();
      lastStateRef = st;
      lastMovSig = movSig;
    }
  }

  function getEffectiveStockSafe(med) {
    if (!med) return 0;
    try {
      if (typeof window !== 'undefined' && typeof window.getEffectiveMedicineStock === 'function') {
        const val = Number(window.getEffectiveMedicineStock(med));
        if (Number.isFinite(val)) return Math.max(0, val);
      } else if (typeof getEffectiveMedicineStock === 'function') {
        const val = Number(getEffectiveMedicineStock(med));
        if (Number.isFinite(val)) return Math.max(0, val);
      }
    } catch (e) {}
    return Math.max(0, Number(med.stock) || 0);
  }

  function todayISO() {
    if (typeof getTodayISO === 'function') return getTodayISO();
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function safeCartSnapshot() {
    const cList = (typeof cart !== 'undefined' && Array.isArray(cart))
      ? cart
      : (typeof window !== 'undefined' && Array.isArray(window.cart) ? window.cart : []);
    return cList.map(c => ({
      id: String(c.id || ''),
      sku: String(c.sku || ''),
      name: String(c.name || ''),
      unitMode: c.unitMode === 'purchase' ? 'purchase' : 'sell',
      unitLabel: String(c.unitLabel || ''),
      sellPrice: Number(c.sellPrice) || 0,
      qty: Number(c.qty) || 0,
      signa: String(c.signa || ''),
      isServiceFee: Boolean(c.isServiceFee)
    }));
  }

  function safeMedicinesSnapshot(force = false) {
    const st = getLiveState();
    if (!st || !Array.isArray(st.medicines)) return [];
    maybeResetPerfCaches(st, force);
    const rows = st.medicines.map(m => {
      const effStock = getEffectiveStockSafe(m);
      return {
        id: String(m.id || ''),
        sku: String(m.sku || ''),
        barcode: String(m.sku || ''),
        name: String(m.name || ''),
        category: String(m.category || ''),
        unit: String(m.unit || ''),
        purchaseUnit: String(m.purchaseUnit || 'Box'),
        unitConversion: Math.max(1, parseInt(m.unitConversion, 10) || 1),
        batch: String(m.batch || ''),
        expiryDate: String(m.expiryDate || ''),
        notes: String(m.notes || ''),
        stock: effStock,
        sellPrice: Number(m.sellPrice) || 0,
        _expiryDate: String(m.expiryDate || '9999-12-31')
      };
    });
    rows.sort((a, b) => {
      const stA = a.stock > 0 ? 0 : 1;
      const stB = b.stock > 0 ? 0 : 1;
      if (stA !== stB) return stA - stB;
      if (a._expiryDate !== b._expiryDate) return a._expiryDate.localeCompare(b._expiryDate);
      return a.name.localeCompare(b.name);
    });
    return rows.map(({ _expiryDate, ...item }) => item);
  }

  function safeMetaSnapshot() {
    const st = getLiveState();
    const td = todayISO();
    const txs = Array.isArray(st?.transactions) ? st.transactions : [];
    const todayTxCount = txs.filter(t => String(t?.date || '') === td).length;
    const cats = Array.isArray(st?.categories)
      ? st.categories.map(c => (typeof c === 'string' ? c : String(c?.name || ''))).filter(Boolean)
      : [];
    let staffOpts = [];
    try {
      if (typeof getStaffOptionsList === 'function') staffOpts = getStaffOptionsList();
    } catch (e) {}
    if (!staffOpts.length) {
      if (st?.settings?.apotekerName) staffOpts.push(String(st.settings.apotekerName));
      if (Array.isArray(st?.settings?.ttkStaff)) st.settings.ttkStaff.forEach(n => { if (n) staffOpts.push(String(n)); });
      if (!staffOpts.length) staffOpts = ['Petugas Apotek'];
    }
    const pmEl = document.getElementById('pos-payment-method');
    const stfEl = document.getElementById('pos-service-staff');
    const rxOn = Boolean(document.getElementById('pos-rx-toggle')?.checked);
    return {
      storeName: String(st?.settings?.storeName || 'POS Apotek Kasirku'),
      todayTxCount,
      categories: Array.from(new Set(cats)),
      staffOptions: staffOpts,
      customerName: String(document.getElementById('pos-customer-name')?.value || ''),
      paymentMethod: String(pmEl?.value || 'Tunai'),
      serviceStaff: String(stfEl?.value || staffOpts[0] || ''),
      discount: Math.max(0, Number(document.getElementById('pos-discount-input')?.value) || 0),
      cashReceived: Math.max(0, Number(document.getElementById('pos-cash-input')?.value) || 0),
      rxEnabled: rxOn,
      rxDoctor: String(document.getElementById('pos-rx-doctor')?.value || ''),
      rxPatient: String(document.getElementById('pos-rx-patient')?.value || ''),
      rxAddress: String(document.getElementById('pos-rx-address')?.value || ''),
      rxFee: rxOn ? Math.max(0, Number(document.getElementById('pos-rx-fee')?.value) || 0) : 0
    };
  }

  function safeHistorySnapshot() {
    const st = getLiveState();
    const txs = Array.isArray(st?.transactions) ? st.transactions : [];
    return txs.slice(0, 100).map(t => ({
      id: String(t.id || ''),
      date: String(t.date || ''),
      customer: String(t.customer || 'Umum'),
      paymentMethod: String(t.paymentMethod || 'Tunai'),
      total: Number(t.total) || 0,
      items: (Array.isArray(t.items) ? t.items : []).map(it => ({
        name: String(it.name || '-'),
        qty: Number(it.qty) || 0
      }))
    }));
  }

  function pushCartToRemote(force = false) {
    const snap = safeCartSnapshot();
    const meds = safeMedicinesSnapshot(force);
    const meta = safeMetaSnapshot();
    const hist = safeHistorySnapshot();

    const cartSig = JSON.stringify(snap.map(c => [c.id, c.qty, c.sellPrice, c.unitMode, c.signa]));
    const medsSig = meds.length ? JSON.stringify(meds.map(x => [x.id, x.sku, x.name, x.unit, x.stock, x.sellPrice, x.batch, x.expiryDate])) : '';
    const metaSig = JSON.stringify(meta);
    const histSig = JSON.stringify(hist.map(h => [h.id, h.total]));
    const liveSo = getLiveState()?.liveSoSession;
    if (liveSo && typeof liveSo === 'object') {
      const liveStarted = Boolean(liveSo.started);
      const itemsObj = (liveSo.items && typeof liveSo.items === 'object') ? liveSo.items : {};
      const checkedArr = [];
      if (liveStarted) {
        const medStockMap = new Map(meds.map(x => [String(x.id), Number(x.stock) || 0]));
        Object.keys(itemsObj).forEach(mid => {
          const it = itemsObj[mid];
          if (!it || (!it.checked && !it.adjusted)) return;
          const prevMark = Array.isArray(soSessionState.checkedIds)
            ? soSessionState.checkedIds.find(x => String(x?.medicineId || x) === String(mid))
            : null;
          const sysVal = it.systemStock ?? prevMark?.systemStock ?? it.lastSystemStock ?? medStockMap.get(String(mid)) ?? 0;
          checkedArr.push({
            medicineId: String(mid),
            name: String(it.name || prevMark?.name || ''),
            physicalStock: Number(it.physicalStock ?? 0),
            systemStock: Number(sysVal) || 0,
            adjusted: Boolean(it.adjusted),
            at: prevMark?.at || liveSo.startedAt || ''
          });
        });
      }
      soSessionState = {
        active: liveStarted,
        sessionId: liveStarted ? ('SO-' + String(liveSo.date || '').replace(/-/g, '')) : '',
        startedAt: liveStarted ? String(liveSo.startedAt || '') : '',
        date: liveStarted ? String(liveSo.date || '') : '',
        checkedIds: checkedArr
      };
    } else {
      soSessionState = { active: false, sessionId: '', startedAt: '', date: '', checkedIds: [] };
    }
    const soSig = JSON.stringify(soSessionState);

    const cartChanged = cartSig !== lastCartSig;
    const medsChanged = Boolean(meds.length && medsSig !== lastMedsSig);
    const metaChanged = metaSig !== lastMetaSig;
    const histChanged = histSig !== lastHistSig;
    const soChanged = soSig !== lastSoSessionSig;

    if (!force && !cartChanged && !medsChanged && !metaChanged && !histChanged && !soChanged) return;

    const prevCartSig = lastCartSig;
    const prevMedsSig = lastMedsSig;
    const prevMetaSig = lastMetaSig;
    const prevHistSig = lastHistSig;
    const prevSoSig = lastSoSessionSig;

    lastCartSig = cartSig;
    if (meds.length) lastMedsSig = medsSig;
    lastMetaSig = metaSig;
    lastHistSig = histSig;

    const payload = { cart: snap, meta };
    if (meds.length) payload.medicines = meds;
    if (force || histChanged) payload.history = hist;
    if (force || soChanged) payload.soSession = soSessionState;
    lastSoSessionSig = soSig;

    fetch('/api/remote/sync-cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(res => {
      if (!res || !res.ok) {
        lastCartSig = prevCartSig;
        lastMedsSig = prevMedsSig;
        lastMetaSig = prevMetaSig;
        lastHistSig = prevHistSig;
        lastSoSessionSig = prevSoSig;
      }
    }).catch(() => {
      lastCartSig = prevCartSig;
      lastMedsSig = prevMedsSig;
      lastMetaSig = prevMetaSig;
      lastHistSig = prevHistSig;
      lastSoSessionSig = prevSoSig;
    });
  }

  function applyMetaToPcDom(m) {
    if (!m || typeof m !== 'object') return;
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el && val !== undefined && val !== null) el.value = String(val);
    };
    if (typeof m.customerName === 'string') setVal('pos-customer-name', m.customerName);
    if (typeof m.paymentMethod === 'string' && m.paymentMethod) setVal('pos-payment-method', m.paymentMethod);
    if (typeof m.serviceStaff === 'string' && m.serviceStaff) setVal('pos-service-staff', m.serviceStaff);
    if (m.discount !== undefined) setVal('pos-discount-input', Math.max(0, Number(m.discount) || 0));
    if (m.cashReceived !== undefined) setVal('pos-cash-input', Math.max(0, Number(m.cashReceived) || 0));
    if (typeof m.rxEnabled === 'boolean') {
      const rxEl = document.getElementById('pos-rx-toggle');
      if (rxEl && Boolean(rxEl.checked) !== m.rxEnabled) {
        rxEl.checked = m.rxEnabled;
        if (typeof togglePosPrescriptionFields === 'function') togglePosPrescriptionFields();
        else document.getElementById('pos-rx-fields')?.classList.toggle('hidden', !m.rxEnabled);
      }
    }
    if (typeof m.rxDoctor === 'string') setVal('pos-rx-doctor', m.rxDoctor);
    if (typeof m.rxPatient === 'string') setVal('pos-rx-patient', m.rxPatient);
    if (typeof m.rxAddress === 'string') setVal('pos-rx-address', m.rxAddress);
    if (m.rxFee !== undefined) setVal('pos-rx-fee', Math.max(0, Number(m.rxFee) || 0));
  }

  function refreshPcViewsAfterRemoteSo() {
    try { if (typeof window.refreshAllViews === 'function') { window.refreshAllViews(false); return; } } catch (e) {}
    try { if (typeof refreshAllViews === 'function') { refreshAllViews(false); return; } } catch (e) {}
    try { if (typeof window.renderPosCatalog === 'function') window.renderPosCatalog(); } catch (e) {}
    try { if (typeof window.renderCart === 'function') window.renderCart(); } catch (e) {}
    try { if (typeof window.renderStockCard === 'function') window.renderStockCard(); } catch (e) {}
    try { if (typeof window.renderMedicines === 'function') window.renderMedicines(); } catch (e) {}
  }

  function handleRemoteAction(msg) {
    if (!msg || msg.source !== 'remote') return;
    const type = String(msg.type || '').toLowerCase();
    const st = getLiveState();

    if (type === 'add' && msg.medicineId) {
      if (typeof addToCart === 'function') {
        addToCart(msg.medicineId);
      } else if (Array.isArray(st?.medicines) && Array.isArray(cart)) {
        const med = st.medicines.find(m => String(m.id) === String(msg.medicineId));
        if (med) {
          const ex = cart.find(c => String(c.id) === String(med.id) && !c.isServiceFee);
          if (ex) ex.qty = (Number(ex.qty) || 0) + 1;
          else cart.push({ id: med.id, sku: med.sku, name: med.name, unitMode: 'sell', unitLabel: med.unit || 'Strip', buyPrice: Number(med.buyPrice) || 0, sellPrice: Number(med.sellPrice) || 0, qty: 1, isServiceFee: false });
          if (typeof renderCart === 'function') renderCart();
        }
      }
      pushCartToRemote(true);
      if (typeof showToast === 'function') showToast('HP: obat ditambahkan ke keranjang.', 'info');
      return;
    }

    if (type === 'qty' && msg.medicineId) {
      const ex = (Array.isArray(cart) ? cart : []).find(c => String(c.id) === String(msg.medicineId));
      if (ex) {
        if (msg.qty !== undefined && msg.qty !== null && typeof updateCartQtyDirect === 'function') {
          updateCartQtyDirect(msg.medicineId, msg.qty);
        } else {
          const nextQty = (msg.qty !== undefined && msg.qty !== null)
            ? Number(msg.qty)
            : (Number(ex.qty) || 0) + (Number(msg.delta) || 0);
          if (nextQty <= 0) {
            if (typeof removeCartItem === 'function') removeCartItem(msg.medicineId);
            else { const idx = cart.indexOf(ex); if (idx >= 0) cart.splice(idx, 1); }
          } else {
            if (typeof updateCartQtyDirect === 'function') updateCartQtyDirect(msg.medicineId, nextQty);
            else ex.qty = nextQty;
          }
        }
        if (typeof renderCart === 'function') renderCart();
        pushCartToRemote(true);
      }
      return;
    }

    if (type === 'remove' && msg.medicineId) {
      if (typeof removeCartItem === 'function') {
        removeCartItem(msg.medicineId);
      } else if (Array.isArray(cart)) {
        const idx = cart.findIndex(c => String(c.id) === String(msg.medicineId));
        if (idx >= 0) cart.splice(idx, 1);
        if (typeof renderCart === 'function') renderCart();
      }
      pushCartToRemote(true);
      return;
    }

    if (type === 'unit_mode' && msg.medicineId) {
      if (typeof setCartItemUnitMode === 'function') {
        setCartItemUnitMode(msg.medicineId, msg.mode === 'purchase' ? 'purchase' : 'sell');
      }
      pushCartToRemote(true);
      return;
    }

    if (type === 'signa' && msg.medicineId) {
      if (typeof updateCartItemSigna === 'function') {
        updateCartItemSigna(msg.medicineId, msg.signa || '');
      } else {
        const ex = (Array.isArray(cart) ? cart : []).find(c => String(c.id) === String(msg.medicineId));
        if (ex) ex.signa = String(msg.signa || '');
      }
      pushCartToRemote(true);
      return;
    }

    if (type === 'meta') {
      applyMetaToPcDom(msg);
      if (typeof renderCart === 'function') renderCart();
      pushCartToRemote(true);
      return;
    }

    if (type === 'clear') {
      if (typeof clearCart === 'function') {
        clearCart();
      } else if (Array.isArray(cart)) {
        cart.length = 0;
        const dEl = document.getElementById('pos-discount-input'); if (dEl) dEl.value = 0;
        const cEl = document.getElementById('pos-cash-input'); if (cEl) cEl.value = 0;
        if (typeof renderCart === 'function') renderCart();
      }
      pushCartToRemote(true);
      if (typeof showToast === 'function') showToast('HP: keranjang dikosongkan.', 'info');
      return;
    }

    if (type === 'pay') {
      if (!Array.isArray(cart) || !cart.length) return;
      applyMetaToPcDom({
        customerName: msg.customerName,
        paymentMethod: msg.method,
        serviceStaff: msg.serviceStaff,
        discount: msg.discount,
        cashReceived: msg.paidAmount,
        rxEnabled: msg.rxEnabled,
        rxDoctor: msg.rxDoctor,
        rxPatient: msg.rxPatient,
        rxAddress: msg.rxAddress,
        rxFee: msg.rxFee
      });
      if (typeof renderCart === 'function') renderCart();
      if (typeof confirmAndProcessCheckout === 'function') {
        confirmAndProcessCheckout();
        setTimeout(() => pushCartToRemote(true), 350);
        setTimeout(() => pushCartToRemote(true), 1100);
        if (typeof showToast === 'function') showToast('HP: transaksi dibayar & diproses komputer.', 'success');
      } else if (typeof openPaymentConfirmationModal === 'function') {
        openPaymentConfirmationModal();
        if (typeof showToast === 'function') showToast('HP: silakan klik OK di modal bayar komputer.', 'info');
      }
      return;
    }

    if (type === 'so' && msg.medicineId) {
      if (!st?.liveSoSession || st.liveSoSession.started !== true) {
        if (typeof showToast === 'function') {
          showToast('Input SO dari HP ditolak: sesi SO belum dimulai di komputer kasir.', 'error');
        }
        pushCartToRemote(true);
        return;
      }
      const ensureFn = (typeof window.ensureSoSessionInitialized === 'function')
        ? window.ensureSoSessionInitialized
        : (typeof ensureSoSessionInitialized === 'function' ? ensureSoSessionInitialized : null);
      if (ensureFn) ensureFn();

      const med = (Array.isArray(st?.medicines) ? st.medicines : []).find(m => String(m.id) === String(msg.medicineId));
      const rawPhys = Number(msg.physicalStock);
      if (med && Number.isFinite(rawPhys) && rawPhys >= 0) {
        const physStock = Math.max(0, Math.round(rawPhys));
        const soDate = String(st.liveSoSession.date || todayISO()).slice(0, 10);
        const soNoteText = 'Input dari Remote HP';

        if (!st.liveSoSession.items || typeof st.liveSoSession.items !== 'object') {
          st.liveSoSession.items = {};
        }
        const prevEntry = st.liveSoSession.items[med.id] || {};
        if (prevEntry.adjusted === true) {
          if (typeof showToast === 'function') {
            showToast(`"${med.name}" sudah disesuaikan pada sesi lama dan tidak ditimpa otomatis.`, 'info');
          }
          pushCartToRemote(true);
          return;
        }

        let sysStock = null;
        try {
          const pastMapFn = (typeof window.getCachedPastDateStockMap === 'function')
            ? window.getCachedPastDateStockMap
            : (typeof getCachedPastDateStockMap === 'function' ? getCachedPastDateStockMap : null);
          const sysStockFn = (typeof window.getSoSystemStockForDate === 'function')
            ? window.getSoSystemStockForDate
            : (typeof getSoSystemStockForDate === 'function' ? getSoSystemStockForDate : null);
          if (sysStockFn) {
            const pMap = pastMapFn ? pastMapFn(soDate) : null;
            const computed = Number(sysStockFn(med, soDate, pMap));
            if (Number.isFinite(computed)) sysStock = Math.max(0, computed);
          }
        } catch (e) {}
        if (sysStock === null) sysStock = getEffectiveStockSafe(med);

        st.liveSoSession.items[med.id] = Object.assign({}, prevEntry, {
          medicineId: med.id,
          name: med.name || '',
          systemStock: sysStock,
          lastSystemStock: sysStock,
          lastAdjustedStock: sysStock,
          physicalStock: physStock,
          checked: true,
          userEdited: true,
          adjusted: false,
          notes: prevEntry.notes || soNoteText
        });

        const prevChecked = Array.isArray(soSessionState.checkedIds)
          ? soSessionState.checkedIds.filter(x => String(x?.medicineId || x) !== String(med.id))
          : [];
        prevChecked.unshift({
          medicineId: String(med.id),
          name: med.name || '',
          physicalStock: physStock,
          systemStock: sysStock,
          adjusted: false,
          at: new Date().toISOString()
        });
        soSessionState.checkedIds = prevChecked.slice(0, 500);

        if (typeof saveState === 'function') saveState();
        refreshPcViewsAfterRemoteSo();
        pushCartToRemote(true);
        if (typeof showToast === 'function') showToast(`SO (Draft) dari HP: ${med.name} → ${physStock}`, 'success');
      }
      return;
    }

    if (type === 'so_reset_marks') {
      soSessionState.checkedIds = [];
      if (st?.liveSoSession?.items && typeof st.liveSoSession.items === 'object') {
        Object.keys(st.liveSoSession.items).forEach(k => {
          const it = st.liveSoSession.items[k];
          if (it && !it.adjusted) {
            it.checked = false;
            it.userEdited = false;
          }
        });
        if (typeof saveState === 'function') saveState();
        if (typeof renderStockOpnameTable === 'function') renderStockOpnameTable();
      }
      pushCartToRemote(true);
      if (typeof showToast === 'function') showToast('HP: tanda draft SO direset.', 'info');
      return;
    }
  }

  function connectPCStream() {
    if (es) { try { es.close(); } catch (e) {} }
    es = new EventSource('/api/remote/events');
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data || '{}');
        if (msg.source === 'remote') handleRemoteAction(msg);
      } catch (e) {}
    };
    es.onerror = () => {
      setTimeout(connectPCStream, 2000);
    };
  }

  function _ensureRemoteHpModalEl() {
    let modal = document.getElementById('remote-hp-qr-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'remote-hp-qr-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.68);display:none;align-items:center;justify-content:center;padding:16px;';
    modal.innerHTML = `
      <div style="width:100%;max-width:380px;background:#ffffff;color:#0f172a;border-radius:20px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.35);text-align:center;font-family:system-ui,-apple-system,sans-serif;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;font-size:17px;font-weight:800;color:#15803d;">📱 Remote Kasir HP</h3>
          <button type="button" id="remote-hp-close-x" style="border:none;background:#e2e8f0;color:#334155;width:30px;height:30px;border-radius:999px;font-weight:800;cursor:pointer;">✕</button>
        </div>
        <p style="margin:0 0 12px;font-size:12px;color:#475569;">Scan QR Code di bawah dengan kamera HP (Wi-Fi yang sama), lalu masukkan PIN acak yang muncul di layar ini.</p>
        <div style="display:inline-flex;align-items:center;justify-content:center;padding:12px;background:#fff;border:2px solid #e2e8f0;border-radius:16px;margin-bottom:12px;">
          <img id="remote-hp-qr-img" alt="QR Code Remote HP" width="210" height="210" style="display:block;width:210px;height:210px;object-fit:contain;" />
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin-bottom:10px;">
          <div style="font-size:11px;font-weight:700;color:#64748b;margin-bottom:2px;">ALAMAT REMOTE (TANPA PIN DI QR)</div>
          <div id="remote-hp-url-text" style="font-size:13px;font-weight:700;color:#0f172a;word-break:break-all;">-</div>
        </div>
        <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:10px;margin-bottom:12px;">
          <div style="font-size:11px;font-weight:700;color:#15803d;margin-bottom:2px;">PIN MASUK (ACAK TIAP SESI)</div>
          <div id="remote-hp-pin-text" style="font-size:32px;font-weight:900;letter-spacing:8px;color:#14532d;font-variant-numeric:tabular-nums;">----</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin-bottom:10px;text-align:left;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
            <span style="font-size:11px;font-weight:800;color:#334155;">SESI STOCK OPNAME (HP)</span>
            <span id="remote-hp-so-status" style="font-size:11px;font-weight:800;color:#b45309;">Belum Aktif</span>
          </div>
          <div style="font-size:11px;color:#64748b;margin-bottom:6px;">Mulai &amp; selesaikan sesi SO dari menu <strong>Stock Opname</strong> di komputer kasir. Input HP tersimpan sebagai draft.</div>
          <div style="display:flex;gap:6px;justify-content:flex-end;">
            <button type="button" id="remote-hp-so-reset-btn" style="border:none;background:#e2e8f0;color:#334155;padding:7px 10px;border-radius:10px;font-size:12px;font-weight:700;cursor:pointer;">Reset Tanda Draft</button>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:center;">
          <button type="button" id="remote-hp-rotate-btn" style="flex:1;border:none;background:#16a34a;color:#fff;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:800;cursor:pointer;">🔄 Acak PIN Baru</button>
          <button type="button" id="remote-hp-copy-btn" style="flex:1;border:none;background:#e2e8f0;color:#0f172a;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:700;cursor:pointer;">📋 Salin URL</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const closeFn = () => { modal.style.display = 'none'; };
    modal.querySelector('#remote-hp-close-x').addEventListener('click', closeFn);
    modal.addEventListener('click', (ev) => { if (ev.target === modal) closeFn(); });
    modal.querySelector('#remote-hp-rotate-btn').addEventListener('click', async () => {
      try {
        const rr = await fetch('/api/remote/rotate-pin', { method: 'POST' });
        const rd = await rr.json();
        if (rd.ok) {
          document.getElementById('remote-hp-pin-text').textContent = rd.pin;
          if (typeof showToast === 'function') showToast('PIN Remote HP diacak: ' + rd.pin, 'success');
        }
      } catch (e) {}
    });
    modal.querySelector('#remote-hp-copy-btn').addEventListener('click', () => {
      const u = document.getElementById('remote-hp-url-text').textContent || '';
      if (navigator.clipboard && u) {
        navigator.clipboard.writeText(u).then(() => {
          if (typeof showToast === 'function') showToast('URL Remote HP disalin.', 'info');
        }).catch(() => {});
      }
    });
    return modal;
  }

  window.openRemoteHpModal = async function () {
    try {
      const r = await fetch('/api/remote/info?rotate=1');
      const d = await r.json();
      if (!d.ok) return alert(d.error || 'Gagal memuat info Remote HP.');
      const modal = _ensureRemoteHpModalEl();
      document.getElementById('remote-hp-url-text').textContent = d.url;
      document.getElementById('remote-hp-pin-text').textContent = d.pin;
      const qrImg = document.getElementById('remote-hp-qr-img');
      if (d.qrDataUri) {
        qrImg.src = d.qrDataUri;
        qrImg.style.display = 'block';
      } else {
        qrImg.style.display = 'none';
      }
      const syncSoBtnUi = () => {
        const stLbl = document.getElementById('remote-hp-so-status');
        if (!stLbl) return;
        const liveSo = getLiveState()?.liveSoSession;
        const liveStarted = Boolean(liveSo && liveSo.started === true);
        if (liveStarted) {
          const itemsObj = (liveSo.items && typeof liveSo.items === 'object') ? liveSo.items : {};
          const cnt = Object.values(itemsObj).filter(it => it && (it.checked || it.adjusted)).length;
          const dateRaw = String(liveSo.date || '').slice(0, 10);
          const dateDisp = (typeof formatDateDDMMYYYY === 'function' && dateRaw) ? formatDateDDMMYYYY(dateRaw) : dateRaw;
          stLbl.textContent = `Aktif${dateDisp ? ' • ' + dateDisp : ''} (${cnt} draft)`;
          stLbl.style.color = '#15803d';
        } else {
          stLbl.textContent = 'Belum Aktif';
          stLbl.style.color = '#b45309';
        }
      };
      syncSoBtnUi();
      const rBtnEl = modal.querySelector('#remote-hp-so-reset-btn');
      if (rBtnEl && !rBtnEl.dataset.bound) {
        rBtnEl.dataset.bound = '1';
        rBtnEl.addEventListener('click', () => {
          const liveSt = getLiveState();
          soSessionState.checkedIds = [];
          if (liveSt?.liveSoSession?.items && typeof liveSt.liveSoSession.items === 'object') {
            Object.keys(liveSt.liveSoSession.items).forEach(k => {
              const it = liveSt.liveSoSession.items[k];
              if (it && !it.adjusted) {
                it.checked = false;
                it.userEdited = false;
              }
            });
            if (typeof saveState === 'function') saveState();
            if (typeof renderStockOpnameTable === 'function') renderStockOpnameTable();
          }
          syncSoBtnUi();
          pushCartToRemote(true);
          if (typeof showToast === 'function') showToast('Tanda draft obat SO direset.', 'info');
        });
      }
      modal.style.display = 'flex';
    } catch (e) {
      alert('Tidak dapat terhubung ke server Remote HP.');
    }
  };

  window.forceSyncRemoteMedicines = function () {
    pushCartToRemote(true);
  };

  document.addEventListener('DOMContentLoaded', () => {
    connectPCStream();
    pushCartToRemote(true);
    setInterval(() => pushCartToRemote(false), 600);
  });
})();
