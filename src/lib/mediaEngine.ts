import type {
  CapturedShot,
  DecorationState,
  FaceAnchor,
  FaceArMaskId,
  FrameLayoutDef,
  FrameTheme,
  TimelapseFrame,
} from '../types/booth';
import { getFilterById, getLayoutById, getThemeById } from './frames';
import {
  drawBrandFooter,
  drawThemeBackgroundLayer,
  drawThemeForegroundLayer,
} from './frameArtwork';
import {
  drawFilteredSlotFallback,
  supportsNativeCanvasFilter,
} from './canvasFilter';
import { detectFacesInPhotoUrl } from './faceAr';
import { drawFaceArMasks } from './faceArMasks';

export interface VideoFormatInfo {
  mimeType: string;
  extension: string;
}

export function getPreferredVideoFormat(): VideoFormatInfo {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', extension: '.webm' };
  }

  const candidates: VideoFormatInfo[] = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: '.mp4' },
    { mimeType: 'video/mp4', extension: '.mp4' },
    { mimeType: 'video/webm;codecs=vp9', extension: '.webm' },
    { mimeType: 'video/webm;codecs=vp8', extension: '.webm' },
    { mimeType: 'video/webm', extension: '.webm' },
  ];

  for (const item of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(item.mimeType)) {
        return item;
      }
    } catch {
      // ignore unsupported check
    }
  }

  return { mimeType: '', extension: '.webm' };
}

