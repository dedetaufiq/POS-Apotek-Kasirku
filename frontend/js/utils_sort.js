// =========================================================================
// utils_sort.js — Modul Utilitas Pengurutan Terbaru (v71)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

function sortLatestFirst(list) {
  const parseSeq = (idVal) => {
    const m = String(idVal || '').match(/(\d+)(?!.*\d)/);
    return m ? parseInt(m[1], 10) : 0;
  };
  return (Array.isArray(list) ? list : [])
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const dA = String(a.item?.date || '').slice(0, 10);
      const dB = String(b.item?.date || '').slice(0, 10);
      if (dB !== dA) return dB.localeCompare(dA);
      const tsA = Date.parse(a.item?.timestamp || '') || 0;
      const tsB = Date.parse(b.item?.timestamp || '') || 0;
      if (tsB !== tsA) return tsB - tsA;
      const idA = String(a.item?.id || a.item?.spNo || a.item?.receiveNo || '');
      const idB = String(b.item?.id || b.item?.spNo || b.item?.receiveNo || '');
      if (idB !== idA) {
        const seqA = parseSeq(idA);
        const seqB = parseSeq(idB);
        if (seqB !== seqA) return seqB - seqA;
        return idB.localeCompare(idA);
      }
      return a.idx - b.idx;
    })
    .map(x => x.item);
}
