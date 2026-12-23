export type BoothStep = 'home' | 'capture' | 'select' | 'decorate' | 'share';

export type FrameLayoutId =
  | 'strip-1x4'
  | 'grid-2x2'
  | 'polaroid-2x2'
  | 'hero-1plus3'
  | 'wide-4x1'
  | 'zigzag-4cut'
  | 'diary-sidebar'
  | 'bubble-2x2';

export type PhotoFilterId = 'none' | 'soft' | 'warm' | 'vintage' | 'mono' | 'cool' | 'vivid';

export type FaceArMaskId =
  | 'none'
  | 'rudolph'
  | 'santa'
  | 'cat'
  | 'bunny'
  | 'kitty-ribbon'
  | 'heart-glasses'
  | 'hip-sunglasses'
  | 'minion-goggles'
  | 'crown';

export interface FacePoint {
  x: number; // 0..1 normalized to source image
  y: number; // 0..1 normalized to source image
}

export interface FaceAnchor {
  nose: FacePoint;
  leftEye: FacePoint;
  rightEye: FacePoint;
  eyeCenter: FacePoint;
  forehead: FacePoint;
  chin: FacePoint;
  leftTemple: FacePoint;
  rightTemple: FacePoint;
  leftCheek: FacePoint;
  rightCheek: FacePoint;
  mouthCenter: FacePoint;
  faceWidth: number; // normalized to source width
  eyeDist: number; // normalized to source width
  roll: number; // radians
}

export type FrameCategoryId = 'all' | 'character' | 'festival' | 'classic';

export type FramePatternType =
  | 'solid'
  | 'gradient'
  | 'film'
  | 'y2k'
  | 'checker'
  | 'dots'
  | 'hearts'
  | 'stars'
  | 'neon'
  | 'chiikawa'
  | 'kitty'
  | 'melody'
  | 'cinnamo'
  | 'kuromi'
  | 'minions'
  | 'fest-day'
  | 'fest-night'
  | 'fest-varsity'
  | 'fest-chalk';

export type BrandLogoId =
  | '4cut-classic'
  | 'life4cut-style'
  | 'photoism-style'
  | 'harufilm-style'
  | 'street-pop'
  | 'school-fest'
  | 'cute-cloud'
  | 'sweet-ribbon'
  | 'banana-pop'
  | 'custom-image'
  | 'none';

export type CustomLogoLayoutMode = 'emblem-text' | 'image-only';

export interface RegisteredBrandLogo {
  id: string;
  name: string;
  caption: string;
  imageUrl: string;
  layoutMode: CustomLogoLayoutMode;
  circleBadge: boolean;
  createdAt: string;
}

export interface BrandLogoPreset {
  id: BrandLogoId;
  name: string;
  subtitle: string;
  defaultCaption: string;
  badgeText: string;
  accentColor: string;
}

export interface CapturedShot {
  id: string;
  index: number;
  photoDataUrl: string;
  clipBlob: Blob | null;
  clipUrl: string | null;
  capturedAt: number;
}

export interface TimelapseFrame {
  blob: Blob;
  shotIndex: number;
  totalShots: number;
  timestamp: number;
}

export interface FrameSlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
}

export interface FrameLayoutDef {
  id: FrameLayoutId;
  name: string;
  subtitle: string;
  badge?: string;
  width: number;
  height: number;
  videoScale: number;
  slots: [FrameSlotRect, FrameSlotRect, FrameSlotRect, FrameSlotRect];
  captionY: number;
  dateY: number;
  footerX?: number;
  footerMaxWidth?: number;
  footerScale?: number;
}

export interface FrameTheme {
  id: string;
  name: string;
  badge: string;
  category: Exclude<FrameCategoryId, 'all'>;
  pattern: FramePatternType;
  bgPrimary: string;
  bgSecondary: string;
  accent: string;
  textColor: string;
  subTextColor: string;
  slotBorderColor?: string;
  recommendedBrandId?: BrandLogoId;
  recommendedCaption?: string;
}

export interface PhotoFilterDef {
  id: PhotoFilterId;
  name: string;
  cssFilter: string;
  previewGradient: string;
}

export interface PlacedSticker {
  id: string;
  content: string;
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  scale: number; // 0.5..2.2
  rotation: number; // degrees -45..45
}

export interface DecorationState {
  layoutId: FrameLayoutId;
  themeId: string;
  brandLogoId: BrandLogoId;
  customLogoId: string | null;
  customLogoDataUrl: string | null;
  customLogoLayoutMode: CustomLogoLayoutMode;
  customLogoCircleBadge: boolean;
  filterId: PhotoFilterId;
  faceArMaskId: FaceArMaskId;
  caption: string;
  showDate: boolean;
  stickers: PlacedSticker[];
}

export interface BoothSettings {
  totalShots: 8 | 10 | 12;
  countdownSeconds: 3 | 4 | 5 | 7;
  mirrorCamera: boolean;
  facingMode: 'user' | 'environment';
  useDemoCamera: boolean;
  soundEnabled: boolean;
  uiScale: 'auto' | 'compact' | 'normal' | 'large';
  customShareBaseUrl: string;
}

export interface ServerInfo {
  ok: boolean;
  port: number;
  storageProvider: string;
  lanInterfaces: Array<{ name: string; address: string; priority: number }>;
  recommendedShareBaseUrl: string;
  publicBaseUrlEnv: string | null;
}

export interface SavedFileInfo {
  filename: string;
  mimeType: string;
  size: number;
  url: string;
  downloadUrl: string;
}

export interface SessionManifest {
  sessionId: string;
  createdAt: string;
  expiresAt?: string;
  ttlMinutes?: number;
  storage: string;
  metadata: {
    caption?: string;
    frameName?: string;
    brandName?: string;
    layoutName?: string;
    filterName?: string;
    dateLabel?: string;
    totalShots?: number;
  };
  files: {
    photo?: SavedFileInfo;
    liveVideo?: SavedFileInfo;
    timelapseVideo?: SavedFileInfo;
  };
  sharePath?: string;
  shareUrl?: string;
  qrDataUrl?: string;
}
