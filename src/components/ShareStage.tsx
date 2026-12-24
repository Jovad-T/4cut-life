import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Palette,
  QrCode,
  Sparkles,
  Video,
  Wifi,
} from 'lucide-react';
import type { BoothSettings, ServerInfo, SessionManifest } from '../types/booth';

interface ShareStageProps {
  session: SessionManifest | null;
  localAssets: {
    photoUrl: string | null;
    liveVideoUrl: string | null;
    timelapseVideoUrl: string | null;
  };
  settings: BoothSettings;
  serverInfo: ServerInfo | null;
  onEditAgain: () => void;
  onNewSession: () => void;
}

type PreviewAssetTab = 'photo' | 'live' | 'timelapse';

export const ShareStage: React.FC<ShareStageProps> = ({
  session,
  localAssets,
  settings,
  serverInfo,
  onEditAgain,
  onNewSession,
}) => {
  const [activeTab, setActiveTab] = useState<PreviewAssetTab>('photo');
  const [qrDataUrl, setQrDataUrl] = useState<string>(session?.qrDataUrl || '');
  const [copied, setCopied] = useState(false);

  const photoSrc = session?.files?.photo?.url || localAssets.photoUrl;
  const liveVideoSrc = session?.files?.liveVideo?.url || localAssets.liveVideoUrl;
  const timelapseSrc = session?.files?.timelapseVideo?.url || localAssets.timelapseVideoUrl;

  const baseUrl = (
    settings.customShareBaseUrl ||
    serverInfo?.recommendedShareBaseUrl ||
    window.location.origin
  ).replace(/\/$/, '');

  const shareUrl = session?.sharePath
    ? `${baseUrl}${session.sharePath}`
    : session?.shareUrl || '';

  useEffect(() => {
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 520,
      margin: 2,
      color: { dark: '#111118', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [shareUrl]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#0b0b10] text-white overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-black text-base sm:text-lg leading-tight">
              완성되었어요! QR로 사진과 영상을 받아가세요
            </h1>
            <p className="text-xs text-zinc-400">
              4컷 사진 + 움직이는 4컷 + 촬영 메이킹 타임랩스 3종 세트
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onEditAgain}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs sm:text-sm font-bold active:scale-95 transition"
          >
            <Palette className="w-4 h-4 text-pink-300" />
            프레임 다시 꾸미기
          </button>
          <button
            onClick={onNewSession}
            className="flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 hover:brightness-110 text-xs sm:text-sm font-black shadow-lg shadow-pink-500/25 active:scale-95 transition"
          >
            <Camera className="w-4 h-4" />
            새로 촬영하기
          </button>
        </div>
      </header>

      {/* Content Split */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 pb-12">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 3 Media Showcase */}
          <section className="lg:col-span-7 flex flex-col bg-white/[0.04] border border-white/10 rounded-3xl p-4 sm:p-5">
            {/* Asset Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 mb-4">
              <button
                onClick={() => setActiveTab('photo')}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                  activeTab === 'photo'
                    ? 'bg-white text-black shadow'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <ImageIcon className="w-4 h-4" />
                4컷 사진
              </button>
              <button
                onClick={() => setActiveTab('live')}
                disabled={!liveVideoSrc}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition disabled:opacity-35 ${
                  activeTab === 'live'
                    ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Film className="w-4 h-4" />
                움직이는 4컷
              </button>
              <button
                onClick={() => setActiveTab('timelapse')}
                disabled={!timelapseSrc}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition disabled:opacity-35 ${
                  activeTab === 'timelapse'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Video className="w-4 h-4" />
                메이킹 영상
              </button>
            </div>

            {/* Active Preview Stage */}
            <div className="w-full min-h-[360px] max-h-[58vh] rounded-2xl bg-black/60 border border-white/10 flex items-center justify-center overflow-hidden p-3">
              {activeTab === 'photo' && photoSrc && (
                <img
                  src={photoSrc}
                  alt="완성된 4컷 사진"
                  className="max-h-[54vh] max-w-full object-contain rounded-lg shadow-2xl"
                />
              )}

              {activeTab === 'live' && liveVideoSrc && (
                <video
                  key={liveVideoSrc}
                  src={liveVideoSrc}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="max-h-[54vh] max-w-full object-contain rounded-lg shadow-2xl"
                />
              )}

              {activeTab === 'timelapse' && timelapseSrc && (
                <video
                  key={timelapseSrc}
                  src={timelapseSrc}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="max-h-[54vh] max-w-full object-contain rounded-lg shadow-2xl"
                />
              )}
            </div>

            {/* Direct Tablet Download Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
              {photoSrc && (
                <a
                  href={session?.files?.photo?.downloadUrl || photoSrc}
                  download={session?.files?.photo?.filename || `${session?.sessionId || '4cut'}-photo.jpg`}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/12 text-xs font-extrabold transition"
                >
                  <Download className="w-4 h-4 text-pink-300" />
                  사진 직접 저장
                </a>
              )}
              {liveVideoSrc && (
                <a
                  href={session?.files?.liveVideo?.downloadUrl || liveVideoSrc}
                  download={
                    session?.files?.liveVideo?.filename ||
                    `${session?.sessionId || '4cut'}-live.mp4`
                  }
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/12 text-xs font-extrabold transition"
                >
                  <Download className="w-4 h-4 text-violet-300" />
                  움직이는 4컷 저장
                </a>
              )}
              {timelapseSrc && (
                <a
                  href={session?.files?.timelapseVideo?.downloadUrl || timelapseSrc}
                  download={
                    session?.files?.timelapseVideo?.filename ||
                    `${session?.sessionId || '4cut'}-making.mp4`
                  }
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/12 text-xs font-extrabold transition"
                >
                  <Download className="w-4 h-4 text-cyan-300" />
                  메이킹 영상 저장
                </a>
              )}
            </div>
          </section>

          {/* Right: QR Distribution Card */}
          <section className="lg:col-span-5 flex flex-col items-center text-center bg-gradient-to-b from-white/[0.08] to-white/[0.03] border border-white/15 rounded-3xl p-6 shadow-2xl">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-pink-500/20 border border-pink-400/40 text-pink-200 text-xs font-extrabold mb-4">
              <QrCode className="w-3.5 h-3.5" />
              스마트폰 카메라로 스캔하세요
            </div>

            {qrDataUrl ? (
              <div className="p-4 rounded-3xl bg-white shadow-2xl shadow-pink-500/20 mb-4">
                <img
                  src={qrDataUrl}
                  alt="다운로드 QR 코드"
                  className="w-56 h-56 sm:w-64 sm:h-64 block"
                />
              </div>
            ) : (
              <div className="w-60 h-60 rounded-3xl bg-white/10 flex flex-col items-center justify-center text-zinc-400 text-sm p-4 mb-4">
                로컬 서버에 연결할 수 없어 오프라인 모드로 저장되었습니다. 왼쪽 버튼으로 직접
                저장해 주세요.
              </div>
            )}

            <h2 className="font-black text-xl mb-1.5">사진 + 영상 3종 한 번에 받기</h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed mb-5 max-w-sm">
              QR을 찍으면 모바일 전용 다운로드 페이지가 열리며, 고화질 4컷 사진·움직이는
              4컷·메이킹 타임랩스를 모두 저장할 수 있어요.
            </p>

            {shareUrl && (
              <div className="w-full space-y-2.5">
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-black/50 border border-white/10 text-xs font-mono text-zinc-300">
                  <span className="truncate flex-1 text-left">{shareUrl}</span>
                  <button
                    onClick={handleCopyLink}
                    className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-sans font-bold"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        복사됨
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        복사
                      </>
                    )}
                  </button>
                </div>

                <a
                  href={session?.sharePath || shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/15 text-sm font-bold transition"
                >
                  <ExternalLink className="w-4 h-4 text-cyan-300" />
                  모바일 다운로드 페이지 미리보기
                </a>
              </div>
            )}

            <div className="mt-4 w-full rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3.5 flex items-start gap-2.5 text-left">
              <Clock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-100/90 leading-relaxed">
                <strong>{session?.ttlMinutes || 30}분 자동 정리 안내:</strong> 원활한 축제 운영을
                위해 촬영 후 <strong>{session?.ttlMinutes || 30}분</strong>이 지나면 서버에서 자동
                삭제됩니다. QR 스캔 후 바로 스마트폰에 저장해 주세요!
              </p>
            </div>

            <div className="mt-2.5 w-full rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-3.5 flex items-start gap-2.5 text-left">
              <Wifi className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-emerald-100/85 leading-relaxed">
                {serverInfo?.storageProvider === 'vercel-blob' ? (
                  <>
                    <strong>클라우드 QR 공유 활성화:</strong> Wi-Fi와 LTE/5G 어디서나 스마트폰
                    카메라로 QR을 스캔해 사진과 영상을 바로 저장할 수 있어요.
                  </>
                ) : (
                  <>
                    <strong>Wi-Fi 공유 안내:</strong> 태블릿(서버)과 같은 Wi-Fi에 연결된
                    스마트폰에서 바로 열립니다. 외부 LTE/5G로도 공유하려면 Vercel 배포 또는 홈
                    설정에서 공개 URL을 지정하세요.
                  </>
                )}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
