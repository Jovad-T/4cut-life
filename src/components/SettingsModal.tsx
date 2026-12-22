import React from 'react';
import { X, Wifi, Camera, SlidersHorizontal, Cloud, MonitorSmartphone } from 'lucide-react';
import type { BoothSettings, ServerInfo } from '../types/booth';
import type { TabletViewportInfo } from '../hooks/useTabletViewport';

interface SettingsModalProps {
  open: boolean;
  settings: BoothSettings;
  serverInfo: ServerInfo | null;
  viewport: TabletViewportInfo;
  onUpdate: (patch: Partial<BoothSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  serverInfo,
  viewport,
  onUpdate,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl bg-[#14141d] border border-white/15 shadow-2xl overflow-hidden text-white">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-pink-400" />
            <h2 className="font-black text-lg">포토부스 설정</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/8 hover:bg-white/15 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Total shots */}
          <div>
            <label className="block text-sm font-bold text-zinc-200 mb-2">
              연속 촬영 장수 (4장 선택용)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([8, 10, 12] as const).map((count) => (
                <button
                  key={count}
                  onClick={() => onUpdate({ totalShots: count })}
                  className={`py-3 rounded-2xl font-extrabold text-sm border transition ${
                    settings.totalShots === count
                      ? 'bg-pink-500/25 border-pink-400 text-pink-200'
                      : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                  }`}
                >
                  {count}장 촬영
                </button>
              ))}
            </div>
          </div>

          {/* Countdown */}
          <div>
            <label className="block text-sm font-bold text-zinc-200 mb-2">
              컷당 카운트다운 시간
            </label>
            <div className="grid grid-cols-4 gap-2">
              {([3, 4, 5, 7] as const).map((sec) => (
                <button
                  key={sec}
                  onClick={() => onUpdate({ countdownSeconds: sec })}
                  className={`py-2.5 rounded-2xl font-extrabold text-sm border transition ${
                    settings.countdownSeconds === sec
                      ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                      : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                  }`}
                >
                  {sec}초
                </button>
              ))}
            </div>
          </div>

          {/* Camera options */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-zinc-200">
              <Camera className="w-4 h-4 text-cyan-300" />
              카메라 옵션
            </div>
            <label className="flex items-center justify-between text-sm text-zinc-300 cursor-pointer">
              <span>셀피 좌우 반전 (거울 모드)</span>
              <input
                type="checkbox"
                checked={settings.mirrorCamera}
                onChange={(e) => onUpdate({ mirrorCamera: e.target.checked })}
                className="w-5 h-5 accent-pink-500"
              />
            </label>
            <label className="flex items-center justify-between text-sm text-zinc-300 cursor-pointer">
              <span>카운트다운 및 셔터 효과음</span>
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => onUpdate({ soundEnabled: e.target.checked })}
                className="w-5 h-5 accent-pink-500"
              />
            </label>
            <label className="flex items-center justify-between text-sm text-zinc-300 cursor-pointer">
              <span>데모 가상 카메라 사용 (웹캠 없을 때)</span>
              <input
                type="checkbox"
                checked={settings.useDemoCamera}
                onChange={(e) => onUpdate({ useDemoCamera: e.target.checked })}
                className="w-5 h-5 accent-violet-500"
              />
            </label>
          </div>

          {/* Screen & Auto Scale Detection */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-200">
                <MonitorSmartphone className="w-4 h-4 text-pink-300" />
                화면 해상도 자동 배율
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] font-mono text-cyan-200">
                {viewport.width}×{viewport.height} · {Math.round(viewport.autoScale * 100)}%
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              감지됨: <strong className="text-zinc-200">{viewport.deviceLabel}</strong> (비율{' '}
              {viewport.aspectRatio}:1 · {viewport.dpr}x HiDPI)
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'auto', label: '자동 최적' },
                  { id: 'compact', label: '90% 작게' },
                  { id: 'normal', label: '100% 기본' },
                  { id: 'large', label: '108% 크게' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdate({ uiScale: opt.id })}
                  className={`py-2 rounded-xl font-extrabold text-xs border transition ${
                    settings.uiScale === opt.id
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                      : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* QR Share URL */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-200">
                <Wifi className="w-4 h-4 text-emerald-400" />
                QR 공유 서버 주소
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[11px] font-bold text-zinc-300">
                <Cloud className="w-3 h-3" />
                {serverInfo?.storageProvider === 'vercel-blob'
                  ? 'Vercel Blob Cloud'
                  : serverInfo?.storageProvider === 'vercel-unconfigured'
                    ? 'Blob 연결 필요'
                    : serverInfo?.storageProvider === 'cloud'
                      ? 'Cloud Storage'
                      : 'Local Wi-Fi Server'}
              </span>
            </div>

            {serverInfo?.recommendedShareBaseUrl && (
              <div className="text-xs text-zinc-400">
                자동 감지된 Wi-Fi 주소:{' '}
                <button
                  type="button"
                  onClick={() => onUpdate({ customShareBaseUrl: '' })}
                  className="font-mono text-emerald-300 underline"
                >
                  {serverInfo.recommendedShareBaseUrl}
                </button>
              </div>
            )}

            <input
              type="url"
              value={settings.customShareBaseUrl}
              onChange={(e) => onUpdate({ customShareBaseUrl: e.target.value })}
              placeholder={
                serverInfo?.recommendedShareBaseUrl || '예: http://192.168.0.10:4000 또는 https://my-booth.trycloudflare.com'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm font-mono text-white placeholder:text-zinc-500 focus:outline-none focus:border-pink-400"
            />
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              비워 두면 같은 Wi-Fi의 자동 감지 IP를 사용합니다. 외부 인터넷(LTE/5G)에서도 QR로
              받으려면 Cloudflare Tunnel·ngrok 주소나 클라우드 도메인을 입력해 주세요.
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 font-bold text-sm active:scale-95 transition"
          >
            설정 완료
          </button>
        </div>
      </div>
    </div>
  );
};
