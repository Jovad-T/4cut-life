import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Share2,
  Sparkles,
  Video,
} from 'lucide-react';
import type { SavedFileInfo, SessionManifest } from '../types/booth';

interface MobileDownloadPageProps {
  sessionId: string;
}

function isIOSBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function ensureDownloadUrl(file: SavedFileInfo): string {
  if (file.downloadUrl) return file.downloadUrl;
  if (file.url.includes('blob.vercel-storage.com')) {
    return `${file.url}${file.url.includes('?') ? '&' : '?'}download=1`;
  }
  return file.url;
}

export const MobileDownloadPage: React.FC<MobileDownloadPageProps> = ({ sessionId }) => {
  const [session, setSession] = useState<SessionManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [doneKey, setDoneKey] = useState<string | null>(null);

  // Unlock full native page scrolling on smartphones/tablets when viewing /share/:sessionId
  useEffect(() => {
    document.documentElement.classList.add('allow-page-scroll');
    return () => {
      document.documentElement.classList.remove('allow-page-scroll');
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/sessions/${encodeURIComponent(sessionId)}`)
      .then(async (res) => {
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(
            errBody.error || '촬영 후 30분이 지나 자동 삭제되었거나 만료된 4컷 링크입니다.'
          );
        }
        return res.json();
      })
      .then((data: SessionManifest) => {
        if (active) {
          setSession(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : '불러오기에 실패했습니다.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [sessionId]);

  const handleDownloadFile = async (
    fileKey: 'photo' | 'liveVideo' | 'timelapseVideo',
    fileInfo: SavedFileInfo
  ) => {
    setBusyKey(`dl-${fileKey}`);
    const downloadHref = ensureDownloadUrl(fileInfo);
    const filename = fileInfo.filename || `${sessionId}-${fileKey}`;

    try {
      // On iOS Safari, direct attachment download URL triggers Safari's native Download prompt cleanly
      if (isIOSBrowser()) {
        const a = document.createElement('a');
        a.href = downloadHref;
        a.download = filename;
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setDoneKey(`dl-${fileKey}`);
        window.setTimeout(() => setDoneKey(null), 2200);
        return;
      }

      // On Android / Desktop, fetch as Blob so cross-origin files save cleanly with exact filename
      const res = await fetch(fileInfo.url);
      if (!res.ok) throw new Error('download fetch failed');
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      setDoneKey(`dl-${fileKey}`);
      window.setTimeout(() => setDoneKey(null), 2200);
    } catch {
      // Fallback to direct download URL if CORS/fetch fails
      window.location.href = downloadHref;
    } finally {
      setBusyKey(null);
    }
  };

  const handleNativeShare = async (
    fileKey: 'photo' | 'liveVideo' | 'timelapseVideo',
    fileInfo: SavedFileInfo,
    title: string
  ) => {
    if (!navigator.share) return;
    setBusyKey(`share-${fileKey}`);
    try {
      const res = await fetch(fileInfo.url);
      const blob = await res.blob();
      const file = new File([blob], fileInfo.filename, {
        type: fileInfo.mimeType || blob.type,
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title,
          text: '4CUT LIFE에서 찍은 인생네컷!',
          files: [file],
        });
      } else {
        await navigator.share({
          title,
          url: window.location.href,
        });
      }
    } catch {
      // User cancelled share sheet
    } finally {
      setBusyKey(null);
    }
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#0b0b10] text-white flex flex-col items-center justify-center p-6 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-violet-600 animate-pulse flex items-center justify-center">
          <Sparkles className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-zinc-300">4컷 사진과 영상을 불러오고 있어요...</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#0b0b10] text-white flex flex-col items-center justify-center p-6 text-center gap-3">
        <AlertCircle className="w-12 h-12 text-rose-400" />
        <h1 className="font-black text-xl">링크를 찾을 수 없어요</h1>
        <p className="text-sm text-zinc-400 max-w-xs">{error}</p>
      </div>
    );
  }

  const photo = session.files?.photo;
  const liveVideo = session.files?.liveVideo;
  const timelapseVideo = session.files?.timelapseVideo;
  const canNativeShare = typeof navigator !== 'undefined' && Boolean(navigator.share);
  const ttlMinutes = session.ttlMinutes || 30;
  const expiresMs = session.expiresAt
    ? new Date(session.expiresAt).getTime()
    : new Date(session.createdAt).getTime() + ttlMinutes * 60 * 1000;
  const remainingMinutes = Math.max(1, Math.ceil((expiresMs - Date.now()) / 60000));

  return (
    <div className="min-h-[100dvh] w-full bg-[radial-gradient(circle_at_top,#22143a_0%,#0b0b12_55%)] text-white px-4 py-6 pb-20">
      <div className="max-w-md mx-auto space-y-5">
        {/* Header */}
        <header className="text-center space-y-2 pt-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-pink-500/20 border border-pink-400/40 text-pink-200 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            4CUT LIFE DIGITAL PACK
          </span>
          <h1 className="font-display font-black text-2xl tracking-tight">
            {session.metadata?.caption || '4CUT LIFE'}
          </h1>
          <p className="text-xs text-zinc-400">
            {session.metadata?.frameName || '인생네컷'} ·{' '}
            {session.metadata?.dateLabel || new Date(session.createdAt).toLocaleDateString('ko-KR')}
          </p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[11px] font-bold">
            <Clock className="w-3.5 h-3.5" />
            약 {remainingMinutes}분 후 자동 삭제됩니다 · 지금 바로 저장하세요!
          </div>
        </header>

        {/* Quick Jump Pills (shows all 3 downloadable assets immediately) */}
        <nav className="sticky top-2 z-20 flex items-center justify-center gap-1.5 p-1.5 rounded-2xl bg-[#141422]/90 backdrop-blur-md border border-white/15 shadow-lg">
          {photo && (
            <button
              type="button"
              onClick={() => scrollToSection('pack-photo')}
              className="flex-1 py-2 px-2 rounded-xl bg-white/10 hover:bg-white/18 text-[11px] font-extrabold text-pink-200 active:scale-95 transition"
            >
              📸 4컷 사진
            </button>
          )}
          {liveVideo && (
            <button
              type="button"
              onClick={() => scrollToSection('pack-live')}
              className="flex-1 py-2 px-2 rounded-xl bg-white/10 hover:bg-white/18 text-[11px] font-extrabold text-violet-200 active:scale-95 transition"
            >
              🎬 움직이는 4컷
            </button>
          )}
          {timelapseVideo && (
            <button
              type="button"
              onClick={() => scrollToSection('pack-making')}
              className="flex-1 py-2 px-2 rounded-xl bg-white/10 hover:bg-white/18 text-[11px] font-extrabold text-cyan-200 active:scale-95 transition"
            >
              ⏱️ 메이킹 영상
            </button>
          )}
        </nav>

        {/* 1. High-Res 4-Cut Photo */}
        {photo && (
          <section
            id="pack-photo"
            className="scroll-mt-20 rounded-3xl bg-white/[0.06] border border-white/12 p-4 backdrop-blur-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm">
                <ImageIcon className="w-4 h-4 text-pink-400" />
                4컷 인생 사진
              </div>
              <span className="text-[11px] font-bold text-zinc-400">고화질 JPG</span>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black/60 flex items-center justify-center p-2">
              <img
                src={photo.url}
                alt="4컷 인생 사진"
                className="w-full max-h-[520px] object-contain rounded-xl"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDownloadFile('photo', photo)}
                disabled={busyKey === 'dl-photo'}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-violet-600 font-black text-sm shadow-lg shadow-pink-500/25 active:scale-[0.98] transition disabled:opacity-60"
              >
                {busyKey === 'dl-photo' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : doneKey === 'dl-photo' ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {busyKey === 'dl-photo'
                  ? '저장 중...'
                  : doneKey === 'dl-photo'
                    ? '다운로드 시작됨!'
                    : '사진 저장하기'}
              </button>
              {canNativeShare && (
                <button
                  type="button"
                  onClick={() => handleNativeShare('photo', photo, '4컷 인생 사진')}
                  disabled={busyKey === 'share-photo'}
                  className="flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 font-extrabold text-xs active:scale-95 transition"
                >
                  {busyKey === 'share-photo' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4 text-pink-300" />
                  )}
                  사진첩/공유
                </button>
              )}
            </div>
          </section>
        )}

        {/* 2. Animated 4-Cut Frame Video */}
        {liveVideo && (
          <section
            id="pack-live"
            className="scroll-mt-20 rounded-3xl bg-white/[0.06] border border-white/12 p-4 backdrop-blur-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm">
                <Film className="w-4 h-4 text-violet-400" />
                움직이는 4컷 영상
              </div>
              <span className="text-[11px] font-bold text-zinc-400">LIVE 4CUT</span>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black">
              <video
                src={liveVideo.url}
                controls
                playsInline
                autoPlay
                muted
                loop
                className="w-full max-h-[500px] object-contain"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDownloadFile('liveVideo', liveVideo)}
                disabled={busyKey === 'dl-liveVideo'}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white/12 hover:bg-white/18 border border-white/15 font-extrabold text-sm active:scale-[0.98] transition disabled:opacity-60"
              >
                {busyKey === 'dl-liveVideo' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : doneKey === 'dl-liveVideo' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Download className="w-4 h-4 text-violet-300" />
                )}
                {busyKey === 'dl-liveVideo'
                  ? '저장 중...'
                  : doneKey === 'dl-liveVideo'
                    ? '다운로드 시작됨!'
                    : '움직이는 4컷 저장'}
              </button>
              {canNativeShare && (
                <button
                  type="button"
                  onClick={() => handleNativeShare('liveVideo', liveVideo, '움직이는 4컷 영상')}
                  disabled={busyKey === 'share-liveVideo'}
                  className="flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 font-extrabold text-xs active:scale-95 transition"
                >
                  {busyKey === 'share-liveVideo' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4 text-violet-300" />
                  )}
                  공유
                </button>
              )}
            </div>
          </section>
        )}

        {/* 3. Full Making Timelapse */}
        {timelapseVideo && (
          <section
            id="pack-making"
            className="scroll-mt-20 rounded-3xl bg-white/[0.06] border border-white/12 p-4 backdrop-blur-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-sm">
                <Video className="w-4 h-4 text-cyan-400" />
                촬영 메이킹 타임랩스
              </div>
              <span className="text-[11px] font-bold text-zinc-400">BEHIND VIDEO</span>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black">
              <video
                src={timelapseVideo.url}
                controls
                playsInline
                muted
                loop
                className="w-full max-h-[420px] object-contain"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDownloadFile('timelapseVideo', timelapseVideo)}
                disabled={busyKey === 'dl-timelapseVideo'}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white/12 hover:bg-white/18 border border-white/15 font-extrabold text-sm active:scale-[0.98] transition disabled:opacity-60"
              >
                {busyKey === 'dl-timelapseVideo' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : doneKey === 'dl-timelapseVideo' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Download className="w-4 h-4 text-cyan-300" />
                )}
                {busyKey === 'dl-timelapseVideo'
                  ? '저장 중...'
                  : doneKey === 'dl-timelapseVideo'
                    ? '다운로드 시작됨!'
                    : '메이킹 영상 저장'}
              </button>
              {canNativeShare && (
                <button
                  type="button"
                  onClick={() =>
                    handleNativeShare('timelapseVideo', timelapseVideo, '4컷 촬영 메이킹 영상')
                  }
                  disabled={busyKey === 'share-timelapseVideo'}
                  className="flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 font-extrabold text-xs active:scale-95 transition"
                >
                  {busyKey === 'share-timelapseVideo' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4 text-cyan-300" />
                  )}
                  공유
                </button>
              )}
            </div>
          </section>
        )}

        <p className="text-center text-xs text-zinc-400 leading-relaxed px-3">
          <strong>아이폰(Safari) 저장 팁:</strong> <strong>사진첩/공유</strong> 버튼을 누른 뒤
          &lsquo;이미지 저장&rsquo; 또는 &lsquo;비디오 저장&rsquo;을 누르면 사진 앱에 바로 저장되며,
          사진을 길게 눌러 저장할 수도 있어요!
        </p>
      </div>
    </div>
  );
};
