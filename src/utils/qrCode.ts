/**
 * Standalone offline QR Code Matrix & SVG Generator for UPI and Table QRs.
 * Supports Byte Mode, ISO/IEC 18004 compliant QR generator.
 */

// GF(256) arithmetic for Reed-Solomon error correction
const EXP_TABLE = new Uint8Array(512);
const LOG_TABLE = new Uint8Array(256);

(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = x;
    EXP_TABLE[i + 255] = x;
    LOG_TABLE[x] = i;
    x <<= 1;
    if (x & 256) {
      x ^= 0x11d; // 285 primitive polynomial
    }
  }
})();

function gfMul(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = EXP_TABLE[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= gfMul(poly[j], factor);
      next[j + 1] ^= poly[j];
    }
    poly = next;
  }
  return poly;
}

function rsCalculateEcc(data: Uint8Array, eccLen: number): Uint8Array {
  const gen = rsGeneratorPoly(eccLen);
  const remainder = new Uint8Array(eccLen);

  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ remainder[0];
    remainder.copyWithin(0, 1);
    remainder[eccLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < eccLen; j++) {
        remainder[j] ^= gfMul(gen[j], factor);
      }
    }
  }

  return remainder;
}

// Table of QR specifications for Level M (approx 15% recovery)
// Versions 2 through 7 (supports strings from 30 up to 154 bytes)
interface QrVersionSpec {
  version: number;
  size: number;
  totalCodewords: number;
  dataCodewords: number;
  eccCodewordsPerBlock: number;
  numBlocksGroup1: number;
  dataCodewordsGroup1: number;
  numBlocksGroup2: number;
  dataCodewordsGroup2: number;
  alignments: number[];
}

const QR_SPECS: QrVersionSpec[] = [
  {
    version: 2,
    size: 25,
    totalCodewords: 44,
    dataCodewords: 28,
    eccCodewordsPerBlock: 16,
    numBlocksGroup1: 1,
    dataCodewordsGroup1: 28,
    numBlocksGroup2: 0,
    dataCodewordsGroup2: 0,
    alignments: [6, 18],
  },
  {
    version: 3,
    size: 29,
    totalCodewords: 70,
    dataCodewords: 44,
    eccCodewordsPerBlock: 26,
    numBlocksGroup1: 1,
    dataCodewordsGroup1: 44,
    numBlocksGroup2: 0,
    dataCodewordsGroup2: 0,
    alignments: [6, 22],
  },
  {
    version: 4,
    size: 33,
    totalCodewords: 100,
    dataCodewords: 64,
    eccCodewordsPerBlock: 18,
    numBlocksGroup1: 2,
    dataCodewordsGroup1: 32,
    numBlocksGroup2: 0,
    dataCodewordsGroup2: 0,
    alignments: [6, 26],
  },
  {
    version: 5,
    size: 37,
    totalCodewords: 134,
    dataCodewords: 86,
    eccCodewordsPerBlock: 24,
    numBlocksGroup1: 2,
    dataCodewordsGroup1: 43,
    numBlocksGroup2: 0,
    dataCodewordsGroup2: 0,
    alignments: [6, 30],
  },
  {
    version: 6,
    size: 41,
    totalCodewords: 172,
    dataCodewords: 108,
    eccCodewordsPerBlock: 16,
    numBlocksGroup1: 4,
    dataCodewordsGroup1: 27,
    numBlocksGroup2: 0,
    dataCodewordsGroup2: 0,
    alignments: [6, 34],
  },
  {
    version: 7,
    size: 45,
    totalCodewords: 196,
    dataCodewords: 124,
    eccCodewordsPerBlock: 18,
    numBlocksGroup1: 2,
    dataCodewordsGroup1: 31,
    numBlocksGroup2: 2,
    dataCodewordsGroup2: 32,
    alignments: [6, 22, 38],
  },
  {
    version: 8,
    size: 49,
    totalCodewords: 242,
    dataCodewords: 154,
    eccCodewordsPerBlock: 22,
    numBlocksGroup1: 2,
    dataCodewordsGroup1: 38,
    numBlocksGroup2: 2,
    dataCodewordsGroup2: 39,
    alignments: [6, 24, 42],
  },
];

