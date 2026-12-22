import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Film,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import type { CapturedShot } from '../types/booth';

interface SelectStageProps {
  shots: CapturedShot[];
  selectedIds: string[];
  timelapseStatus: 'idle' | 'encoding' | 'ready' | 'unavailable';
  onChangeSelection: (ids: string[]) => void;
  onRetake: () => void;
  onNext: () => void;
}

export const SelectStage: React.FC<SelectStageProps> = ({
  shots,
  selectedIds,
  timelapseStatus,
  onChangeSelection,
  onRetake,
  onNext,
}) => {
  const [previewLiveClips, setPreviewLiveClips] = useState(false);

  const toggleShot = (id: string) => {
    const exists = selectedIds.includes(id);
    if (exists) {
      onChangeSelection(selectedIds.filter((item) => item !== id));
    } else if (selectedIds.length < 4) {
      onChangeSelection([...selectedIds, id]);
    }
  };

  const handleAutoPick = () => {
    const shuffled = [...shots].sort(() => Math.random() - 0.5);
    onChangeSelection(shuffled.slice(0, 4).map((s) => s.id));
  };

  const handleClear = () => {
    onChangeSelection([]);
  };

  const selectedShots = selectedIds
    .map((id) => shots.find((s) => s.id === id))
    .filter((s): s is CapturedShot => Boolean(s));

  const isReady = selectedShots.length === 4;

  return (
    <div className="flex h-full w-full flex-col bg-[#0b0b10] text-white overflow-hidden">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onRetake}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 active:scale-95 transition text-sm font-bold"
          >
            <RotateCcw className="w-4 h-4" />
            다시 찍기
          </button>
          <div>
            <h1 className="font-black text-base sm:text-lg leading-tight">
              마음에 드는 <span className="text-pink-400">4컷</span>을 순서대로 골라주세요
            </h1>
            <p className="text-xs text-zinc-400">
              총 {shots.length}장 촬영됨 · 선택한 순서대로 1~4번 프레임에 들어가요
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Background timelapse indicator */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs font-bold">
            <Film className="w-3.5 h-3.5 text-violet-300" />
            {timelapseStatus === 'encoding' && (
              <span className="text-amber-300">메이킹 타임랩스 생성 중...</span>
            )}
            {timelapseStatus === 'ready' && (
              <span className="text-emerald-300">메이킹 영상 준비 완료 ✨</span>
            )}
            {timelapseStatus === 'idle' && <span className="text-zinc-400">메이킹 대기 중</span>}
            {timelapseStatus === 'unavailable' && <span className="text-zinc-400">스틸 모드</span>}
          </div>

          <button
            onClick={() => setPreviewLiveClips((v) => !v)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition active:scale-95 ${
              previewLiveClips
                ? 'bg-pink-500/25 border-pink-400 text-pink-200'
                : 'bg-white/6 border-white/10 text-zinc-300 hover:bg-white/12'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            {previewLiveClips ? '움직이는 컷 재생 중' : '라이브 클립 보기'}
          </button>

          <button
            onClick={handleAutoPick}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold active:scale-95 transition"
          >
            <Shuffle className="w-3.5 h-3.5 text-cyan-300" />
            랜덤 4장
          </button>

          {selectedIds.length > 0 && (
            <button
              onClick={handleClear}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-white/6 hover:bg-rose-500/20 border border-white/10 text-xs font-bold text-zinc-300 hover:text-rose-200 active:scale-95 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              초기화
            </button>
          )}
        </div>
      </header>

      {/* Photo Grid */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 max-w-6xl mx-auto">
          {shots.map((shot, idx) => {
            const orderIdx = selectedIds.indexOf(shot.id);
            const isSelected = orderIdx !== -1;
            const isMaxReached = !isSelected && selectedIds.length >= 4;

            return (
              <button
                key={shot.id}
                type="button"
                onClick={() => toggleShot(shot.id)}
                disabled={isMaxReached}
                className={`group relative aspect-[4/3] rounded-2xl overflow-hidden border-2 transition-all text-left active:scale-[0.97] ${
                  isSelected
                    ? 'border-pink-400 ring-4 ring-pink-500/25 shadow-xl shadow-pink-500/20 scale-[1.01]'
                    : isMaxReached
                      ? 'border-white/10 opacity-45 cursor-not-allowed'
                      : 'border-white/12 hover:border-white/35'
                }`}
              >
                {previewLiveClips && shot.clipUrl ? (
                  <video
                    src={shot.clipUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={shot.photoDataUrl}
                    alt={`촬영 컷 ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Shot index label */}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-black/65 backdrop-blur-sm text-[11px] font-black text-zinc-200">
                  #{idx + 1}
                </span>

                {/* Live badge */}
                {shot.clipUrl && (
                  <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/65 text-[10px] font-extrabold text-pink-300">
                    LIVE
                  </span>
                )}

                {/* Order selection badge */}
                {isSelected ? (
                  <div className="absolute inset-0 bg-pink-500/15 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-500 to-violet-600 border-2 border-white shadow-lg flex items-center justify-center font-display font-black text-2xl">
                      {orderIdx + 1}
                    </div>
                  </div>
                ) : (
                  <div className="absolute top-2 right-2 w-7 h-7 rounded-full border-2 border-white/60 bg-black/30 flex items-center justify-center opacity-70 group-hover:opacity-100">
                    <Check className="w-3.5 h-3.5 text-transparent" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </main>

      {/* Bottom Selected 4-Cut Dock */}
      <footer className="shrink-0 border-t border-white/10 bg-[#111118]/95 backdrop-blur-xl px-4 sm:px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* 4 Slots preview */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-center sm:justify-start">
            {[0, 1, 2, 3].map((slotIdx) => {
              const shot = selectedShots[slotIdx];
              return (
                <div
                  key={slotIdx}
                  onClick={() => shot && toggleShot(shot.id)}
                  className={`relative w-20 sm:w-24 aspect-[4/3] rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                    shot
                      ? 'border-pink-400 bg-zinc-900'
                      : 'border-dashed border-white/20 bg-white/[0.03]'
                  }`}
                >
                  {shot ? (
                    <>
                      <img
                        src={shot.photoDataUrl}
                        alt={`선택 ${slotIdx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-pink-500 text-[11px] font-black flex items-center justify-center">
                        {slotIdx + 1}
                      </span>
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-extrabold text-zinc-500">
                      {slotIdx + 1}번 컷
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Next Button */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onRetake}
              className="sm:hidden px-4 py-3.5 rounded-2xl bg-white/8 text-sm font-bold"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              disabled={!isReady}
              onClick={onNext}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-black text-base transition active:scale-95 ${
                isReady
                  ? 'bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-600 shadow-xl shadow-pink-500/30 hover:brightness-110 text-white'
                  : 'bg-white/10 text-zinc-500 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-5 h-5" />
              {isReady
                ? '프레임 꾸미러 가기'
                : `${4 - selectedShots.length}장 더 선택해 주세요`}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
