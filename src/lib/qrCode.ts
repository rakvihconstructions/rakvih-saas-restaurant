// Pure TypeScript ISO/IEC 18004 QR Code Generator (Byte Mode, ECC Level M, Versions 1–10)
// Zero external dependencies — generates 100% phone-scannable QR codes offline.

// Galois Field GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    for (let j = 0; j < ecCount - 1; j++) {
      res[j] = res[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    res[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return res;
}

// Version specs for ECC Level M (Versions 1..10):
// [totalCodewords, ecPerBlock, g1Blocks, g1DataCw, g2Blocks, g2DataCw, alignmentCenters]
interface VersionSpec {
  version: number;
  size: number;
  totalDataCw: number;
  ecPerBlock: number;
  blocks: [number, number][]; // [numBlocks, dataCwPerBlock]
  align: number[];
}

const VERSION_SPECS_M: VersionSpec[] = [
  { version: 1, size: 21, totalDataCw: 16, ecPerBlock: 10, blocks: [[1, 16]], align: [] },
  { version: 2, size: 25, totalDataCw: 28, ecPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
  { version: 3, size: 29, totalDataCw: 44, ecPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
  { version: 4, size: 33, totalDataCw: 64, ecPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
  { version: 5, size: 37, totalDataCw: 86, ecPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
  { version: 6, size: 41, totalDataCw: 108, ecPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
  { version: 7, size: 45, totalDataCw: 124, ecPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
  { version: 8, size: 49, totalDataCw: 154, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
  { version: 9, size: 53, totalDataCw: 182, ecPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
  { version: 10, size: 57, totalDataCw: 216, ecPerBlock: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] },
];

// Precomputed 15-bit format info for ECC Level M (00) and masks 0..7 (with BCH + XOR 0x5412)
const FORMAT_BITS_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

// Precomputed 18-bit version info for versions 7..10
const VERSION_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

function encodeBytes(text: string): { spec: VersionSpec; codewords: Uint8Array } {
  const utf8 = new TextEncoder().encode(text);
  const spec = VERSION_SPECS_M.find((v) => {
    const countBits = v.version <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + utf8.length * 8;
    return Math.ceil(neededBits / 8) <= v.totalDataCw;
  }) || VERSION_SPECS_M[VERSION_SPECS_M.length - 1];

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  // Byte mode indicator = 0100
  pushBits(0b0100, 4);
  const countBits = spec.version <= 9 ? 8 : 16;
  const maxBytes = spec.totalDataCw - Math.ceil((4 + countBits) / 8);
  const payload = utf8.slice(0, maxBytes);
  pushBits(payload.length, countBits);
  for (const b of payload) pushBits(b, 8);

  // Terminator (up to 4 zero bits)
  const totalDataBits = spec.totalDataCw * 8;
  const termLen = Math.min(4, totalDataBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = new Uint8Array(spec.totalDataCw);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    dataCw[byteIdx++] = val;
  }

  // Pad codewords alternating 0xEC, 0x11
  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < spec.totalDataCw) {
    dataCw[byteIdx++] = pads[padIdx++ % 2];
  }

  // Split into blocks & compute Reed-Solomon EC codewords
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const [numBlocks, cwPerBlock] of spec.blocks) {
    for (let b = 0; b < numBlocks; b++) {
      const slice = dataCw.slice(offset, offset + cwPerBlock);
      offset += cwPerBlock;
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, spec.ecPerBlock));
    }
  }

  // Interleave data codewords, then EC codewords
  const out: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) out.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const blk of ecBlocks) {
      out.push(blk[i]);
    }
  }

  return { spec, codewords: new Uint8Array(out) };
}

function buildMatrix(spec: VersionSpec, codewords: Uint8Array): boolean[][] {
  const n = spec.size;
  const grid: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));
  const isFunc: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const setFunc = (r: number, c: number, val: boolean) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = val;
    isFunc[r][c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setFunc(rr, cc, inOuter && (isBorder || isCore));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const centers = spec.align;
  for (const r of centers) {
    for (const c of centers) {
      if (isFunc[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const val = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(r + dr, c + dc, val);
        }
      }
    }
  }

  // Reserve format info areas + dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = n - 8; i < n; i++) {
    setFunc(8, i, false);
    setFunc(i, 8, false);
  }
  setFunc(n - 8, 8, true); // Dark module

  // Version info for versions >= 7
  if (spec.version >= 7 && VERSION_BITS[spec.version]) {
    const vBits = VERSION_BITS[spec.version];
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = n - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place data bits in zigzag columns right-to-left
  const allBits: boolean[] = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) allBits.push(((cw >> i) & 1) === 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5; // skip vertical timing column
    for (let step = 0; step < n; step++) {
      const row = upward ? n - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!isFunc[row][c]) {
          grid[row][c] = bitIdx < allBits.length ? allBits[bitIdx++] : false;
        }
      }
    }
    upward = !upward;
  }

  // Evaluate masks 0..7 and choose lowest penalty
  const maskFn = (mask: number, r: number, c: number): boolean => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  const applyFormat = (m: boolean[][], mask: number) => {
    const bits = FORMAT_BITS_M[mask];
    const bit = (i: number) => ((bits >> (14 - i)) & 1) === 1;
    // Top-left horizontal & vertical
    const coords1: [number, number][] = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    const coords2: [number, number][] = [
      [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
      [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1],
    ];
    for (let i = 0; i < 15; i++) {
      const val = bit(i);
      m[coords1[i][0]][coords1[i][1]] = val;
      m[coords2[i][0]][coords2[i][1]] = val;
    }
  };

  const calcPenalty = (m: boolean[][]): number => {
    let penalty = 0;
    // Rule 1: runs of 5+ same color in rows and cols
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (m[r][c] === m[r][c - 1]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (m[r][c] === m[r - 1][c]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else run = 1;
      }
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) penalty += 3;
      }
    }
    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) dark++;
    const pct = (dark * 100) / (n * n);
    penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return penalty;
  };

  let bestGrid = grid;
  let bestScore = Infinity;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = grid.map((row, r) =>
      row.map((val, c) => (isFunc[r][c] ? val : maskFn(mask, r, c) ? !val : val))
    );
    applyFormat(candidate, mask);
    const score = calcPenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }

  return bestGrid;
}