class BitBuffer {
  private buffer: number[] = [];
  private length: number = 0;

  put(num: number, length: number) {
    for (let i = 0; i < length; i++) {
      this.putBit(((num >>> (length - i - 1)) & 1) === 1);
    }
  }

  putBit(bit: boolean) {
    const bufIndex = Math.floor(this.length / 8);
    if (this.buffer.length <= bufIndex) {
      this.buffer.push(0);
    }
    if (bit) {
      this.buffer[bufIndex] |= 0x80 >>> (this.length % 8);
    }
    this.length++;
  }

  getBytes(): Uint8Array {
    return new Uint8Array(this.buffer);
  }

  get bitLength(): number {
    return this.length;
  }
}

export function encodeQrData(text: string): { matrix: boolean[][]; size: number } {
  const textBytes = new TextEncoder().encode(text);

  // Pick appropriate version
  let spec = QR_SPECS.find((s) => s.dataCodewords >= textBytes.length + 3);
  if (!spec) {
    spec = QR_SPECS[QR_SPECS.length - 1];
  }

  const bb = new BitBuffer();
  // 1. Byte mode indicator: 0100
  bb.put(0x4, 4);

  // 2. Character count (8 bits for versions 1-9 in byte mode)
  bb.put(textBytes.length, 8);

  // 3. Data payload
  for (let i = 0; i < textBytes.length; i++) {
    bb.put(textBytes[i], 8);
  }

  // 4. Terminator (up to 4 zeroes)
  const remainingBits = spec.dataCodewords * 8 - bb.bitLength;
  const termLen = Math.min(4, Math.max(0, remainingBits));
  bb.put(0, termLen);

  // 5. Pad to multiple of 8
  const padBits = (8 - (bb.bitLength % 8)) % 8;
  bb.put(0, padBits);

  // 6. Fill with pad bytes (0xEC, 0x11)
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bb.bitLength < spec.dataCodewords * 8) {
    bb.put(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  const dataBytes = bb.getBytes();

  // Split into blocks and compute Reed-Solomon ECC
  const totalBlocks = spec.numBlocksGroup1 + spec.numBlocksGroup2;
  const dataBlocks: Uint8Array[] = [];
  const eccBlocks: Uint8Array[] = [];

  let dataOffset = 0;
  for (let b = 0; b < spec.numBlocksGroup1; b++) {
    const blk = dataBytes.slice(dataOffset, dataOffset + spec.dataCodewordsGroup1);
    dataBlocks.push(blk);
    eccBlocks.push(rsCalculateEcc(blk, spec.eccCodewordsPerBlock));
    dataOffset += spec.dataCodewordsGroup1;
  }
  for (let b = 0; b < spec.numBlocksGroup2; b++) {
    const blk = dataBytes.slice(dataOffset, dataOffset + spec.dataCodewordsGroup2);
    dataBlocks.push(blk);
    eccBlocks.push(rsCalculateEcc(blk, spec.eccCodewordsPerBlock));
    dataOffset += spec.dataCodewordsGroup2;
  }

  // Interleave data codewords
  const interleaved: number[] = [];
  const maxDataLen = Math.max(spec.dataCodewordsGroup1, spec.dataCodewordsGroup2);
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < totalBlocks; b++) {
      if (i < dataBlocks[b].length) {
        interleaved.push(dataBlocks[b][i]);
      }
    }
  }

  // Interleave ECC codewords
  for (let i = 0; i < spec.eccCodewordsPerBlock; i++) {
    for (let b = 0; b < totalBlocks; b++) {
      interleaved.push(eccBlocks[b][i]);
    }
  }

  // Create matrix
  const size = spec.size;
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setModule = (r: number, c: number, val: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      matrix[r][c] = val;
      isFunction[r][c] = true;
    }
  };

  // Place Finder Patterns (7x7) + Separators
  const placeFinder = (startRow: number, startCol: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const row = startRow + r;
        const col = startCol + c;
        if (row < 0 || row >= size || col < 0 || col >= size) continue;
        if (
          (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
          (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          setModule(row, col, true);
        } else {
          setModule(row, col, false);
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunction[6][i]) setModule(6, i, i % 2 === 0);
    if (!isFunction[i][6]) setModule(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  for (let i = 0; i < spec.alignments.length; i++) {
    for (let j = 0; j < spec.alignments.length; j++) {
      const row = spec.alignments[i];
      const col = spec.alignments[j];
      // Skip if overlaps finder
      if (
        (row === 6 && col === 6) ||
        (row === 6 && col === spec.alignments[spec.alignments.length - 1] && spec.alignments.length > 2)
      ) {
        continue;
      }
      if (isFunction[row][col]) continue;

      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          if (
            r === -2 ||
            r === 2 ||
            c === -2 ||
            c === 2 ||
            (r === 0 && c === 0)
          ) {
            setModule(row + r, col + c, true);
          } else {
            setModule(row + r, col + c, false);
          }
        }
      }
    }
  }

  // Dark module
  setModule(size - 8, 8, true);

  // Reserve format information areas
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFunction[8][i] = true;
      isFunction[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunction[8][size - 1 - i] = true;
    isFunction[size - 1 - i][8] = true;
  }

  // Convert interleaved data into bit array
  const dataBits: boolean[] = [];
  for (const byte of interleaved) {
    for (let bit = 7; bit >= 0; bit--) {
      dataBits.push(((byte >>> bit) & 1) === 1);
    }
  }

  // Place data bits in 2-column zig-zag
  let bitIndex = 0;
  let upward = true;

  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--; // Skip timing column 6

    for (let i = 0; i < size; i++) {
      const row = upward ? size - 1 - i : i;

      for (let c = 0; c < 2; c++) {
        const currentCol = col - c;
        if (!isFunction[row][currentCol]) {
          let bit = false;
          if (bitIndex < dataBits.length) {
            bit = dataBits[bitIndex++];
          }
          // Apply standard Mask 0: (row + col) % 2 == 0
          const mask = (row + currentCol) % 2 === 0;
          matrix[row][currentCol] = bit !== mask;
        }
      }
    }
    upward = !upward;
  }

  // Format info for EC Level M (00) and Mask 0 (000)
  // Format string: 101010000010010 (BCH 15,5 encoded with mask 0x5412)
  const formatBits = [
    true, false, true, false, true, false, false, false,
    false, false, true, false, false, true, false
  ];

  for (let i = 0; i < 6; i++) matrix[8][i] = formatBits[i];
  matrix[8][7] = formatBits[6];
  matrix[8][8] = formatBits[7];
  matrix[7][8] = formatBits[8];
  for (let i = 9; i < 15; i++) matrix[14 - i][8] = formatBits[i];

  for (let i = 0; i < 7; i++) matrix[size - 1 - i][8] = formatBits[i];
  for (let i = 7; i < 15; i++) matrix[8][size - 15 + i] = formatBits[i];

  return { matrix, size };
}

/**
 * Builds standard National Payments Corporation of India (NPCI) UPI Intent URI
 */
export function buildUpiPaymentUri(params: {
  vpa: string;
  payeeName: string;
  amount: number;
  transactionNote?: string;
  transactionRef?: string;
}): string {
  const cleanVpa = params.vpa.trim();
  const cleanPayee = params.payeeName.trim();
  const cleanAmount = params.amount > 0 ? params.amount.toFixed(2) : '1.00';
  const note = params.transactionNote
    ? encodeURIComponent(params.transactionNote)
    : 'LoungeTableBill';
  const tr = params.transactionRef
    ? `&tr=${encodeURIComponent(params.transactionRef)}`
    : '';

  return `upi://pay?pa=${cleanVpa}&pn=${encodeURIComponent(cleanPayee)}&am=${cleanAmount}&cu=INR&tn=${note}${tr}`;
}

/**
 * Returns a primary QR service image URL for crisp CDN rendering
 */
export function getUpiQrImageUrl(upiUri: string, size = 300): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=12&data=${encodeURIComponent(
    upiUri
  )}`;
}

