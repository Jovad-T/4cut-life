import {
  FaceLandmarker,
  FilesetResolver,
  type FaceLandmarkerResult,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import type { FaceAnchor, FacePoint } from '../types/booth';

const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let filesetPromise: Promise<Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>> | null = null;
let videoLandmarkerPromise: Promise<FaceLandmarker> | null = null;
let imageLandmarkerPromise: Promise<FaceLandmarker> | null = null;

function getFileset() {
  if (!filesetPromise) {
    filesetPromise = FilesetResolver.forVisionTasks(WASM_CDN);
  }
  return filesetPromise;
}

async function createLandmarker(runningMode: 'VIDEO' | 'IMAGE'): Promise<FaceLandmarker> {
  const vision = await getFileset();
  const baseOptions = {
    modelAssetPath: MODEL_URL,
  };

  try {
    return await FaceLandmarker.createFromOptions(vision, {
      baseOptions: { ...baseOptions, delegate: 'GPU' },
      runningMode,
      numFaces: 5,
      minFaceDetectionConfidence: 0.45,
      minFacePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });
  } catch (gpuErr) {
    console.warn(`FaceLandmarker GPU init failed (${runningMode}), falling back to CPU:`, gpuErr);
    return await FaceLandmarker.createFromOptions(vision, {
      baseOptions: { ...baseOptions, delegate: 'CPU' },
      runningMode,
      numFaces: 5,
      minFaceDetectionConfidence: 0.45,
      minFacePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });
  }
}

export function getVideoFaceLandmarker(): Promise<FaceLandmarker> {
  if (!videoLandmarkerPromise) {
    videoLandmarkerPromise = createLandmarker('VIDEO').catch((err) => {
      videoLandmarkerPromise = null;
      throw err;
    });
  }
  return videoLandmarkerPromise;
}

export function getImageFaceLandmarker(): Promise<FaceLandmarker> {
  if (!imageLandmarkerPromise) {
    imageLandmarkerPromise = createLandmarker('IMAGE').catch((err) => {
      imageLandmarkerPromise = null;
      throw err;
    });
  }
  return imageLandmarkerPromise;
}

function avgPoint(landmarks: NormalizedLandmark[], indices: number[]): FacePoint {
  let x = 0;
  let y = 0;
  let count = 0;
  for (const idx of indices) {
    const pt = landmarks[idx];
    if (pt) {
      x += pt.x;
      y += pt.y;
      count += 1;
    }
  }
  if (!count) return { x: 0.5, y: 0.5 };
  return { x: x / count, y: y / count };
}

export function extractFaceAnchors(
  result: FaceLandmarkerResult,
  sourceWidth: number,
  sourceHeight: number
): FaceAnchor[] {
  if (!result?.faceLandmarks?.length) return [];
  const aspect = sourceHeight / Math.max(1, sourceWidth);

  return result.faceLandmarks.map((lm) => {
    const nose = avgPoint(lm, [1, 4]);
    const eyeA = avgPoint(lm, [33, 133, 159, 145]);
    const eyeB = avgPoint(lm, [362, 263, 386, 374]);
    // Ensure leftEye is visually on the left (smaller x) regardless of mirroring
    const leftEye = eyeA.x <= eyeB.x ? eyeA : eyeB;
    const rightEye = eyeA.x <= eyeB.x ? eyeB : eyeA;

    const eyeCenter: FacePoint = {
      x: (leftEye.x + rightEye.x) / 2,
      y: (leftEye.y + rightEye.y) / 2,
    };

    const forehead = avgPoint(lm, [10]);
    const chin = avgPoint(lm, [152]);
    const templeA = avgPoint(lm, [234, 127]);
    const templeB = avgPoint(lm, [454, 356]);
    const leftTemple = templeA.x <= templeB.x ? templeA : templeB;
    const rightTemple = templeA.x <= templeB.x ? templeB : templeA;

    const cheekA = avgPoint(lm, [50, 118, 205]);
    const cheekB = avgPoint(lm, [280, 347, 425]);
    const leftCheek = cheekA.x <= cheekB.x ? cheekA : cheekB;
    const rightCheek = cheekA.x <= cheekB.x ? cheekB : cheekA;

    const mouthCenter = avgPoint(lm, [13, 14]);

    const dxEye = rightEye.x - leftEye.x;
    const dyEye = (rightEye.y - leftEye.y) * aspect;
    const eyeDist = Math.hypot(dxEye, dyEye);
    const roll = Math.atan2(dyEye, dxEye);

    const dxFace = rightTemple.x - leftTemple.x;
    const dyFace = (rightTemple.y - leftTemple.y) * aspect;
    const faceWidth = Math.max(Math.hypot(dxFace, dyFace), eyeDist * 2.15);

    return {
      nose,
      leftEye,
      rightEye,
      eyeCenter,
      forehead,
      chin,
      leftTemple,
      rightTemple,
      leftCheek,
      rightCheek,
      mouthCenter,
      faceWidth,
      eyeDist,
      roll,
    };
  });
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPoint(a: FacePoint, b: FacePoint, t: number): FacePoint {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

/**
 * Smoothly blends newly detected face anchors with previous frame anchors
 * so live AR stickers follow faces smoothly without jitter.
 */
export function smoothFaceAnchors(
  prev: FaceAnchor[],
  next: FaceAnchor[],
  alpha = 0.52
): FaceAnchor[] {
  if (!prev.length || !next.length) return next;

  return next.map((curr) => {
    let bestMatch: FaceAnchor | null = null;
    let bestDist = 0.14;

    for (const p of prev) {
      const d = Math.hypot(p.eyeCenter.x - curr.eyeCenter.x, p.eyeCenter.y - curr.eyeCenter.y);
      if (d < bestDist) {
        bestDist = d;
        bestMatch = p;
      }
    }

    if (!bestMatch) return curr;

    return {
      nose: lerpPoint(bestMatch.nose, curr.nose, alpha),
      leftEye: lerpPoint(bestMatch.leftEye, curr.leftEye, alpha),
      rightEye: lerpPoint(bestMatch.rightEye, curr.rightEye, alpha),
      eyeCenter: lerpPoint(bestMatch.eyeCenter, curr.eyeCenter, alpha),
      forehead: lerpPoint(bestMatch.forehead, curr.forehead, alpha),
      chin: lerpPoint(bestMatch.chin, curr.chin, alpha),
      leftTemple: lerpPoint(bestMatch.leftTemple, curr.leftTemple, alpha),
      rightTemple: lerpPoint(bestMatch.rightTemple, curr.rightTemple, alpha),
      leftCheek: lerpPoint(bestMatch.leftCheek, curr.leftCheek, alpha),
      rightCheek: lerpPoint(bestMatch.rightCheek, curr.rightCheek, alpha),
      mouthCenter: lerpPoint(bestMatch.mouthCenter, curr.mouthCenter, alpha),
      faceWidth: lerp(bestMatch.faceWidth, curr.faceWidth, alpha),
      eyeDist: lerp(bestMatch.eyeDist, curr.eyeDist, alpha),
      roll: lerp(bestMatch.roll, curr.roll, alpha),
    };
  });
}

let lastVideoTimestamp = -1;

export async function detectFacesInLiveCanvas(
  canvas: HTMLCanvasElement,
  timestampMs: number
): Promise<FaceAnchor[]> {
  const landmarker = await getVideoFaceLandmarker();
  const safeTs = Math.max(Math.round(timestampMs), lastVideoTimestamp + 1);
  lastVideoTimestamp = safeTs;
  const result = landmarker.detectForVideo(canvas, safeTs);
  return extractFaceAnchors(result, canvas.width, canvas.height);
}

const imageFaceCache = new Map<string, FaceAnchor[]>();

export async function detectFacesInPhotoUrl(
  photoUrl: string,
  imgEl: HTMLImageElement
): Promise<FaceAnchor[]> {
  const cached = imageFaceCache.get(photoUrl);
  if (cached) return cached;

  const landmarker = await getImageFaceLandmarker();
  const result = landmarker.detect(imgEl);
  const w = imgEl.naturalWidth || imgEl.width || 640;
  const h = imgEl.naturalHeight || imgEl.height || 480;
  const anchors = extractFaceAnchors(result, w, h);
  imageFaceCache.set(photoUrl, anchors);
  return anchors;
}

/**
 * Generates a realistic moving synthetic face anchor for Demo Studio Mode
 * so users without a physical webcam can also preview live AR Rudolph/Santa/glasses tracking!
 */
export function createDemoFaceAnchor(width: number, height: number, timeMs: number): FaceAnchor {
  const t = timeMs / 1000;
  const cx = (width / 2 + Math.sin(t * 2.2) * 18) / width;
  const cy = (height / 2 + Math.cos(t * 3.1) * 10) / height;
  const r = (Math.min(width, height) * 0.22) / width;
  const ry = (Math.min(width, height) * 0.22) / height;
  const roll = Math.sin(t * 2.5) * 0.08;

  return {
    nose: { x: cx, y: cy + ry * 0.08 },
    leftEye: { x: cx - r * 0.34, y: cy - ry * 0.16 },
    rightEye: { x: cx + r * 0.34, y: cy - ry * 0.16 },
    eyeCenter: { x: cx, y: cy - ry * 0.16 },
    forehead: { x: cx, y: cy - ry * 0.85 },
    chin: { x: cx, y: cy + ry * 0.86 },
    leftTemple: { x: cx - r * 0.92, y: cy - ry * 0.12 },
    rightTemple: { x: cx + r * 0.92, y: cy - ry * 0.12 },
    leftCheek: { x: cx - r * 0.56, y: cy + ry * 0.18 },
    rightCheek: { x: cx + r * 0.56, y: cy + ry * 0.18 },
    mouthCenter: { x: cx, y: cy + ry * 0.42 },
    faceWidth: r * 1.85,
    eyeDist: r * 0.68,
    roll,
  };
}
