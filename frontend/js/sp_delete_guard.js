// =========================================================================
// sp_delete_guard.js — Modul Validasi & Hapus Surat Pesanan (v217)
// =========================================================================

function hasReceivedItemsForSp(spId) {
  const idKey = String(spId || '').trim();
  const sp = (state.purchaseOrders || []).find(o => String(o.id) === idKey);
  const itemReceived = Array.isArray(sp?.items) && sp.items.some(it => (Number(it.qtyReceived) || 0) > 0);
  const linkedReceivings = (state.receivings || []).filter(r => String(r.spId || r.poId || '').trim() === idKey);
  const rcvQty = linkedReceivings.reduce((sum, r) => {
    if (Array.isArray(r.items) && r.items.length) {
      return sum + r.items.reduce((s, it) => s + (Number(it.qtyReceived) || 0), 0);
    }
    return sum + (Number(r.totalQtyReceived) || 0);
  }, 0);
  return itemReceived || linkedReceivings.length > 0 || rcvQty > 0;
}

function confirmOrBlockDeletePurchaseOrder(spId) {
  const idKey = String(spId || '').trim();
  if (hasReceivedItemsForSp(idKey)) {
    showToast(
      `SP ${idKey} tidak bisa dihapus karena ada obat yang sudah diterima. Hapus data penerimaannya terlebih dahulu.`,
      'error'
    );
    return;
  }
  requestConfirmAction(
    'Konfirmasi Hapus SP',
    `Hapus Surat Pesanan ${idKey}?`,
    () => deletePurchaseOrder(idKey),
    'danger'
  );
}

let _spDeleteInFlight = false;
async function deletePurchaseOrder(spId) {
  if (_spDeleteInFlight) return;
  const idKey = String(spId || '').trim();
  if (hasReceivedItemsForSp(idKey)) {
    showToast(
      `SP ${idKey} tidak bisa dihapus karena ada obat yang sudah diterima. Hapus data penerimaannya terlebih dahulu.`,
      'error'
    );
    return;
  }
  _spDeleteInFlight = true;
  try {
    state.purchaseOrders = (state.purchaseOrders || []).filter(o => String(o.id) !== idKey);
    refreshAllViews();
    try { await saveState(); } catch (_) {}
    if (typeof updateNotifBadge === 'function') updateNotifBadge(true);
    if (typeof window.rv2RefreshAfterSync === 'function') window.rv2RefreshAfterSync();
    if (typeof window.forceSyncRemoteMedicines === 'function') window.forceSyncRemoteMedicines();
    showToast(`SP ${idKey} dihapus.`);
  } finally {
    _spDeleteInFlight = false;
  }
}
