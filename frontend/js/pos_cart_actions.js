// =========================================================================
// pos_cart_actions.js — Modul Keranjang Kasir, Satuan, Stepper & Quick Cash (v207)
// =========================================================================

function _posFmtQty1(val) {
  const r = Math.round((Number(val) || 0) * 10) / 10;
  return r.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

function getCartItemBaseQty(item, med) {
  const qty = Math.max(0, Number(item?.qty) || 0);
  const factor = getMedUnitFactor(med);
  return item?.unitMode === 'purchase' ? qty * factor : qty;
}

function setCartItemUnitMode(medId, mode) {
  const item = cart.find(i => String(i.id) === String(medId) && !i.isServiceFee);
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!item || !med) return;
  const factor = Math.max(1, getMedUnitFactor(med));
  const rawSell = Number(med.sellPrice);
  const rawBuy = Number(med.buyPrice);
  const baseSell = Number.isFinite(rawSell) && rawSell > 0 ? rawSell : 0;
  const baseBuy = Number.isFinite(rawBuy) && rawBuy > 0 ? rawBuy : 0;
  const nextMode = (mode === 'purchase' && factor > 1) ? 'purchase' : 'sell';
  const otherReserved = getCartReservedBaseQty(medId, item);
  const rawStock = Number(med.stock);
  const availStock = Math.max(0, (Number.isFinite(rawStock) ? rawStock : 0) - otherReserved);

  const rawCurQ = Number.isFinite(Number(item.qty)) ? Number(item.qty) : 1;
  const curQty = nextMode === 'purchase' ? Math.max(1, Math.round(rawCurQ)) : Math.max(0.1, Math.round(rawCurQ * 10) / 10);
  const neededBase = nextMode === 'purchase' ? curQty * factor : curQty;
  if (neededBase > availStock + 1e-6) {
    const maxInMode = nextMode === 'purchase'
      ? Math.floor((availStock + 1e-9) / factor)
      : Math.round(availStock * 10) / 10;
    if (maxInMode <= 0) {
      showToast(`Stok ${getMedSellUnitName(med)} tidak cukup untuk 1 ${nextMode === 'purchase' ? getMedPurchaseUnitName(med) : getMedSellUnitName(med)}.`, 'error');
      renderCart();
      return;
    }
    item.qty = maxInMode;
  } else {
    item.qty = curQty;
  }

  item.unitMode = nextMode;
  item.unitLabel = nextMode === 'purchase' ? getMedPurchaseUnitName(med) : getMedSellUnitName(med);
  item.sellPrice = nextMode === 'purchase' ? (baseSell * factor) : baseSell;
  item.buyPrice = nextMode === 'purchase' ? (baseBuy * factor) : baseBuy;
  renderCart();
}

function getCartReservedBaseQty(medId, excludeItem = null) {
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  return (cart || []).reduce((sum, it) => {
    if (!it || it.isServiceFee || it === excludeItem) return sum;
    if (String(it.id) !== String(medId)) return sum;
    return sum + getCartItemBaseQty(it, med);
  }, 0);
}

function addToCart(medId, options = {}) {
  if (typeof window.ensureShiftOpenForCart === 'function' && !window.ensureShiftOpenForCart('PC')) {
    return false;
  }
  const med = (state.medicines || []).find(m => String(m.id) === String(medId));
  if (!med) return false;
  const maxStock = Math.round(Math.max(0, Number(med.stock) || 0) * 10) / 10;
  if (maxStock <= 0) {
    showToast('Stok habis.', 'error');
    return false;
  }

  // Peringatan obat Sudah ED bila belum dikonfirmasi
  if (!options?.allowExpired && typeof getMedEarliestActiveExpiry === 'function' && typeof isExpiredDate === 'function') {
    const earliestEd = getMedEarliestActiveExpiry(med);
    if (earliestEd && isExpiredDate(earliestEd)) {
      const edText = typeof formatDateDDMMYYYY === 'function' ? formatDateDDMMYYYY(earliestEd) : earliestEd;
      if (typeof requestConfirmAction === 'function') {
        requestConfirmAction(
          'Peringatan Obat Kadaluwarsa (ED)',
          `Batch terdekat "${med.name}" sudah lewat ED (${edText}). Tetap tambahkan ke keranjang kasir?`,
          () => addToCart(med.id, { allowExpired: true }),
          'danger'
        );
        return false;
      }
    }
  }

  const sellUnitName = getMedSellUnitName(med);
  const existing = cart.find(item => String(item.id) === String(medId) && !item.isServiceFee);
  if (existing) {
    const curQ = Number(existing.qty) || 0;
    const stepAdd = (existing.unitMode === 'purchase') ? 1 : (curQ + 1 <= maxStock + 1e-6 ? 1 : Math.round((maxStock - curQ) * 10) / 10);
    const nextQty = Math.round((curQ + Math.max(0, stepAdd)) * 10) / 10;
    const otherReserved = getCartReservedBaseQty(medId, existing);
    const nextBase = otherReserved + getCartItemBaseQty({ ...existing, qty: nextQty }, med);
    if (stepAdd <= 0 || nextBase > maxStock + 1e-6) {
      showToast(`Maksimal stok ${_posFmtQty1(maxStock)} ${sellUnitName}.`, 'error');
      return false;
    }
    existing.qty = nextQty;
  } else {
    const reserved = getCartReservedBaseQty(medId, null);
    const availNow = Math.round(Math.max(0, maxStock - reserved) * 10) / 10;
    if (availNow < 0.1) {
      showToast(`Maksimal stok ${_posFmtQty1(maxStock)} ${sellUnitName}.`, 'error');
      return false;
    }
    const initQty = availNow >= 1 ? 1 : availNow;
    cart.push({
      id: med.id,
      sku: med.sku,
      name: med.name,
      unitMode: 'sell',
      unitLabel: sellUnitName,
      buyPrice: Number(med.buyPrice) || 0,
      sellPrice: Number(med.sellPrice) || 0,
      qty: initQty,
      isServiceFee: false
    });
  }
  renderCart();
  return true;
}

