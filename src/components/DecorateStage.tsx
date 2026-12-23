import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Calendar,
  Check,
  Film,
  GraduationCap,
  Grid2x2,
  Image as ImageIcon,
  Palette,
  Plus,
  QrCode,
  RotateCw,
  Sliders,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import type {
  CapturedShot,
  CustomLogoLayoutMode,
  DecorationState,
  FaceAnchor,
  FrameCategoryId,
  FrameTheme,
  PlacedSticker,
  RegisteredBrandLogo,
} from '../types/booth';
import {
  BRAND_LOGO_PRESETS,
  FRAME_CATEGORIES,
  FRAME_LAYOUTS,
  FRAME_THEMES,
  PHOTO_FILTERS,
  STICKER_PALETTE,
  getLayoutById,
  getThemeById,
} from '../lib/frames';
import { drawFrameComposition, loadImage } from '../lib/mediaEngine';
import { detectFacesInPhotoUrl } from '../lib/faceAr';
import { FACE_AR_MASKS } from '../lib/faceArMasks';
import { useAspectFitBox } from '../hooks/useTabletViewport';

interface DecorateStageProps {
  selectedShots: CapturedShot[];
  decoration: DecorationState;
  registeredLogos: RegisteredBrandLogo[];
  isExporting: boolean;
  exportStageText: string;
  exportProgress: number;
  onChangeDecoration: (next: DecorationState) => void;
  onRegisterLogo: (
    file: File,
    options: {
      name: string;
      caption: string;
      layoutMode: CustomLogoLayoutMode;
      circleBadge: boolean;
    }
  ) => Promise<RegisteredBrandLogo>;
  onDeleteLogo: (logoId: string) => Promise<void>;
  onBack: () => void;
  onExportAndShare: () => void;
}

type StudioTab = 'frame' | 'brand' | 'layout' | 'filter' | 'sticker';

const CAPTION_PRESETS = [
  '4CUT LIFE',
  '2026 대동제 FESTIVAL',
  '우리들의 청춘 기록 ✎',
  '✿ 몽글몽글 오늘 ✿',
  'HELLO RIBBON ♥',
  'BELLO! BANANA!',
  '인생네컷',
  'PHOTOISM',
  'haru film.',
];

