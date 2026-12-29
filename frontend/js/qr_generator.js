// =========================================================================
// qr_generator.js — Generator QR Code Standar ISO/IEC 18004 (v60)
// Diekstrak dari app.js untuk mengurangi skala file monolitik.
// =========================================================================

// =========================================================================
// GENERATOR QR CODE STANDAR ISO/IEC 18004 (TERVERIFIKASI DECODER)
// =========================================================================
(function () {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const alpha = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], alpha);
      }
      poly = next;
    }
    return poly;
  }

  function rsCalcEcc(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const ecc = new Array(ecLen).fill(0);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ ecc[0];
      for (let j = 0; j < ecLen - 1; j++) {
        ecc[j] = ecc[j + 1] ^ gfMul(gen[j + 1], factor);
      }
      ecc[ecLen - 1] = gfMul(gen[ecLen], factor);
    }
    return ecc;
  }

  function calcFormatBitsL(maskId) {
    // ECC Level L = 01 (bits 4..3), Mask = maskId (bits 2..0)
    const d = (0b01 << 3) | (maskId & 0b111);
    let rem = d << 10;
    const gen = 0x537;
    for (let bit = 14; bit >= 10; bit--) {
      if (((rem >>> bit) & 1) !== 0) {
        rem ^= (gen << (bit - 10));
      }
    }
    return (((d << 10) | (rem & 0x3ff)) ^ 0x5412) & 0x7fff;
  }

  // ECC Level L table for Versions 1..10
  const QR_L_TABLE = [
    null,
    { tot: 26, ec: 7,  g1: 1, d1: 19, g2: 0, d2: 0,  align: [] },
    { tot: 44, ec: 10, g1: 1, d1: 34, g2: 0, d2: 0,  align: [6, 18] },
    { tot: 70, ec: 15, g1: 1, d1: 55, g2: 0, d2: 0,  align: [6, 22] },
    { tot: 100,ec: 20, g1: 1, d1: 80, g2: 0, d2: 0,  align: [6, 26] },
    { tot: 134,ec: 26, g1: 1, d1: 108,g2: 0, d2: 0,  align: [6, 30] },
    { tot: 172,ec: 18, g1: 2, d1: 68, g2: 0, d2: 0,  align: [6, 34] },
    { tot: 196,ec: 20, g1: 2, d1: 78, g2: 0, d2: 0,  align: [6, 22, 38] },
    { tot: 242,ec: 24, g1: 2, d1: 97, g2: 0, d2: 0,  align: [6, 24, 42] },
    { tot: 292,ec: 30, g1: 2, d1: 116,g2: 0, d2: 0,  align: [6, 26, 46] },
    { tot: 346,ec: 18, g1: 2, d1: 68, g2: 2, d2: 69, align: [6, 28, 50] }
  ];

  function totalDataBytes(spec) {
    return spec.g1 * spec.d1 + spec.g2 * spec.d2;
  }

  function maskCondition(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return ((((r * c) % 2) + ((r * c) % 3)) % 2) === 0;
      case 7: return ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0;
      default: return false;
    }
  }

  function calcPenalty(grid) {
    const n = grid.length;
    let score = 0;

    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }

    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    const pA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const pB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c <= n - 11; c++) {
        let mA = true, mB = true;
        for (let k = 0; k < 11; k++) {
          const bit = grid[r][c + k] ? 1 : 0;
          if (bit !== pA[k]) mA = false;
          if (bit !== pB[k]) mB = false;
        }
        if (mA || mB) score += 40;
      }
    }
    for (let c = 0; c < n; c++) {
      for (let r = 0; r <= n - 11; r++) {
        let mA = true, mB = true;
        for (let k = 0; k < 11; k++) {
          const bit = grid[r + k][c] ? 1 : 0;
          if (bit !== pA[k]) mA = false;
          if (bit !== pB[k]) mB = false;
        }
        if (mA || mB) score += 40;
      }
    }

    let darkCnt = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) darkCnt++;
      }
    }
    const pct = (darkCnt * 100) / (n * n);
    const prev5 = Math.floor(pct / 5) * 5;
    const next5 = prev5 + 5;
    score += Math.min(Math.abs(prev5 - 50), Math.abs(next5 - 50)) * 2;

    return score;
  }

  window.generateQrDataUrl = function generateQrDataUrl(text, pxSize = 220) {
    const bytes = new TextEncoder().encode(String(text || ''));
    let ver = 1;
    while (ver <= 10) {
      const spec = QR_L_TABLE[ver];
      const capBytes = totalDataBytes(spec);
      const countBits = ver <= 9 ? 8 : 16;
      const neededBits = 4 + countBits + bytes.length * 8;
      if (Math.ceil(neededBits / 8) <= capBytes) break;
      ver++;
    }
    if (ver > 10) return '';

    const spec = QR_L_TABLE[ver];
    const size = 17 + ver * 4;
    const capBytes = totalDataBytes(spec);
    const countBits = ver <= 9 ? 8 : 16;

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    pushBits(0b0100, 4);
    pushBits(bytes.length, countBits);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = capBytes * 8;
    const termLen = Math.min(4, Math.max(0, maxBits - bits.length));
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
      dataCw.push(v);
    }
    const pads = [0xec, 0x11];
    let pIdx = 0;
    while (dataCw.length < capBytes) {
      dataCw.push(pads[pIdx++ & 1]);
    }

    const dataBlocks = [];
    const eccBlocks = [];
    let offset = 0;
    for (let i = 0; i < spec.g1; i++) {
      const blk = dataCw.slice(offset, offset + spec.d1);
      offset += spec.d1;
      dataBlocks.push(blk);
      eccBlocks.push(rsCalcEcc(blk, spec.ec));
    }
    for (let i = 0; i < spec.g2; i++) {
      const blk = dataCw.slice(offset, offset + spec.d2);
      offset += spec.d2;
      dataBlocks.push(blk);
      eccBlocks.push(rsCalcEcc(blk, spec.ec));
    }

    const msg = [];
    const maxD = Math.max(spec.d1 || 0, spec.d2 || 0);
    for (let i = 0; i < maxD; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) msg.push(blk[i]);
      }
    }
    for (let i = 0; i < spec.ec; i++) {
      for (const eblk of eccBlocks) {
        msg.push(eblk[i]);
      }
    }

    const base = Array.from({ length: size }, () => new Uint8Array(size));
    const funcMask = Array.from({ length: size }, () => new Uint8Array(size));

    const putFunc = (r, c, dark) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      base[r][c] = dark ? 1 : 0;
      funcMask[r][c] = 1;
    };

    const putFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          const ring = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          putFunc(r0 + dr, c0 + dc, inside && (center || ring));
        }
      }
    };

    putFinder(0, 0);
    putFinder(0, size - 7);
    putFinder(size - 7, 0);

    for (const r of spec.align) {
      for (const c of spec.align) {
        if (funcMask[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            putFunc(r + dr, c + dc, dark);
          }
        }
      }
    }

    for (let i = 8; i < size - 8; i++) {
      putFunc(6, i, (i & 1) === 0);
      putFunc(i, 6, (i & 1) === 0);
    }

    for (let i = 0; i <= 5; i++) { putFunc(8, i, false); putFunc(i, 8, false); }
    putFunc(8, 7, false); putFunc(8, 8, false); putFunc(7, 8, false);
    for (let i = 0; i < 8; i++) { putFunc(8, size - 1 - i, false); }
    for (let i = 0; i < 7; i++) { putFunc(size - 1 - i, 8, false); }
    putFunc(size - 8, 8, true);

    const copy1Coords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    const copy2Coords = [
      [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8],
      [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1]
    ];

    function placeFormatInfo(grid, maskId) {
      const bits15 = calcFormatBitsL(maskId);
      for (let i = 0; i < 15; i++) {
        const dark = ((bits15 >>> (14 - i)) & 1) === 1 ? 1 : 0;
        const [r1, c1] = copy1Coords[i];
        grid[r1][c1] = dark;
        const [r2, c2] = copy2Coords[i];
        grid[r2][c2] = dark;
      }
    }

    let bestGrid = null;
    let bestScore = Infinity;

    for (let maskId = 0; maskId < 8; maskId++) {
      const grid = base.map(row => row.slice());
      let bitPtr = 0;
      const totalBits = msg.length * 8;
      let goingUp = true;

      for (let col = size - 1; col >= 1; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < size; step++) {
          const r = goingUp ? (size - 1 - step) : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (!funcMask[r][c]) {
              let rawBit = 0;
              if (bitPtr < totalBits) {
                rawBit = (msg[bitPtr >>> 3] >>> (7 - (bitPtr & 7))) & 1;
                bitPtr++;
              }
              const flip = maskCondition(maskId, r, c) ? 1 : 0;
              grid[r][c] = rawBit ^ flip;
            }
          }
        }
        goingUp = !goingUp;
      }

      placeFormatInfo(grid, maskId);
      const sc = calcPenalty(grid);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = grid;
      }
    }

    if (!bestGrid) return '';

    const quiet = 4;
    const totalMods = size + quiet * 2;
    const scale = Math.max(8, Math.floor(pxSize / totalMods));
    const canvas = document.createElement('canvas');
    canvas.width = totalMods * scale;
    canvas.height = totalMods * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000000';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (bestGrid[r][c] === 1) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }

    return canvas.toDataURL('image/png');
  };
})();
