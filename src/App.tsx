import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BoothSettings,
  BoothStep,
  CapturedShot,
  CustomLogoLayoutMode,
  DecorationState,
  RegisteredBrandLogo,
  ServerInfo,
  SessionManifest,
  TimelapseFrame,
} from './types/booth';
import { getBrandLogoById, getFilterById, getLayoutById, getThemeById } from './lib/frames';
import {
  formatTodayLabel,
  renderAnimatedFourCutVideoBlob,
  renderFourCutPhotoBlob,
  renderTimelapseVideoBlob,
} from './lib/mediaEngine';
import { createSharedSession, uploadAndRegisterBrandLogo } from './lib/storageApi';
import { playSuccessChime } from './lib/sound';
import { useTabletViewport } from './hooks/useTabletViewport';
import { HomeStage } from './components/HomeStage';
import { CaptureStage } from './components/CaptureStage';
import { SelectStage } from './components/SelectStage';
import { DecorateStage } from './components/DecorateStage';
import { ShareStage } from './components/ShareStage';
import { MobileDownloadPage } from './components/MobileDownloadPage';
import { SettingsModal } from './components/SettingsModal';
import { GalleryModal } from './components/GalleryModal';
import { AccessQrModal } from './components/AccessQrModal';

const SETTINGS_STORAGE_KEY = '4cut-life-settings-v1';
const LOCAL_LOGOS_STORAGE_KEY = '4cut-life-custom-logos-v1';

const DEFAULT_SETTINGS: BoothSettings = {
  totalShots: 10,
  countdownSeconds: 4,
  mirrorCamera: true,
  facingMode: 'user',
  useDemoCamera: false,
  soundEnabled: true,
  uiScale: 'auto',
  customShareBaseUrl: '',
};

const DEFAULT_DECORATION: DecorationState = {
  layoutId: 'strip-1x4',
  themeId: 'chiikawa-fluffy',
  brandLogoId: 'cute-cloud',
  customLogoId: null,
  customLogoDataUrl: null,
  customLogoLayoutMode: 'emblem-text',
  customLogoCircleBadge: true,
  filterId: 'soft',
  faceArMaskId: 'none',
  caption: '✿ 몽글몽글 오늘 ✿',
  showDate: true,
  stickers: [],
};