export const DecorateStage: React.FC<DecorateStageProps> = ({
  selectedShots,
  decoration,
  registeredLogos,
  isExporting,
  exportStageText,
  exportProgress,
  onChangeDecoration,
  onRegisterLogo,
  onDeleteLogo,
  onBack,
  onExportAndShare,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('frame');
  const [frameCategory, setFrameCategory] = useState<FrameCategoryId>('all');
  const [previewLiveMotion, setPreviewLiveMotion] = useState(false);
  const [activeStickerId, setActiveStickerId] = useState<string | null>(null);

  // School emblem / custom brand logo registration drawer state
  const [showLogoForm, setShowLogoForm] = useState(false);
  const [pendingLogoFile, setPendingLogoFile] = useState<File | null>(null);
  const [pendingLogoPreview, setPendingLogoPreview] = useState<string | null>(null);
  const [pendingLogoName, setPendingLogoName] = useState('');
  const [pendingLogoMode, setPendingLogoMode] = useState<CustomLogoLayoutMode>('emblem-text');
  const [pendingLogoCircle, setPendingLogoCircle] = useState(true);
  const [isSavingLogo, setIsSavingLogo] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const customLogoImgRef = useRef<HTMLImageElement | null>(null);
  const videosRef = useRef<Array<HTMLVideoElement | null>>([null, null, null, null]);
  const [logoLoadedTick, setLogoLoadedTick] = useState(0);
  const [slotFaces, setSlotFaces] = useState<Array<FaceAnchor[]>>([[], [], [], []]);
  const [aiFaceStatus, setAiFaceStatus] = useState<'idle' | 'analyzing' | 'done' | 'error'>('idle');

  const dragStateRef = useRef<{
    stickerId: string;
    pointerId: number;
  } | null>(null);

  const layout = useMemo(() => getLayoutById(decoration.layoutId), [decoration.layoutId]);
  const theme = useMemo(() => getThemeById(decoration.themeId), [decoration.themeId]);
  const previewFitBox = useAspectFitBox(previewStageRef, layout.width / layout.height, 4);

  const filteredThemes = useMemo(() => {
    if (frameCategory === 'all') return FRAME_THEMES;
    return FRAME_THEMES.filter((t) => t.category === frameCategory);
  }, [frameCategory]);

  const hasLiveClips = selectedShots.some((s) => Boolean(s.clipUrl));

  // Load still images when selectedShots change
  useEffect(() => {
    let cancelled = false;
    Promise.all(selectedShots.slice(0, 4).map((s) => loadImage(s.photoDataUrl)))
      .then((imgs) => {
        if (!cancelled) {
          imagesRef.current = imgs;
          setLogoLoadedTick((t) => t + 1);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedShots]);

  // Run on-device AI face detection on the 4 selected photos when user picks a Face AR sticker
  useEffect(() => {
    if (decoration.faceArMaskId === 'none') {
      setAiFaceStatus('idle');
      return;
    }

    let cancelled = false;
    setAiFaceStatus('analyzing');

    Promise.all(selectedShots.slice(0, 4).map((s) => loadImage(s.photoDataUrl)))
      .then((imgs) =>
        Promise.all(
          selectedShots.slice(0, 4).map((s, idx) =>
            detectFacesInPhotoUrl(s.photoDataUrl, imgs[idx]).catch(() => [])
          )
        )
      )
      .then((results) => {
        if (!cancelled) {
          setSlotFaces(results);
          setAiFaceStatus('done');
        }
      })
      .catch(() => {
        if (!cancelled) setAiFaceStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [decoration.faceArMaskId, selectedShots]);

  // Load custom uploaded PNG brand logo
  useEffect(() => {
    if (!decoration.customLogoDataUrl) {
      customLogoImgRef.current = null;
      return;
    }
    let cancelled = false;
    loadImage(decoration.customLogoDataUrl)
      .then((img) => {
        if (!cancelled) {
          customLogoImgRef.current = img;
          setLogoLoadedTick((t) => t + 1);
        }
      })
      .catch(() => {
        if (!cancelled) customLogoImgRef.current = null;
      });
    return () => {
      cancelled = true;
    };
  }, [decoration.customLogoDataUrl]);

  // Load live clip videos when user toggles Live Motion Preview
  useEffect(() => {
    if (!previewLiveMotion) {
      videosRef.current.forEach((v) => {
        if (v) {
          v.pause();
          v.src = '';
        }
      });
      videosRef.current = [null, null, null, null];
      return;
    }

    const created: Array<HTMLVideoElement | null> = selectedShots.slice(0, 4).map((shot) => {
      if (!shot.clipUrl) return null;
      const v = document.createElement('video');
      v.src = shot.clipUrl;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.play().catch(() => {});
      return v;
    });
    videosRef.current = created;

    return () => {
      created.forEach((v) => {
        if (v) {
          v.pause();
          v.src = '';
        }
      });
    };
  }, [previewLiveMotion, selectedShots]);

  // Draw preview canvas (static or live motion)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetRenderW = previewFitBox.width > 0 ? previewFitBox.width * dpr : 720;
    const targetRenderH = previewFitBox.height > 0 ? previewFitBox.height * dpr : 960;
    const previewScale = Math.max(
      0.28,
      Math.min(targetRenderW / layout.width, targetRenderH / layout.height, 0.92)
    );
    canvas.width = Math.round(layout.width * previewScale);
    canvas.height = Math.round(layout.height * previewScale);

    let rafId = 0;

    const draw = () => {
      const sources = selectedShots.slice(0, 4).map((_, idx) => {
        if (previewLiveMotion) {
          const v = videosRef.current[idx];
          if (v && v.readyState >= 2 && v.videoWidth > 0) return v;
        }
        return imagesRef.current[idx] || null;
      });

      drawFrameComposition(
        ctx,
        layout,
        theme,
        decoration,
        sources,
        previewScale,
        undefined,
        customLogoImgRef.current,
        slotFaces
      );

      if (previewLiveMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    const retryTimer = window.setTimeout(draw, 120);

    return () => {
      window.clearTimeout(retryTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    layout,
    theme,
    decoration,
    selectedShots,
    previewLiveMotion,
    logoLoadedTick,
    slotFaces,
    previewFitBox.width,
    previewFitBox.height,
  ]);

  const handleSelectTheme = (item: FrameTheme) => {
    const keepCustomLogo =
      decoration.brandLogoId === 'custom-image' && Boolean(decoration.customLogoDataUrl);
    onChangeDecoration({
      ...decoration,
      themeId: item.id,
      brandLogoId: keepCustomLogo
        ? 'custom-image'
        : item.recommendedBrandId || decoration.brandLogoId,
      caption: keepCustomLogo
        ? decoration.caption
        : item.recommendedCaption || decoration.caption,
    });
  };

  const handlePickEmblemFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingLogoFile(file);
    if (!pendingLogoName.trim()) {
      const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setPendingLogoName(base.slice(0, 24) || '우리 학교 교표');
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingLogoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
    setShowLogoForm(true);
    e.target.value = '';
  };

  const handleSubmitSchoolEmblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingLogoFile || isSavingLogo) return;
    setIsSavingLogo(true);
    try {
      const cleanName = pendingLogoName.trim() || '학교 교표';
      const saved = await onRegisterLogo(pendingLogoFile, {
        name: cleanName,
        caption: cleanName,
        layoutMode: pendingLogoMode,
        circleBadge: pendingLogoCircle,
      });

      onChangeDecoration({
        ...decoration,
        brandLogoId: 'custom-image',
        customLogoId: saved.id,
        customLogoDataUrl: saved.imageUrl,
        customLogoLayoutMode: saved.layoutMode,
        customLogoCircleBadge: saved.circleBadge,
        caption: saved.caption,
      });

      setPendingLogoFile(null);
      setPendingLogoPreview(null);
      setPendingLogoName('');
      setShowLogoForm(false);
    } finally {
      setIsSavingLogo(false);
    }
  };

  const handleSelectRegisteredLogo = (logo: RegisteredBrandLogo) => {
    onChangeDecoration({
      ...decoration,
      brandLogoId: 'custom-image',
      customLogoId: logo.id,
      customLogoDataUrl: logo.imageUrl,
      customLogoLayoutMode: logo.layoutMode,
      customLogoCircleBadge: logo.circleBadge,
      caption: logo.caption,
    });
  };

  const handleAddSticker = (content: string) => {
    const newSticker: PlacedSticker = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      content,
      x: 0.28 + Math.random() * 0.44,
      y: 0.22 + Math.random() * 0.52,
      scale: 1,
      rotation: Math.round((Math.random() - 0.5) * 20),
    };
    onChangeDecoration({
      ...decoration,
      stickers: [...decoration.stickers, newSticker],
    });
    setActiveStickerId(newSticker.id);
  };

  const updateSticker = (id: string, patch: Partial<PlacedSticker>) => {
    onChangeDecoration({
      ...decoration,
      stickers: decoration.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeSticker = (id: string) => {
    onChangeDecoration({
      ...decoration,
      stickers: decoration.stickers.filter((s) => s.id !== id),
    });
    if (activeStickerId === id) setActiveStickerId(null);
  };

  const handleStickerPointerDown = (e: React.PointerEvent, stickerId: string) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setActiveStickerId(stickerId);
    dragStateRef.current = { stickerId, pointerId: e.pointerId };
  };

  const handleStickerPointerMove = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    const container = previewWrapRef.current;
    if (!drag || !container) return;

    const rect = container.getBoundingClientRect();
    const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.04, Math.min(0.96, (e.clientY - rect.top) / rect.height));
    updateSticker(drag.stickerId, { x: nx, y: ny });
  };

  const handleStickerPointerUp = (e: React.PointerEvent) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
    }
  };

  const activeSticker = decoration.stickers.find((s) => s.id === activeStickerId) || null;

  return (
    <div className="relative flex h-full w-full flex-col bg-[#0b0b10] text-white overflow-hidden">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-black/40 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 active:scale-95 transition text-sm font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            사진 다시 고르기
          </button>
          <div>
            <h1 className="font-black text-base sm:text-lg leading-tight">프레임 · 로고 꾸미기 스튜디오</h1>
            <p className="text-xs text-zinc-400 hidden sm:block">
              캐릭터·학교 축제 프레임과 브랜드 로고가 사진과 움직이는 4컷 영상에 모두 적용돼요
            </p>
          </div>
        </div>

        <button
          onClick={onExportAndShare}
          disabled={isExporting}
          className="flex items-center gap-2 px-5 sm:px-7 py-3 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-600 hover:brightness-110 font-black text-sm sm:text-base shadow-xl shadow-pink-500/30 active:scale-95 transition disabled:opacity-50"
        >
          <QrCode className="w-5 h-5" />
          완성하고 QR 만들기
        </button>
      </header>

      {/* Studio Main Split: Live Preview Left + Customization Panel Right */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left: Interactive Canvas Preview */}
        <section
          className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 bg-radial from-white/[0.04] to-transparent min-h-0 relative overflow-hidden"
          onClick={() => setActiveStickerId(null)}
        >
          {/* Photo vs Live Motion Toggle */}
          <div className="mb-3 flex items-center gap-2 bg-white/[0.07] border border-white/10 p-1 rounded-2xl">
            <button
              onClick={() => setPreviewLiveMotion(false)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                !previewLiveMotion
                  ? 'bg-white text-black shadow'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              4컷 사진
            </button>
            <button
              disabled={!hasLiveClips}
              onClick={() => setPreviewLiveMotion(true)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition disabled:opacity-40 ${
                previewLiveMotion
                  ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              움직이는 4컷 미리보기
            </button>
          </div>

          {/* Interactive Preview Frame Container (auto-fitted to any tablet resolution) */}
          <div
            ref={previewStageRef}
            className="flex-1 flex items-center justify-center min-h-0 w-full overflow-hidden"
          >
            <div
              ref={previewWrapRef}
              style={
                previewFitBox.width > 0 && previewFitBox.height > 0
                  ? {
                      width: `${previewFitBox.width}px`,
                      height: `${previewFitBox.height}px`,
                    }
                  : { aspectRatio: `${layout.width} / ${layout.height}` }
              }
              className="relative max-w-full max-h-full shadow-[0_24px_70px_rgba(0,0,0,0.7)] rounded-xl overflow-hidden select-none touch-none"
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block"
              />

              {/* Transparent Draggable Sticker Hit Areas */}
              {decoration.stickers.map((st) => {
                const isActive = st.id === activeStickerId;
                return (
                  <div
                    key={st.id}
                    onPointerDown={(e) => handleStickerPointerDown(e, st.id)}
                    onPointerMove={handleStickerPointerMove}
                    onPointerUp={handleStickerPointerUp}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      left: `${st.x * 100}%`,
                      top: `${st.y * 100}%`,
                      transform: `translate(-50%, -50%) rotate(${st.rotation}deg)`,
                    }}
                    className={`absolute w-14 h-14 rounded-2xl cursor-grab active:cursor-grabbing flex items-center justify-center transition-colors ${
                      isActive
                        ? 'border-2 border-dashed border-pink-400 bg-pink-500/15 shadow-lg'
                        : 'border border-transparent hover:border-white/40'
                    }`}
                  >
                    {isActive && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSticker(st.id);
                        }}
                        className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Sticker Floating Adjuster */}
          {activeSticker && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-3 flex flex-wrap items-center justify-center gap-4 px-4 py-2.5 rounded-2xl bg-[#161622] border border-pink-400/40 shadow-xl"
            >
              <span className="text-lg">{activeSticker.content}</span>
              <label className="flex items-center gap-2 text-xs font-bold text-zinc-300">
                <ZoomIn className="w-3.5 h-3.5 text-pink-300" />
                크기
                <input
                  type="range"
                  min={0.5}
                  max={2.1}
                  step={0.05}
                  value={activeSticker.scale}
                  onChange={(e) =>
                    updateSticker(activeSticker.id, { scale: Number(e.target.value) })
                  }
                  className="w-24 accent-pink-500"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-zinc-300">
                <RotateCw className="w-3.5 h-3.5 text-violet-300" />
                회전
                <input
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={activeSticker.rotation}
                  onChange={(e) =>
                    updateSticker(activeSticker.id, { rotation: Number(e.target.value) })
                  }
                  className="w-24 accent-violet-500"
                />
              </label>
              <button
                onClick={() => removeSticker(activeSticker.id)}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-xs font-bold hover:bg-rose-500/30"
              >
                삭제
              </button>
            </div>
          )}
        </section>

        {/* Right: Controls Panel (fluid width for any tablet screen) */}
        <aside className="lg:w-[clamp(340px,36vw,470px)] shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#12121b] flex flex-col h-[40%] lg:h-auto min-h-0">
          {/* 5 Studio Tabs */}
          <div className="grid grid-cols-5 gap-1 p-2 border-b border-white/10 bg-black/25 shrink-0">
            {[
              { id: 'frame' as const, label: '프레임', icon: Palette },
              { id: 'brand' as const, label: '브랜드로고', icon: Award },
              { id: 'layout' as const, label: '레이아웃', icon: Grid2x2 },
              { id: 'filter' as const, label: '필터', icon: Sliders },
              { id: 'sticker' as const, label: '스티커', icon: Smile },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-extrabold transition ${
                    active
                      ? 'bg-gradient-to-r from-pink-500/30 to-violet-500/30 text-white border border-pink-400/40'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Contents */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === 'frame' && (
              <div className="space-y-3.5">
                {/* Category Filter Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {FRAME_CATEGORIES.map((cat) => {
                    const active = frameCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setFrameCategory(cat.id)}
                        className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                          active
                            ? 'bg-pink-500 border-pink-400 text-white shadow-md shadow-pink-500/25'
                            : 'bg-white/[0.06] border-white/10 text-zinc-300 hover:bg-white/[0.12]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                {/* Theme Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                  {filteredThemes.map((item) => {
                    const selected = decoration.themeId === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectTheme(item)}
                        className={`relative flex items-center gap-3 p-3 rounded-2xl border text-left transition active:scale-95 ${
                          selected
                            ? 'border-pink-400 bg-pink-500/15 ring-2 ring-pink-500/25'
                            : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                        }`}
                      >
                        <div
                          className="w-11 h-11 rounded-xl shrink-0 border border-white/25 shadow-inner flex items-center justify-center text-[11px] font-black"
                          style={{
                            background: `linear-gradient(135deg, ${item.bgPrimary}, ${item.bgSecondary})`,
                            color: item.textColor,
                          }}
                        >
                          {item.pattern === 'chiikawa'
                            ? '🐻'
                            : item.pattern === 'kitty'
                              ? '🎀'
                              : item.pattern === 'melody'
                                ? '🍓'
                                : item.pattern === 'cinnamo'
                                  ? '☁️'
                                  : item.pattern === 'kuromi'
                                    ? '😈'
                                    : item.pattern === 'minions'
                                      ? '🍌'
                                      : item.pattern === 'fest-day'
                                        ? '🎉'
                                        : item.pattern === 'fest-night'
                                          ? '🎆'
                                          : item.pattern === 'fest-varsity'
                                            ? '🎓'
                                            : item.pattern === 'fest-chalk'
                                              ? '✎'
                                              : '4C'}
                        </div>
                        <div className="min-w-0">
                          <div className="font-extrabold text-xs sm:text-sm truncate">{item.name}</div>
                          <div className="text-[10px] font-bold text-zinc-400 mt-0.5">
                            {item.badge}
                          </div>
                        </div>
                        {selected && (
                          <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-pink-500 flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'brand' && (
              <div className="space-y-4">
                {/* Caption & Date Editor */}
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-200">
                      <Type className="w-3.5 h-3.5 text-pink-400" />
                      로고 / 하단 문구
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeDecoration({ ...decoration, showDate: !decoration.showDate })
                      }
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                        decoration.showDate
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-zinc-400'
                      }`}
                    >
                      <Calendar className="w-3 h-3" />
                      날짜 {decoration.showDate ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <input
                    type="text"
                    maxLength={28}
                    value={decoration.caption}
                    onChange={(e) =>
                      onChangeDecoration({ ...decoration, caption: e.target.value })
                    }
                    placeholder="브랜드명 또는 행사명을 입력하세요"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/45 border border-white/15 text-sm font-bold text-white focus:outline-none focus:border-pink-400"
                  />

                  <div className="flex flex-wrap gap-1.5">
                    {CAPTION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onChangeDecoration({ ...decoration, caption: preset })}
                        className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-bold text-zinc-300"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* School Emblem / Custom Brand Logo Registration */}
                <div className="rounded-2xl bg-gradient-to-br from-emerald-500/15 via-violet-500/15 to-pink-500/15 border border-emerald-400/35 p-3.5 space-y-3">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/webp,image/svg+xml,image/jpeg"
                    onChange={handlePickEmblemFile}
                    className="hidden"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-center shrink-0 text-emerald-200">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-black text-white">
                          학교 교표 · 동아리 로고 등록
                        </div>
                        <div className="text-[11px] text-zinc-300">
                          한 번 등록하면 브랜드 로고 목록에 계속 저장돼요
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!showLogoForm) {
                          setShowLogoForm(true);
                        } else {
                          setShowLogoForm(false);
                        }
                      }}
                      className="shrink-0 flex items-center gap-1 px-3 py-2 rounded-xl bg-white text-black font-extrabold text-xs active:scale-95 transition"
                    >
                      {showLogoForm ? (
                        <>
                          <X className="w-3.5 h-3.5" />
                          닫기
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          교표 등록
                        </>
                      )}
                    </button>
                  </div>

                  {showLogoForm && (
                    <form
                      onSubmit={handleSubmitSchoolEmblem}
                      className="pt-2 border-t border-white/10 space-y-3"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          className={`w-16 h-16 shrink-0 border-2 border-dashed border-white/30 bg-black/35 hover:bg-black/50 flex flex-col items-center justify-center overflow-hidden transition ${
                            pendingLogoCircle ? 'rounded-full bg-white' : 'rounded-2xl'
                          }`}
                        >
                          {pendingLogoPreview ? (
                            <img
                              src={pendingLogoPreview}
                              alt="교표 미리보기"
                              className="w-full h-full object-contain p-1"
                            />
                          ) : (
                            <div className="flex flex-col items-center text-zinc-300">
                              <Upload className="w-4 h-4 mb-0.5" />
                              <span className="text-[10px] font-bold">이미지</span>
                            </div>
                          )}
                        </button>

                        <div className="flex-1 space-y-2 min-w-0">
                          <input
                            type="text"
                            maxLength={28}
                            value={pendingLogoName}
                            onChange={(e) => setPendingLogoName(e.target.value)}
                            placeholder="학교명 또는 동아리명 (예: 한빛고 2026)"
                            className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
                          />
                          <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="text-[11px] font-bold text-emerald-300 hover:underline"
                          >
                            {pendingLogoFile
                              ? `선택됨: ${pendingLogoFile.name} (변경하기)`
                              : '교표 이미지 파일 선택 (PNG / JPG / SVG)'}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPendingLogoMode('emblem-text')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                            pendingLogoMode === 'emblem-text'
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-white/5 border-white/10 text-zinc-400'
                          }`}
                        >
                          교표 + 학교명 함께
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingLogoMode('image-only')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                            pendingLogoMode === 'image-only'
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-white/5 border-white/10 text-zinc-400'
                          }`}
                        >
                          교표 이미지만
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingLogoCircle((v) => !v)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                            pendingLogoCircle
                              ? 'bg-pink-500/25 border-pink-400 text-pink-200'
                              : 'bg-white/5 border-white/10 text-zinc-400'
                          }`}
                        >
                          원형 배지 {pendingLogoCircle ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={!pendingLogoFile || isSavingLogo}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 disabled:opacity-40 font-black text-xs text-white shadow-lg active:scale-[0.98] transition"
                      >
                        {isSavingLogo ? '등록 중...' : '교표 등록하고 바로 적용하기'}
                      </button>
                    </form>
                  )}
                </div>

                {/* Registered School Emblems / Custom Logos List */}
                {registeredLogos.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-extrabold text-emerald-300 tracking-wide">
                        등록된 학교 교표 · 커스텀 로고 ({registeredLogos.length})
                      </span>
                    </div>

                    <div className="space-y-2">
                      {registeredLogos.map((logo) => {
                        const selected =
                          decoration.brandLogoId === 'custom-image' &&
                          decoration.customLogoId === logo.id;
                        return (
                          <div
                            key={logo.id}
                            className={`rounded-2xl border transition ${
                              selected
                                ? 'border-emerald-400 bg-emerald-500/15 ring-2 ring-emerald-500/25'
                                : 'border-white/12 bg-white/[0.05] hover:bg-white/[0.09]'
                            }`}
                          >
                            <div
                              onClick={() => handleSelectRegisteredLogo(logo)}
                              className="flex items-center justify-between gap-3 p-3 cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-10 h-10 shrink-0 flex items-center justify-center overflow-hidden border border-white/20 ${
                                    logo.circleBadge
                                      ? 'rounded-full bg-white p-1'
                                      : 'rounded-xl bg-white/10 p-1'
                                  }`}
                                >
                                  <img
                                    src={logo.imageUrl}
                                    alt={logo.name}
                                    className="w-full h-full object-contain"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-extrabold text-sm truncate flex items-center gap-1.5">
                                    <span>{logo.name}</span>
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-[9px] font-black text-emerald-200">
                                      교표
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-zinc-400 truncate">
                                    {logo.layoutMode === 'emblem-text'
                                      ? '교표 + 문구 함께 표시'
                                      : '교표 이미지만 표시'}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {selected && (
                                  <span className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                                    <Check className="w-3 h-3 text-white" />
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteLogo(logo.id);
                                  }}
                                  title="등록된 교표 삭제"
                                  className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/25 text-zinc-400 hover:text-rose-300 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {selected && (
                              <div className="px-3 pb-3 pt-1 flex flex-wrap gap-1.5 border-t border-white/10">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChangeDecoration({
                                      ...decoration,
                                      customLogoLayoutMode:
                                        decoration.customLogoLayoutMode === 'emblem-text'
                                          ? 'image-only'
                                          : 'emblem-text',
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-[11px] font-bold text-zinc-200"
                                >
                                  표시: {decoration.customLogoLayoutMode === 'emblem-text' ? '교표 + 학교명' : '이미지만'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChangeDecoration({
                                      ...decoration,
                                      customLogoCircleBadge: !decoration.customLogoCircleBadge,
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-[11px] font-bold text-zinc-200"
                                >
                                  원형 배지: {decoration.customLogoCircleBadge ? 'ON' : 'OFF'}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Built-in Brand Logo Presets */}
                <div className="space-y-2">
                  <div className="px-1 text-[11px] font-extrabold text-zinc-400 tracking-wide">
                    기본 브랜드 로고
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                    {BRAND_LOGO_PRESETS.map((brand) => {
                      const selected = decoration.brandLogoId === brand.id;
                      return (
                        <button
                          key={brand.id}
                          type="button"
                          onClick={() =>
                            onChangeDecoration({
                              ...decoration,
                              brandLogoId: brand.id,
                              customLogoId: null,
                              caption: brand.defaultCaption,
                            })
                          }
                          className={`flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition active:scale-[0.98] ${
                            selected
                              ? 'border-pink-400 bg-pink-500/15 ring-2 ring-pink-500/25'
                              : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center font-display font-black text-xs text-white shadow"
                              style={{ backgroundColor: brand.accentColor }}
                            >
                              {brand.badgeText}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-sm truncate">{brand.name}</div>
                              <div className="text-[11px] text-zinc-400 truncate">
                                {brand.subtitle}
                              </div>
                            </div>
                          </div>
                          {selected && (
                            <span className="w-5 h-5 rounded-full bg-pink-500 flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 text-white" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'layout' && (
              <div className="space-y-2.5">
                {FRAME_LAYOUTS.map((item) => {
                  const selected = decoration.layoutId === item.id;
                  const boxW = 54;
                  const boxH = 54;
                  const miniScale = Math.min(
                    (boxW - 8) / item.width,
                    (boxH - 8) / item.height
                  );
                  const frameW = Math.round(item.width * miniScale);
                  const frameH = Math.round(item.height * miniScale);

                  return (
                    <button
                      key={item.id}
                      onClick={() => onChangeDecoration({ ...decoration, layoutId: item.id })}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition active:scale-[0.98] ${
                        selected
                          ? 'border-pink-400 bg-pink-500/15 ring-2 ring-pink-500/25'
                          : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Exact proportional SVG schematic of the layout */}
                        <div className="w-14 h-14 shrink-0 rounded-xl bg-black/35 border border-white/15 flex items-center justify-center">
                          <svg
                            width={frameW}
                            height={frameH}
                            viewBox={`0 0 ${item.width} ${item.height}`}
                            className="block rounded-[3px] shadow"
                          >
                            <rect
                              x={0}
                              y={0}
                              width={item.width}
                              height={item.height}
                              rx={60}
                              fill={selected ? '#fdf2f8' : '#272736'}
                            />
                            {item.slots.map((s, sIdx) => (
                              <rect
                                key={sIdx}
                                x={s.x}
                                y={s.y}
                                width={s.w}
                                height={s.h}
                                rx={s.radius}
                                fill={selected ? '#ec4899' : '#a78bfa'}
                                fillOpacity={selected ? 0.85 : 0.72}
                              />
                            ))}
                          </svg>
                        </div>

                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-sm truncate">{item.name}</span>
                            {item.badge && (
                              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-black text-pink-200 shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5 truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      {selected && (
                        <span className="w-6 h-6 rounded-full bg-pink-500 flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'filter' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                {PHOTO_FILTERS.map((f) => {
                  const selected = decoration.filterId === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => onChangeDecoration({ ...decoration, filterId: f.id })}
                      className={`relative overflow-hidden rounded-2xl border p-2.5 text-left transition active:scale-95 ${
                        selected
                          ? 'border-pink-400 bg-pink-500/15 ring-2 ring-pink-500/25'
                          : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="aspect-[16/10] rounded-xl overflow-hidden bg-zinc-900 mb-2">
                        {selectedShots[0] && (
                          <img
                            src={selectedShots[0].photoDataUrl}
                            alt={f.name}
                            style={{ filter: f.cssFilter }}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="flex items-center justify-between px-1">
                        <span className="font-extrabold text-xs">{f.name}</span>
                        {selected && <Check className="w-4 h-4 text-pink-400" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'sticker' && (
              <div className="space-y-4">
                {/* On-Device AI Face Auto-Sticker Section */}
                <div className="rounded-2xl bg-gradient-to-br from-pink-500/15 via-violet-500/15 to-cyan-500/10 border border-pink-400/35 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-pink-300 shrink-0" />
                      <div>
                        <div className="text-xs sm:text-sm font-black text-white">
                          AI 얼굴 인식 자동 스티커
                        </div>
                        <div className="text-[11px] text-zinc-300">
                          4컷 속 얼굴 코·눈·머리를 AI가 찾아 자동 부착해요
                        </div>
                      </div>
                    </div>
                    {decoration.faceArMaskId !== 'none' && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-black/45 border border-white/15 text-[10px] font-bold text-pink-200">
                        {aiFaceStatus === 'analyzing'
                          ? 'AI 분석 중...'
                          : aiFaceStatus === 'error'
                            ? '분석 실패'
                            : (() => {
                                const totalFaces = slotFaces.reduce((sum, arr) => sum + arr.length, 0);
                                return totalFaces > 0
                                  ? `얼굴 ${totalFaces}개 부착됨 ✨`
                                  : '얼굴 미감지';
                              })()}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
                    {FACE_AR_MASKS.map((mask) => {
                      const selected = decoration.faceArMaskId === mask.id;
                      return (
                        <button
                          key={mask.id}
                          type="button"
                          onClick={() =>
                            onChangeDecoration({ ...decoration, faceArMaskId: mask.id })
                          }
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition active:scale-95 ${
                            selected
                              ? 'bg-pink-500/25 border-pink-400 text-white shadow'
                              : 'bg-black/30 border-white/10 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 text-xs font-extrabold truncate">
                            <span className="text-base">{mask.emoji}</span>
                            <span className="truncate">{mask.name}</span>
                          </span>
                          {selected && <Check className="w-3.5 h-3.5 text-pink-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Manual Draggable Stickers */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-zinc-300">
                      직접 꾸미기 스티커 (추가 후 프레임에서 드래그!)
                    </span>
                    {decoration.stickers.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeDecoration({ ...decoration, stickers: [] });
                          setActiveStickerId(null);
                        }}
                        className="text-[11px] font-bold text-rose-300 hover:underline"
                      >
                        전체 삭제
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {STICKER_PALETTE.map((st) => (
                      <button
                        key={st.label}
                        type="button"
                        onClick={() => handleAddSticker(st.content)}
                        title={st.label}
                        className="aspect-square rounded-2xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 flex flex-col items-center justify-center gap-0.5 active:scale-90 transition"
                      >
                        <span
                          className={
                            st.content === '2026' ? 'text-xs font-black text-pink-300' : 'text-2xl'
                          }
                        >
                          {st.content}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Rendering & Upload Modal Overlay */}
      {isExporting && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-lg flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-[#151520] border border-white/15 p-7 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center animate-pulse shadow-lg shadow-pink-500/30">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="font-black text-xl mb-1">사진과 영상을 만들고 있어요!</h3>
              <p className="text-sm text-pink-200 font-semibold">{exportStageText}</p>
            </div>
            <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${Math.max(8, Math.round(exportProgress * 100))}%` }}
              />
            </div>
            <p className="text-xs text-zinc-400">
              고화질 4컷 사진 · 움직이는 4컷 영상 · 메이킹 타임랩스를 한 번에 묶어 QR로 준비합니다.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