export function formatTodayLabel(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverSource(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1,
  filterId: DecorationState['filterId'] = 'none',
  cssFilter = 'none',
  faceArMaskId: FaceArMaskId = 'none',
  slotFaces?: FaceAnchor[]
) {
  const sw =
    source instanceof HTMLVideoElement
      ? source.videoWidth || 640
      : source instanceof HTMLImageElement
        ? source.naturalWidth || source.width
        : source.width;
  const sh =
    source instanceof HTMLVideoElement
      ? source.videoHeight || 480
      : source instanceof HTMLImageElement
        ? source.naturalHeight || source.height
        : source.height;

  if (!sw || !sh) return;

  const targetRatio = dw / dh;
  const sourceRatio = sw / sh;

  let cropW = sw;
  let cropH = sh;
  let sx = 0;
  let sy = 0;

  if (sourceRatio > targetRatio) {
    cropW = sh * targetRatio;
    sx = (sw - cropW) / 2;
  } else {
    cropH = sw / targetRatio;
    sy = (sh - cropH) / 2;
  }

  if (zoom > 1) {
    const zoomedW = cropW / zoom;
    const zoomedH = cropH / zoom;
    sx += (cropW - zoomedW) / 2;
    sy += (cropH - zoomedH) / 2;
    cropW = zoomedW;
    cropH = zoomedH;
  }

  if (filterId !== 'none') {
    if (supportsNativeCanvasFilter() && cssFilter !== 'none') {
      ctx.filter = cssFilter;
      ctx.drawImage(source, sx, sy, cropW, cropH, dx, dy, dw, dh);
      ctx.filter = 'none';
    } else {
      drawFilteredSlotFallback(ctx, source, sx, sy, cropW, cropH, dx, dy, dw, dh, filterId);
    }
  } else {
    ctx.drawImage(source, sx, sy, cropW, cropH, dx, dy, dw, dh);
  }

  // Draw AI-detected Face AR stickers mapped cleanly through the exact cover-crop transform!
  if (faceArMaskId !== 'none' && slotFaces && slotFaces.length > 0) {
    drawFaceArMasks(ctx, slotFaces, faceArMaskId, {
      mapPoint: (nx, ny) => ({
        x: dx + ((nx * sw - sx) / cropW) * dw,
        y: dy + ((ny * sh - sy) / cropH) * dh,
      }),
      scaleWidth: (normW) => ((normW * sw) / cropW) * dw,
    });
  }
}

export function drawFrameBackground(
  ctx: CanvasRenderingContext2D,
  theme: FrameTheme,
  width: number,
  height: number
) {
  drawThemeBackgroundLayer(ctx, theme, width, height);
}

export function drawFrameComposition(
  ctx: CanvasRenderingContext2D,
  layout: FrameLayoutDef,
  theme: FrameTheme,
  decoration: DecorationState,
  sources: Array<HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | null>,
  scale = 1,
  zoomFactors?: number[],
  customLogoImage?: HTMLImageElement | null,
  slotFaces?: Array<FaceAnchor[] | undefined>
) {
  const width = Math.round(layout.width * scale);
  const height = Math.round(layout.height * scale);
  const filterDef = getFilterById(decoration.filterId);

  drawThemeBackgroundLayer(ctx, theme, width, height);

  // Draw the 4 photo / video slots
  layout.slots.forEach((slot, idx) => {
    const x = slot.x * scale;
    const y = slot.y * scale;
    const w = slot.w * scale;
    const h = slot.h * scale;
    const r = slot.radius * scale;

    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = '#18181f';
    ctx.fill();
    ctx.clip();

    const src = sources[idx];
    if (src) {
      drawCoverSource(
        ctx,
        src,
        x,
        y,
        w,
        h,
        zoomFactors?.[idx] ?? 1,
        decoration.filterId,
        filterDef.cssFilter,
        decoration.faceArMaskId,
        slotFaces?.[idx]
      );
    }
    ctx.restore();

    if (theme.slotBorderColor) {
      ctx.save();
      drawRoundedRectPath(ctx, x, y, w, h, r);
      ctx.strokeStyle = theme.slotBorderColor;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.stroke();
      ctx.restore();
    }
  });

  // Character / Festival foreground corner artwork
  drawThemeForegroundLayer(ctx, layout, theme, scale);

  // Brand Logo, Caption & Date footer
  drawBrandFooter(
    ctx,
    layout,
    theme,
    decoration,
    formatTodayLabel(),
    scale,
    customLogoImage
  );

  // Stickers overlay
  for (const sticker of decoration.stickers) {
    ctx.save();
    const sx = sticker.x * width;
    const sy = sticker.y * height;
    ctx.translate(sx, sy);
    ctx.rotate((sticker.rotation * Math.PI) / 180);

    const isTextBadge = sticker.content === '2026';
    const baseSize = (layout.id === 'strip-1x4' ? 68 : 94) * scale * sticker.scale;
    if (isTextBadge) {
      ctx.font = `900 ${Math.round(baseSize * 0.55)}px "Outfit", sans-serif`;
      const textWidth = ctx.measureText(sticker.content).width;
      const padX = baseSize * 0.25;
      const boxW = textWidth + padX * 2;
      const boxH = baseSize * 0.72;
      drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, boxH / 2);
      ctx.fillStyle = '#ff4d8d';
      ctx.fill();
      ctx.lineWidth = Math.max(2, 4 * scale);
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sticker.content, 0, 1);
    } else {
      ctx.font = `${Math.round(baseSize)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sticker.content, 0, 0);
    }
    ctx.restore();
  }
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

export async function renderFourCutPhotoBlob(
  selectedShots: CapturedShot[],
  decoration: DecorationState
): Promise<Blob> {
  const layout = getLayoutById(decoration.layoutId);
  const theme = getThemeById(decoration.themeId);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 컨텍스트를 초기화할 수 없습니다.');

  const images = await Promise.all(
    selectedShots.slice(0, 4).map((shot) => loadImage(shot.photoDataUrl))
  );
  const customLogoImg =
    decoration.brandLogoId === 'custom-image' && decoration.customLogoDataUrl
      ? await loadImage(decoration.customLogoDataUrl).catch(() => null)
      : null;

  let slotFaces: Array<FaceAnchor[] | undefined> | undefined;
  if (decoration.faceArMaskId !== 'none') {
    slotFaces = await Promise.all(
      selectedShots.slice(0, 4).map((shot, idx) =>
        detectFacesInPhotoUrl(shot.photoDataUrl, images[idx]).catch(() => [])
      )
    );
  }

  drawFrameComposition(ctx, layout, theme, decoration, images, 1, undefined, customLogoImg, slotFaces);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('4컷 이미지 생성에 실패했습니다.'));
      },
      'image/jpeg',
      0.91
    );
  });
}

async function prepareClipVideo(url: string): Promise<HTMLVideoElement | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    const timeout = window.setTimeout(() => resolve(null), 2500);
    video.onloadeddata = () => {
      window.clearTimeout(timeout);
      video.play().catch(() => {});
      resolve(video);
    };
    video.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };
    video.load();
  });
}

/**
 * Generates the Animated 4-Cut Frame Video ("움직이는 4컷 영상")
 * where all 4 selected live clips play simultaneously inside the decorated frame.
 */
export async function renderAnimatedFourCutVideoBlob(
  selectedShots: CapturedShot[],
  decoration: DecorationState,
  onProgress?: (ratio: number) => void
): Promise<{ blob: Blob; extension: string } | null> {
  if (typeof MediaRecorder === 'undefined') return null;

  const layout = getLayoutById(decoration.layoutId);
  const theme = getThemeById(decoration.themeId);
  const scale = layout.videoScale;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(layout.width * scale);
  canvas.height = Math.round(layout.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fallbackImages = await Promise.all(
    selectedShots.slice(0, 4).map((shot) => loadImage(shot.photoDataUrl))
  );
  const customLogoImg =
    decoration.brandLogoId === 'custom-image' && decoration.customLogoDataUrl
      ? await loadImage(decoration.customLogoDataUrl).catch(() => null)
      : null;

  let slotFaces: Array<FaceAnchor[] | undefined> | undefined;
  if (decoration.faceArMaskId !== 'none') {
    slotFaces = await Promise.all(
      selectedShots.slice(0, 4).map((shot, idx) =>
        detectFacesInPhotoUrl(shot.photoDataUrl, fallbackImages[idx]).catch(() => [])
      )
    );
  }

  const videos = await Promise.all(
    selectedShots.slice(0, 4).map((shot) =>
      shot.clipUrl ? prepareClipVideo(shot.clipUrl) : Promise.resolve(null)
    )
  );

  // Sync start all videos
  for (const v of videos) {
    if (v) {
      try {
        v.currentTime = 0;
        await v.play();
      } catch {
        // ignore autoplay restrictions since video is muted
      }
    }
  }

  const format = getPreferredVideoFormat();
  const stream = canvas.captureStream(20);
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(
    stream,
    format.mimeType ? { mimeType: format.mimeType, videoBitsPerSecond: 1_300_000 } : undefined
  );

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const durationMs = 3000;

  return new Promise((resolve) => {
    recorder.onstop = () => {
      for (const v of videos) {
        if (v) {
          v.pause();
          v.src = '';
        }
      }
      stream.getTracks().forEach((t) => t.stop());
      if (chunks.length === 0) {
        resolve(null);
      } else {
        resolve({
          blob: new Blob(chunks, { type: recorder.mimeType || format.mimeType || 'video/webm' }),
          extension: format.extension,
        });
      }
    };

    recorder.start(120);
    const startTime = performance.now();

    const drawTick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      onProgress?.(progress);

      const sources = fallbackImages.map((img, i) => {
        const v = videos[i];
        if (v && v.readyState >= 2 && v.videoWidth > 0) return v;
        return img;
      });

      // Subtle motion for any fallback still slot
      const zooms = fallbackImages.map((_, i) => {
        const v = videos[i];
        if (v && v.readyState >= 2 && v.videoWidth > 0) return 1;
        return 1 + Math.sin(progress * Math.PI) * 0.07;
      });

      drawFrameComposition(ctx, layout, theme, decoration, sources, scale, zooms, customLogoImg, slotFaces);

      if (elapsed < durationMs) {
        requestAnimationFrame(drawTick);
      } else {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
    };

    requestAnimationFrame(drawTick);
  });
}

/**
 * Generates the Full Making Timelapse Video ("전체 촬영 메이킹 타임랩스")
 * by stitching captured snapshots at high frame rate with a retro camcorder HUD.
 */
export async function renderTimelapseVideoBlob(
  frames: TimelapseFrame[],
  onProgress?: (ratio: number) => void
): Promise<{ blob: Blob; extension: string } | null> {
  if (typeof MediaRecorder === 'undefined' || frames.length < 2) return null;

  const width = 640;
  const height = 480;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Limit to ~96 evenly sampled frames so file stays light (~0.5MB) and fast to encode
  const maxFrames = 96;
  const sampled: TimelapseFrame[] = [];
  if (frames.length <= maxFrames) {
    sampled.push(...frames);
  } else {
    const step = frames.length / maxFrames;
    for (let i = 0; i < maxFrames; i++) {
      sampled.push(frames[Math.floor(i * step)]);
    }
  }

  const bitmaps: Array<{ img: HTMLImageElement; frame: TimelapseFrame; objectUrl: string }> = [];
  for (const frame of sampled) {
    const objectUrl = URL.createObjectURL(frame.blob);
    try {
      const img = await loadImage(objectUrl);
      bitmaps.push({ img, frame, objectUrl });
    } catch {
      URL.revokeObjectURL(objectUrl);
    }
  }

  if (bitmaps.length < 2) {
    bitmaps.forEach((b) => URL.revokeObjectURL(b.objectUrl));
    return null;
  }

  const format = getPreferredVideoFormat();
  const stream = canvas.captureStream(20);
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(
    stream,
    format.mimeType ? { mimeType: format.mimeType, videoBitsPerSecond: 1_000_000 } : undefined
  );

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  // ~45-75ms per frame => ~4.2s crisp lightweight timelapse
  const msPerFrame = Math.max(44, Math.min(75, Math.round(4200 / bitmaps.length)));

  return new Promise((resolve) => {
    recorder.onstop = () => {
      bitmaps.forEach((b) => URL.revokeObjectURL(b.objectUrl));
      stream.getTracks().forEach((t) => t.stop());
      if (chunks.length === 0) {
        resolve(null);
      } else {
        resolve({
          blob: new Blob(chunks, { type: recorder.mimeType || format.mimeType || 'video/webm' }),
          extension: format.extension,
        });
      }
    };

    recorder.start(120);
    let idx = 0;

    const renderNext = () => {
      if (idx >= bitmaps.length) {
        if (recorder.state !== 'inactive') recorder.stop();
        return;
      }

      const item = bitmaps[idx];
      ctx.fillStyle = '#09090d';
      ctx.fillRect(0, 0, width, height);
      drawCoverSource(ctx, item.img, 0, 0, width, height);

      // Subtle camcorder HUD overlay
      ctx.save();
      // Top gradient vignette
      const topGrad = ctx.createLinearGradient(0, 0, 0, 96);
      topGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
      topGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, width, 96);

      // REC pill
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      drawRoundedRectPath(ctx, 20, 18, 128, 34, 17);
      ctx.fill();
      ctx.fillStyle = idx % 8 < 5 ? '#ff3b5c' : '#ff8fa3';
      ctx.beginPath();
      ctx.arc(38, 35, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 15px "Outfit", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('MAKING REC', 52, 36);

      // Shot counter badge
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      drawRoundedRectPath(ctx, width - 144, 18, 124, 34, 17);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = '800 15px "Outfit", sans-serif';
      ctx.textAlign = 'right';
      const currentShotNum = Math.min(item.frame.shotIndex + 1, item.frame.totalShots);
      ctx.fillText(`SHOT ${String(currentShotNum).padStart(2, '0')}/${item.frame.totalShots}`, width - 34, 36);

      // Bottom brand watermark
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '800 15px "Outfit", sans-serif';
      ctx.fillText(`4CUT LIFE · ${formatTodayLabel()}`, 22, height - 22);
      ctx.restore();

      onProgress?.((idx + 1) / bitmaps.length);
      idx += 1;
      window.setTimeout(renderNext, msPerFrame);
    };

    renderNext();
  });
}

const DEMO_PALETTES = [
  ['#ff5f9e', '#6366f1'],
  ['#06b6d4', '#3b82f6'],
  ['#f59e0b', '#ef4444'],
  ['#10b981', '#0ea5e9'],
  ['#a855f7', '#ec4899'],
  ['#fb7185', '#f97316'],
];

const DEMO_POSES = [
  { emoji: '✌️', title: '브이 포즈!' },
  { emoji: '🫶', title: '손하트!' },
  { emoji: '😎', title: '시크 스웨그' },
  { emoji: '🥳', title: '파티 타임' },
  { emoji: '🤩', title: '반짝 눈빛' },
  { emoji: '😜', title: '윙크 찰칵' },
  { emoji: '🤗', title: '활짝 스마일' },
  { emoji: '🫰', title: 'K-하트' },
  { emoji: '🥰', title: '러블리 컷' },
  { emoji: '🎉', title: '피날레 포즈!' },
];

/**
 * Draws an animated virtual studio camera feed when physical webcam is unavailable
 * or when the user enables Demo Camera Mode.
 */
export function drawDemoCameraFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeMs: number,
  shotIndex: number,
  customPose?: { emoji: string; title: string } | null
) {
  const palette = DEMO_PALETTES[shotIndex % DEMO_PALETTES.length];
  const pose = customPose || DEMO_POSES[shotIndex % DEMO_POSES.length];
  const t = timeMs / 1000;

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, palette[0]);
  grad.addColorStop(1, palette[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Moving studio bokeh lights
  for (let i = 0; i < 8; i++) {
    const bx = ((Math.sin(t * 0.7 + i * 1.4) + 1) / 2) * width;
    const by = ((Math.cos(t * 0.55 + i * 1.9) + 1) / 2) * height;
    const r = 36 + (i % 3) * 28;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
  }

  // Animated cute avatar circle in the center
  const cx = width / 2 + Math.sin(t * 2.2) * 18;
  const cy = height / 2 + Math.cos(t * 3.1) * 10;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(t * 2.5) * 0.08);

  // Soft glow ring
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(width, height) * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, Math.min(width, height) * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fill();

  ctx.font = `${Math.round(Math.min(width, height) * 0.24)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pose.emoji, 0, 6);
  ctx.restore();

  // Floating studio caption
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  drawRoundedRectPath(ctx, width / 2 - 135, height - 74, 270, 44, 22);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DEMO STUDIO · ${pose.title}`, width / 2, height - 51);
  ctx.restore();
}