function adjustCartItemQty(medId, delta) {
  const item = cart.find(i => String(i.id) === String(medId));
  if (!item) return;
  const cur = Number(item.qty) || 0;
  const step = item.unitMode === 'purchase' ? 1 : (Math.abs(cur - Math.round(cur)) > 1e-6 ? 0.1 : 1);
  const nextVal = Math.round((cur + (delta > 0 ? step : -step)) * 10) / 10;
  if (nextVal <= 0) {
    removeCartItem(medId);
    return;
  }
  updateCartQtyDirect(medId, nextVal);
}
window.adjustCartItemQty = adjustCartItemQty;

function updateCartQtyDirect(medId, rawVal) {
  const item = cart.find(i => String(i.id) === String(medId));
  if (!item) return;

  const rawStr = String(rawVal ?? '').trim().replace(',', '.');
  const parsedFloat = Number.parseFloat(rawStr);
  if (rawStr !== '' && Number.isFinite(parsedFloat) && parsedFloat === 0) {
    const removedName = item.name || 'Item';
    cart = cart.filter(i => i !== item);
    renderCart();
    showToast(`Item "${removedName}" dihapus dari keranjang.`, 'info');
    return;
  }
  if (!Number.isFinite(parsedFloat) || parsedFloat < 0) {
    showToast(item.unitMode === 'purchase'
      ? 'Jumlah qty tidak valid (minimal 1 untuk satuan besar, atau 0 untuk menghapus).'
      : 'Jumlah qty tidak valid (minimal 0,1 untuk satuan jual, atau 0 untuk menghapus).', 'error');
    renderCart();
    return;
  }
  let nextQty;
  if (item.unitMode === 'purchase') {
    nextQty = Math.max(1, Math.round(parsedFloat));
  } else {
    nextQty = Math.max(0.1, Math.round(parsedFloat * 10) / 10);
  }

  if (!item.isServiceFee) {
    const med = (state.medicines || []).find(m => String(m.id) === String(medId));
    const rawStock = med ? Number(med.stock) : nextQty;
    const maxStock = med ? Math.max(0, Number.isFinite(rawStock) ? rawStock : 0) : nextQty;
    const otherReserved = getCartReservedBaseQty(medId, item);
    const availBase = Math.max(0, maxStock - otherReserved);
    const factor = med ? Math.max(1, getMedUnitFactor(med)) : 1;
    const maxAllowedInUnit = item.unitMode === 'purchase'
      ? Math.floor((availBase + 1e-9) / factor)
      : Math.round(availBase * 10) / 10;
    if (maxAllowedInUnit <= 0) {
      showToast(`Stok ${item.name || ''} tidak mencukupi untuk ${item.unitLabel || getMedSellUnitName(med)}.`, 'error');
      renderCart();
      return;
    }
    if (nextQty > maxAllowedInUnit + 1e-6) {
      showToast(`Stok tersedia maksimal ${_posFmtQty1(maxAllowedInUnit)} ${item.unitLabel || getMedSellUnitName(med)}.`, 'error');
      nextQty = maxAllowedInUnit;
    }
  }
  item.qty = nextQty;
  renderCart();
}

function removeCartItem(medId) {
  cart = cart.filter(i => String(i.id) !== String(medId));
  renderCart();
}

function clearCart() {
  cart = [];
  const discEl = document.getElementById('pos-discount-input');
  const cashEl = document.getElementById('pos-cash-input');
  if (discEl) discEl.value = 0;
  if (cashEl) cashEl.value = 0;
  renderCart();
  if (typeof window.syncActiveMultiCartSlot === 'function') window.syncActiveMultiCartSlot();
}

function setQuickCash(preset) {
  const comp = getCartComputation();
  if (comp.isPiutang) {
    if (typeof showToast === 'function') {
      showToast('Metode Piutang aktif: kosongkan (0) atau ketik nominal DP lebih kecil dari Total.', 'info');
    }
    return;
  }
  const cashInp = document.getElementById('pos-cash-input');
  if (preset === 'exact') {
    cashInp.value = String(comp.grandTotal);
  } else {
    cashInp.value = String(Number(preset) || 0);
  }
  renderCart();
  const payBtn = document.getElementById('pos-checkout-btn');
  if (payBtn && typeof payBtn.focus === 'function') {
    payBtn.focus();
  } else if (cashInp && typeof cashInp.focus === 'function') {
    cashInp.focus();
  }
}
