import type { PhotoFilterId } from '../types/booth';

type ColorMatrix = [
  number, number, number, number, // R = m0*r + m1*g + m2*b + m3
  number, number, number, number, // G = m4*r + m5*g + m6*b + m7
  number, number, number, number, // B = m8*r + m9*g + m10*b + m11
];

const IDENTITY: ColorMatrix = [
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
];

function multiplyMatrix(a: ColorMatrix, b: ColorMatrix): ColorMatrix {
  return [
    a[0] * b[0] + a[1] * b[4] + a[2] * b[8],
    a[0] * b[1] + a[1] * b[5] + a[2] * b[9],
    a[0] * b[2] + a[1] * b[6] + a[2] * b[10],
    a[0] * b[3] + a[1] * b[7] + a[2] * b[11] + a[3],

    a[4] * b[0] + a[5] * b[4] + a[6] * b[8],
    a[4] * b[1] + a[5] * b[5] + a[6] * b[9],
    a[4] * b[2] + a[5] * b[6] + a[6] * b[10],
    a[4] * b[3] + a[5] * b[7] + a[6] * b[11] + a[7],

    a[8] * b[0] + a[9] * b[4] + a[10] * b[8],
    a[8] * b[1] + a[9] * b[5] + a[10] * b[9],
    a[8] * b[2] + a[9] * b[6] + a[10] * b[10],
    a[8] * b[3] + a[9] * b[7] + a[10] * b[11] + a[11],
  ];
}

function compose(...matrices: ColorMatrix[]): ColorMatrix {
  return matrices.reduce((acc, m) => multiplyMatrix(m, acc), IDENTITY);
}

function brightness(v: number): ColorMatrix {
  return [
    v, 0, 0, 0,
    0, v, 0, 0,
    0, 0, v, 0,
  ];
}

function contrast(v: number): ColorMatrix {
  const offset = 255 * 0.5 * (1 - v);
  return [
    v, 0, 0, offset,
    0, v, 0, offset,
    0, 0, v, offset,
  ];
}

function saturate(s: number): ColorMatrix {
  const r = 0.2126;
  const g = 0.7152;
  const b = 0.0722;
  const sr = (1 - s) * r;
  const sg = (1 - s) * g;
  const sb = (1 - s) * b;
  return [
    sr + s, sg, sb, 0,
    sr, sg + s, sb, 0,
    sr, sg, sb + s, 0,
  ];
}

function sepia(amount: number): ColorMatrix {
  const inv = 1 - amount;
  return [
    0.393 + 0.607 * inv, 0.769 - 0.769 * inv, 0.189 - 0.189 * inv, 0,
    0.349 - 0.349 * inv, 0.686 + 0.314 * inv, 0.168 - 0.168 * inv, 0,
    0.272 - 0.272 * inv, 0.534 - 0.534 * inv, 0.131 + 0.869 * inv, 0,
  ];
}

function hueRotate(deg: number): ColorMatrix {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [
    0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928, 0,
    0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283, 0,
    0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072, 0,
  ];
}

const FILTER_MATRICES: Record<PhotoFilterId, ColorMatrix> = {
  none: IDENTITY,
  soft: compose(brightness(1.11), contrast(0.92), saturate(1.08)),
  warm: compose(brightness(1.06), sepia(0.24), saturate(1.28)),
  vintage: compose(contrast(1.10), sepia(0.38), brightness(0.95), saturate(0.86)),
  mono: compose(saturate(0), contrast(1.20), brightness(1.04)),
  cool: compose(brightness(1.06), contrast(1.05), saturate(1.15), hueRotate(-14)),
  vivid: compose(contrast(1.16), saturate(1.42), brightness(1.03)),
};

let nativeCanvasFilterSupported: boolean | null = null;

/**
 * Runtime pixel test for real `ctx.filter` support.
 * iPadOS / iOS Safari silently ignores `ctx.filter`, so this test accurately detects it.
 */
export function supportsNativeCanvasFilter(): boolean {
  if (nativeCanvasFilterSupported !== null) return nativeCanvasFilterSupported;
  if (typeof document === 'undefined') return false;

  try {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    const ctx = c.getContext('2d');
    if (!ctx || !('filter' in ctx)) {
      nativeCanvasFilterSupported = false;
      return false;
    }
    ctx.filter = 'grayscale(1)';
    ctx.fillStyle = 'rgb(255, 0, 0)';
    ctx.fillRect(0, 0, 2, 2);
    const px = ctx.getImageData(0, 0, 1, 1).data;
    // If grayscale(1) actually worked, R and G will be nearly equal (~54); if ignored, R=255, G=0
    nativeCanvasFilterSupported = Math.abs(px[0] - px[1]) < 15;
  } catch {
    nativeCanvasFilterSupported = false;
  }
  return nativeCanvasFilterSupported;
}

let scratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(w: number, h: number): HTMLCanvasElement {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
  }
  if (scratchCanvas.width !== w) scratchCanvas.width = w;
  if (scratchCanvas.height !== h) scratchCanvas.height = h;
  return scratchCanvas;
}

/**
 * Applies the selected photo filter via fast 3x3 RGB color matrix on an offscreen
 * canvas, then blits to the target context. Works identically on iPadOS Safari,
 * iOS Safari, Android Chrome, and Desktop browsers.
 */
export function drawFilteredSlotFallback(
  targetCtx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  filterId: PhotoFilterId
) {
  const pw = Math.max(1, Math.round(dw));
  const ph = Math.max(1, Math.round(dh));
  const scratch = getScratchCanvas(pw, ph);
  const sCtx = scratch.getContext('2d', { willReadFrequently: true });
  if (!sCtx) {
    targetCtx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
    return;
  }

  sCtx.clearRect(0, 0, pw, ph);
  sCtx.drawImage(source, sx, sy, sw, sh, 0, 0, pw, ph);

  const m = FILTER_MATRICES[filterId];
  if (m && filterId !== 'none') {
    const imgData = sCtx.getImageData(0, 0, pw, ph);
    const data = imgData.data;
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3];
    const m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7];
    const m8 = m[8], m9 = m[9], m10 = m[10], m11 = m[11];

    for (let i = 0, len = data.length; i < len; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      data[i] = m0 * r + m1 * g + m2 * b + m3;
      data[i + 1] = m4 * r + m5 * g + m6 * b + m7;
      data[i + 2] = m8 * r + m9 * g + m10 * b + m11;
    }

    sCtx.putImageData(imgData, 0, 0);
  }

  targetCtx.drawImage(scratch, 0, 0, pw, ph, dx, dy, dw, dh);
}
