import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Download,
  Film,
  Image as ImageIcon,
  Share2,
  Sparkles,
  Video,
} from 'lucide-react';
import type { SessionManifest } from '../types/booth';

interface MobileDownloadPageProps {
  sessionId: string;
}

export const MobileDownloadPage: React.FC<MobileDownloadPageProps> = ({ sessionId }) => {
  const [session, setSession] = useState<SessionManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sharingKey, setSharingKey] = useState<string | null>(null);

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

  const handleNativeShare = async (fileKey: 'photo' | 'liveVideo' | 'timelapseVideo', title: string) => {
    const fileInfo = session?.files?.[fileKey];
    if (!fileInfo || !navigator.share) return;

    setSharingKey(fileKey);
    try {
      const res = await fetch(fileInfo.url);
      const blob = await res.blob();
      const file = new File([blob], fileInfo.filename, { type: fileInfo.mimeType });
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
      setSharingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#0b0b10] text-white flex flex-col items-center justify-center p-6 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-violet-600 animate-pulse flex items-center justify-center">
          <Sparkles className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-zinc-300">4컷 사진과 영상을 불러오고 있어요...</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen w-full bg-[#0b0b10] text-white flex flex-col items-center justify-center p-6 text-center gap-3">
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
    <div className="min-h-screen w-full bg-[radial-gradient(circle_at_top,#22143a_0%,#0b0b12_55%)] text-white px-4 py-6 pb-14 overflow-y-auto">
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

        {/* 1. High-Res 4-Cut Photo */}
        {photo && (
          <section className="rounded-3xl bg-white/[0.06] border border-white/12 p-4 backdrop-blur-md space-y-3">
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
              <a
                href={photo.downloadUrl}
                download={photo.filename}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-violet-600 font-black text-sm shadow-lg shadow-pink-500/25 active:scale-[0.98] transition"
              >
                <Download className="w-4 h-4" />
                사진 저장하기
              </a>
              {canNativeShare && (
                <button
                  onClick={() => handleNativeShare('photo', '4컷 인생 사진')}
                  disabled={sharingKey === 'photo'}
                  className="px-4 py-3.5 rounded-2xl bg-white/12 border border-white/15 font-bold text-sm active:scale-95 transition"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>
        )}

        {/* 2. Animated 4-Cut Frame Video */}
        {liveVideo && (
          <section className="rounded-3xl bg-white/[0.06] border border-white/12 p-4 backdrop-blur-md space-y-3">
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
              <a
                href={liveVideo.downloadUrl}
                download={liveVideo.filename}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white/12 hover:bg-white/18 border border-white/15 font-extrabold text-sm active:scale-[0.98] transition"
              >
                <Download className="w-4 h-4 text-violet-300" />
                움직이는 4컷 저장
              </a>
              {canNativeShare && (
                <button
                  onClick={() => handleNativeShare('liveVideo', '움직이는 4컷 영상')}
                  disabled={sharingKey === 'liveVideo'}
                  className="px-4 py-3.5 rounded-2xl bg-white/12 border border-white/15 font-bold text-sm active:scale-95 transition"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>
        )}

        {/* 3. Full Making Timelapse */}
        {timelapseVideo && (
          <section className="rounded-3xl bg-white/[0.06] border border-white/12 p-4 backdrop-blur-md space-y-3">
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
              <a
                href={timelapseVideo.downloadUrl}
                download={timelapseVideo.filename}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white/12 hover:bg-white/18 border border-white/15 font-extrabold text-sm active:scale-[0.98] transition"
              >
                <Download className="w-4 h-4 text-cyan-300" />
                메이킹 영상 저장
              </a>
              {canNativeShare && (
                <button
                  onClick={() => handleNativeShare('timelapseVideo', '4컷 촬영 메이킹 영상')}
                  disabled={sharingKey === 'timelapseVideo'}
                  className="px-4 py-3.5 rounded-2xl bg-white/12 border border-white/15 font-bold text-sm active:scale-95 transition"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>
        )}

        <p className="text-center text-xs text-zinc-500 leading-relaxed px-3">
          아이폰(Safari)에서는 사진 이미지를 길게 눌러 &lsquo;사진에 저장&rsquo;하거나, 공유 버튼으로
          바로 앨범에 저장할 수 있어요.
        </p>
      </div>
    </div>
  );
};