function loadLocalLogos(): RegisteredBrandLogo[] {
  try {
    const raw = localStorage.getItem(LOCAL_LOGOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalLogos(logos: RegisteredBrandLogo[]) {
  try {
    localStorage.setItem(LOCAL_LOGOS_STORAGE_KEY, JSON.stringify(logos));
  } catch {
    // ignore storage quota errors
  }
}

function loadInitialSettings(): BoothSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  // Check if opened on smartphone via QR code link: /share/:sessionId
  const shareRouteSessionId = useMemo(() => {
    const match = window.location.pathname.match(/^\/share\/([^/]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }, []);

  if (shareRouteSessionId) {
    return <MobileDownloadPage sessionId={shareRouteSessionId} />;
  }

  return <BoothKioskApp />;
}

const BoothKioskApp: React.FC = () => {
  const [step, setStep] = useState<BoothStep>('home');
  const [settings, setSettings] = useState<BoothSettings>(loadInitialSettings);
  const viewport = useTabletViewport(settings.uiScale);
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [accessQrOpen, setAccessQrOpen] = useState(false);
  const [conceptId, setConceptId] = useState<string>('christmas');

  // Captured session state
  const [shots, setShots] = useState<CapturedShot[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [decoration, setDecoration] = useState<DecorationState>(DEFAULT_DECORATION);
  const [registeredLogos, setRegisteredLogos] = useState<RegisteredBrandLogo[]>(loadLocalLogos);

  // Background timelapse encoding state
  const [timelapseStatus, setTimelapseStatus] = useState<'idle' | 'encoding' | 'ready' | 'unavailable'>('idle');
  const timelapseResultRef = useRef<{ blob: Blob; extension: string } | null>(null);
  const timelapsePromiseRef = useRef<Promise<{ blob: Blob; extension: string } | null> | null>(null);

  // Export & Share state
  const [isExporting, setIsExporting] = useState(false);
  const [exportStageText, setExportStageText] = useState('');
  const [exportProgress, setExportProgress] = useState(0);
  const [sessionResult, setSessionResult] = useState<SessionManifest | null>(null);
  const [localAssets, setLocalAssets] = useState<{
    photoUrl: string | null;
    liveVideoUrl: string | null;
    timelapseVideoUrl: string | null;
  }>({
    photoUrl: null,
    liveVideoUrl: null,
    timelapseVideoUrl: null,
  });

  // Fetch server network info & registered school emblems on mount
  useEffect(() => {
    fetch('/api/info')
      .then((res) => (res.ok ? res.json() : null))
      .then((info: ServerInfo | null) => {
        if (info) setServerInfo(info);
      })
      .catch(() => {});

    fetch('/api/logos')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { logos?: RegisteredBrandLogo[] } | null) => {
        if (data?.logos) {
          setRegisteredLogos(data.logos);
          saveLocalLogos(data.logos);
        }
      })
      .catch(() => {});
  }, []);

  const handleRegisterLogo = useCallback(
    async (
      file: File,
      options: {
        name: string;
        caption: string;
        layoutMode: CustomLogoLayoutMode;
        circleBadge: boolean;
      }
    ): Promise<RegisteredBrandLogo> => {
      try {
        const saved = await uploadAndRegisterBrandLogo(serverInfo, file, options);
        setRegisteredLogos((prev) => {
          const next = [saved, ...prev.filter((item) => item.id !== saved.id)];
          saveLocalLogos(next);
          return next;
        });
        return saved;
      } catch {
        // Offline localStorage fallback using FileReader data URL
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const localLogo: RegisteredBrandLogo = {
          id: `local-logo-${Date.now()}`,
          name: options.name,
          caption: options.caption,
          imageUrl: dataUrl,
          layoutMode: options.layoutMode,
          circleBadge: options.circleBadge,
          createdAt: new Date().toISOString(),
        };
        setRegisteredLogos((prev) => {
          const next = [localLogo, ...prev];
          saveLocalLogos(next);
          return next;
        });
        return localLogo;
      }
    },
    [serverInfo]
  );

  const handleDeleteLogo = useCallback(async (logoId: string) => {
    try {
      await fetch(`/api/logos/${encodeURIComponent(logoId)}`, { method: 'DELETE' });
    } catch {
      // ignore offline delete error
    }
    setRegisteredLogos((prev) => {
      const next = prev.filter((item) => item.id !== logoId);
      saveLocalLogos(next);
      return next;
    });
    setDecoration((prev) => {
      if (prev.customLogoId === logoId) {
        return {
          ...prev,
          brandLogoId: '4cut-classic',
          customLogoId: null,
          customLogoDataUrl: null,
        };
      }
      return prev;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<BoothSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const cleanupCurrentMedia = useCallback(() => {
    shots.forEach((s) => {
      if (s.clipUrl) URL.revokeObjectURL(s.clipUrl);
    });
    if (localAssets.photoUrl) URL.revokeObjectURL(localAssets.photoUrl);
    if (localAssets.liveVideoUrl) URL.revokeObjectURL(localAssets.liveVideoUrl);
    if (localAssets.timelapseVideoUrl) URL.revokeObjectURL(localAssets.timelapseVideoUrl);
  }, [shots, localAssets]);

  const handleCaptureComplete = useCallback(
    (capturedShots: CapturedShot[], timelapseFrames: TimelapseFrame[]) => {
      setShots(capturedShots);
      setSelectedIds([]);
      setSessionResult(null);
      setStep('select');

      // Encode the Making Timelapse video in the background while the user chooses 4 photos!
      timelapseResultRef.current = null;
      if (timelapseFrames.length >= 2) {
        setTimelapseStatus('encoding');
        const promise = renderTimelapseVideoBlob(timelapseFrames)
          .then((result) => {
            timelapseResultRef.current = result;
            setTimelapseStatus(result ? 'ready' : 'unavailable');
            return result;
          })
          .catch(() => {
            setTimelapseStatus('unavailable');
            return null;
          });
        timelapsePromiseRef.current = promise;
      } else {
        timelapsePromiseRef.current = Promise.resolve(null);
        setTimelapseStatus('unavailable');
      }
    },
    []
  );

  const selectedShots = useMemo(
    () =>
      selectedIds
        .map((id) => shots.find((s) => s.id === id))
        .filter((s): s is CapturedShot => Boolean(s)),
    [selectedIds, shots]
  );

  const handleExportAndShare = async () => {
    if (selectedShots.length < 4 || isExporting) return;

    setIsExporting(true);
    setExportProgress(0.08);
    setExportStageText('1/4 고화질 4컷 사진을 생성하고 있어요...');

    try {
      // 1. Render High-Res 4-Cut PNG
      const photoBlob = await renderFourCutPhotoBlob(selectedShots, decoration);
      const photoUrl = URL.createObjectURL(photoBlob);
      setExportProgress(0.26);

      // 2. Render Animated 4-Cut Frame Video
      setExportStageText('2/4 움직이는 4컷 프레임 영상을 합성하고 있어요...');
      const liveVideoResult = await renderAnimatedFourCutVideoBlob(
        selectedShots,
        decoration,
        (ratio) => setExportProgress(0.26 + ratio * 0.44)
      );
      const liveVideoUrl = liveVideoResult ? URL.createObjectURL(liveVideoResult.blob) : null;
      setExportProgress(0.74);

      // 3. Ensure Making Timelapse Video is ready
      setExportStageText('3/4 전체 촬영 메이킹 타임랩스를 마무리하고 있어요...');
      let timelapseResult = timelapseResultRef.current;
      if (!timelapseResult && timelapsePromiseRef.current) {
        timelapseResult = await timelapsePromiseRef.current;
      }
      const timelapseVideoUrl = timelapseResult
        ? URL.createObjectURL(timelapseResult.blob)
        : null;
      setExportProgress(0.84);

      // Release previous preview URLs
      if (localAssets.photoUrl) URL.revokeObjectURL(localAssets.photoUrl);
      if (localAssets.liveVideoUrl) URL.revokeObjectURL(localAssets.liveVideoUrl);
      if (localAssets.timelapseVideoUrl) URL.revokeObjectURL(localAssets.timelapseVideoUrl);

      setLocalAssets({
        photoUrl,
        liveVideoUrl,
        timelapseVideoUrl,
      });

      // 4. Upload to server for QR code sharing
      setExportStageText('4/4 서버에 업로드하고 QR 코드를 생성하고 있어요...');
      const layout = getLayoutById(decoration.layoutId);
      const theme = getThemeById(decoration.themeId);
      const brand = getBrandLogoById(decoration.brandLogoId);
      const filter = getFilterById(decoration.filterId);

      try {
        const created = await createSharedSession({
          serverInfo,
          photoBlob,
          liveVideoResult,
          timelapseResult,
          metadata: {
            caption: decoration.caption || '4CUT LIFE',
            frameName: theme.name,
            brandName: decoration.brandLogoId === 'custom-image' ? '학교 교표 / 커스텀' : brand.name,
            layoutName: layout.name,
            filterName: filter.name,
            dateLabel: formatTodayLabel(),
            totalShots: shots.length,
          },
          customShareBaseUrl: settings.customShareBaseUrl,
        });
        setSessionResult(created);
      } catch (uploadErr) {
        console.warn('Upload failed, continuing in offline download mode:', uploadErr);
        setSessionResult(null);
      }

      setExportProgress(1);
      if (settings.soundEnabled) playSuccessChime();
      setStep('share');
    } catch (err) {
      console.error('Export failed:', err);
      alert('사진/영상 생성 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleStartNewSession = () => {
    cleanupCurrentMedia();
    setShots([]);
    setSelectedIds([]);
    setDecoration(DEFAULT_DECORATION);
    setSessionResult(null);
    setLocalAssets({ photoUrl: null, liveVideoUrl: null, timelapseVideoUrl: null });
    setTimelapseStatus('idle');
    timelapseResultRef.current = null;
    timelapsePromiseRef.current = null;
    setStep('home');
  };

  return (
    <div className="h-full w-full overflow-hidden bg-[#0b0b10]">
      {step === 'home' && (
        <HomeStage
          settings={settings}
          serverInfo={serverInfo}
          viewport={viewport}
          onStart={() => {
            updateSettings({ useDemoCamera: false });
            setStep('capture');
          }}
          onStartDemo={() => {
            updateSettings({ useDemoCamera: true });
            setStep('capture');
          }}
          onOpenAccessQr={() => setAccessQrOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenGallery={() => setGalleryOpen(true)}
        />
      )}

      {step === 'capture' && (
        <CaptureStage
          settings={settings}
          conceptId={conceptId}
          onChangeConceptId={setConceptId}
          onUpdateSettings={updateSettings}
          onBack={() => setStep('home')}
          onComplete={handleCaptureComplete}
        />
      )}

      {step === 'select' && (
        <SelectStage
          shots={shots}
          selectedIds={selectedIds}
          timelapseStatus={timelapseStatus}
          onChangeSelection={setSelectedIds}
          onRetake={() => {
            cleanupCurrentMedia();
            setShots([]);
            setSelectedIds([]);
            setStep('capture');
          }}
          onNext={() => setStep('decorate')}
        />
      )}

      {step === 'decorate' && (
        <DecorateStage
          selectedShots={selectedShots}
          decoration={decoration}
          registeredLogos={registeredLogos}
          isExporting={isExporting}
          exportStageText={exportStageText}
          exportProgress={exportProgress}
          onChangeDecoration={setDecoration}
          onRegisterLogo={handleRegisterLogo}
          onDeleteLogo={handleDeleteLogo}
          onBack={() => setStep('select')}
          onExportAndShare={handleExportAndShare}
        />
      )}

      {step === 'share' && (
        <ShareStage
          session={sessionResult}
          localAssets={localAssets}
          settings={settings}
          serverInfo={serverInfo}
          onEditAgain={() => setStep(shots.length >= 4 ? 'decorate' : 'home')}
          onNewSession={handleStartNewSession}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        serverInfo={serverInfo}
        viewport={viewport}
        onUpdate={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />

      <GalleryModal
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        onSelectSession={(session) => {
          setSessionResult(session);
          setStep('share');
        }}
      />

      <AccessQrModal
        open={accessQrOpen}
        accessUrl={
          (
            settings.customShareBaseUrl ||
            serverInfo?.recommendedShareBaseUrl ||
            window.location.origin
          ).replace(/\/$/, '')
        }
        storageLabel={
          serverInfo?.storageProvider === 'vercel-blob'
            ? '클라우드 HTTPS 접속 주소'
            : '로컬 Wi-Fi 접속 주소'
        }
        onClose={() => setAccessQrOpen(false)}
      />
    </div>
  );
};

export default App;