export function generateQrMatrix(text: string): boolean[][] {
  const { spec, codewords } = encodeBytes(text || "https://dinepulse.in");
  return buildMatrix(spec, codewords);
}

/**
 * Generates and downloads a high-resolution branded printable Table Tent PNG card
 * containing the restaurant name, table number, scannable QR code, and scan instructions.
 */
export function downloadTableQrPng(opts: {
  url: string;
  brandName: string;
  outletName: string;
  tableNumber: string;
  section: string;
}) {
  const matrix = generateQrMatrix(opts.url);
  const n = matrix.length;

  const width = 900;
  const height = 1180;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Soft pastel mint-lime card background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#ECF9DE");
  bg.addColorStop(0.5, "#F9FDF5");
  bg.addColorStop(1, "#E4F5E8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Inner white card container
  const pad = 44;
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 42);
  ctx.fill();
  ctx.strokeStyle = "#CBE7BE";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top green accent pill
  ctx.fillStyle = "#E7F9EC";
  roundRect(ctx, width / 2 - 190, 92, 380, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#1E873C";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SCAN TO ORDER & PAY", width / 2, 126);

  // Brand name & outlet
  ctx.fillStyle = "#16212E";
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.fillText(opts.brandName, width / 2, 210);

  ctx.fillStyle = "#5A6B62";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(opts.outletName, width / 2, 250);

  // QR Frame
  const qrBoxSize = 540;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = 295;
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, qrBoxX - 24, qrBoxY - 24, qrBoxSize + 48, qrBoxSize + 48, 32);
  ctx.fill();
  ctx.strokeStyle = "#2E9240";
  ctx.lineWidth = 6;
  ctx.stroke();

  // Draw QR modules with quiet zone
  const quiet = 2;
  const cellSize = qrBoxSize / (n + quiet * 2);
  ctx.fillStyle = "#16212E";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        const x = qrBoxX + (c + quiet) * cellSize;
        const y = qrBoxY + (r + quiet) * cellSize;
        ctx.fillRect(x, y, Math.ceil(cellSize), Math.ceil(cellSize));
      }
    }
  }

  // Table Number Badge
  ctx.fillStyle = "#2E9240";
  roundRect(ctx, width / 2 - 170, 895, 340, 84, 42);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 40px system-ui, -apple-system, sans-serif";
  ctx.fillText(`TABLE ${opts.tableNumber}`, width / 2, 951);

  // Section + Instructions
  ctx.fillStyle = "#4A5C52";
  ctx.font = "700 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${opts.section} · Instant Digital Menu`, width / 2, 1025);

  ctx.fillStyle = "#7C8E84";
  ctx.font = "600 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("Point your phone camera at the QR code · No app download needed", width / 2, 1072);

  // Download PNG
  const link = document.createElement("a");
  link.download = `${opts.brandName.replace(/\s+/g, "-")}-Table-${opts.tableNumber}-QR.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
