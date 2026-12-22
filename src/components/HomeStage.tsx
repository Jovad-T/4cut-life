import React from 'react';
import {
  Camera,
  Film,
  Maximize2,
  QrCode,
  Settings,
  Sparkles,
  Wifi,
  History,
} from 'lucide-react';
import type { BoothSettings, ServerInfo } from '../types/booth';

interface HomeStageProps {
  settings: BoothSettings;
  serverInfo: ServerInfo | null;
  onStart: () => void;
  onStartDemo: () => void;
  onOpenAccessQr: () => void;
  onOpenSettings: () => void;
  onOpenGallery: () => void;
}

export const HomeStage: React.FC<HomeStageProps> = ({
  settings,
  serverInfo,
  onStart,
  onStartDemo,
  onOpenAccessQr,
  onOpenSettings,
  onOpenGallery,
}) => {
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const activeShareUrl = settings.customShareBaseUrl || serverInfo?.recommendedShareBaseUrl;

  return (
    <div className="relative h-full w-full overflow-y-auto bg-[#09090f] text-white flex flex-col">
      {/* Ambient studio lighting background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-pink-600/20 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 w-[460px] h-[460px] rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="absolute -bottom-32 left-1/3 w-[380px] h-[380px] rounded-full bg-cyan-500/15 blur-[120px]" />
      </div>

      {/* Top utility header */}
      <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-500 via-fuchsia-500 to-violet-600 flex items-center justify-center shadow-lg shadow-pink-500/30 font-display font-black text-lg">
            4C
          </div>
          <div>
            <div className="font-display font-black text-lg tracking-tight leading-none">
              4CUT LIFE
            </div>
            <div className="text-[11px] text-zinc-400 font-medium mt-0.5">
              TABLET PHOTO BOOTH
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeShareUrl && (
            <div className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-xs text-zinc-300">
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-mono">{activeShareUrl}</span>
            </div>
          )}
          <button
            onClick={onOpenAccessQr}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500/25 to-violet-500/25 hover:from-cyan-500/35 hover:to-violet-500/35 border border-cyan-400/40 text-xs sm:text-sm font-extrabold text-cyan-100 active:scale-95 transition"
          >
            <QrCode className="w-4 h-4 text-cyan-300" />
            접속 QR
          </button>
          <button
            onClick={onOpenGallery}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-xs sm:text-sm font-bold active:scale-95 transition"
          >
            <History className="w-4 h-4 text-pink-300" />
            최근 촬영함
          </button>
          <button
            onClick={toggleFullscreen}
            title="태블릿 전체화면"
            className="p-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 active:scale-95 transition"
          >
            <Maximize2 className="w-4 h-4 text-zinc-200" />
          </button>
          <button
            onClick={onOpenSettings}
            title="키오스크 설정"
            className="p-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 active:scale-95 transition"
          >
            <Settings className="w-4 h-4 text-zinc-200" />
          </button>
        </div>
      </header>

      {/* Main Hero */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-10 py-6 text-center max-w-5xl mx-auto w-full">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.07] border border-white/15 text-xs sm:text-sm font-bold text-pink-200 mb-6">
          <Sparkles className="w-4 h-4 text-pink-400" />
          10컷 촬영 · 베스트 4컷 선택 · 움직이는 4컷 &amp; 메이킹 타임랩스 QR 즉시 배포
        </div>

        <h1 className="font-display font-black text-4xl sm:text-6xl lg:text-7xl tracking-tight leading-[1.12] mb-5 text-balance break-keep">
          우리만의{' '}
          <span className="bg-gradient-to-r from-pink-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
            인생 4컷
          </span>
          을
          <br />
          사진과 영상으로 한 번에!
        </h1>

        <p className="text-zinc-400 text-sm sm:text-lg max-w-3xl leading-relaxed mb-9 break-keep">
          {settings.totalShots}장 연속으로 자유롭게 포즈를 찍고,
          <br className="hidden sm:inline" /> 마음에 드는 4컷을 골라 프레임과 스티커로 꾸며보세요.
          <br className="hidden sm:inline" /> 완성된 4컷 사진, 움직이는 라이브 4컷, 전체 촬영
          메이킹 영상까지
          <br className="hidden sm:inline" /> QR 코드 하나로 스마트폰에 바로 저장할 수 있어요.
        </p>

        {/* Primary CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto mb-10">
          <button
            onClick={onStart}
            className="w-full sm:w-auto flex items-center justify-center gap-3 px-10 py-5 rounded-3xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-600 hover:brightness-110 font-black text-xl shadow-2xl shadow-pink-500/35 active:scale-[0.97] transition"
          >
            <Camera className="w-6 h-6" />
            촬영 시작하기 ({settings.totalShots}컷)
          </button>

          <button
            onClick={onStartDemo}
            className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-7 py-5 rounded-3xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 font-bold text-base active:scale-[0.97] transition"
          >
            <Sparkles className="w-5 h-5 text-cyan-300" />
            카메라 없이 데모 체험
          </button>
        </div>

        {/* 3 Feature Highlight Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full text-left">
          <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-5 backdrop-blur-sm">
            <div className="w-11 h-11 rounded-2xl bg-pink-500/20 text-pink-300 flex items-center justify-center mb-3">
              <Camera className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base mb-1">10장 찍고 베스트 4장 픽</h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              여유롭게 {settings.totalShots}컷을 찍고, 가장 잘 나온 4컷을 원하는 순서대로 배치해요.
            </p>
          </div>

          <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-5 backdrop-blur-sm">
            <div className="w-11 h-11 rounded-2xl bg-violet-500/20 text-violet-300 flex items-center justify-center mb-3">
              <Film className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base mb-1">움직이는 4컷 + 메이킹 영상</h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              프레임 안에서 4컷이 동시에 움직이는 영상과 전체 촬영 타임랩스를 자동 생성해요.
            </p>
          </div>

          <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-5 backdrop-blur-sm">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center mb-3">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base mb-1">QR 스캔으로 즉시 다운로드</h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              사진과 두 가지 영상을 하나의 모바일 페이지로 묶어 QR 코드로 바로 배포해요.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
