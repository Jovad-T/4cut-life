import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, Smartphone, X } from 'lucide-react';

interface AccessQrModalProps {
  open: boolean;
  accessUrl: string;
  storageLabel: string;
  onClose: () => void;
}

export const AccessQrModal: React.FC<AccessQrModalProps> = ({
  open,
  accessUrl,
  storageLabel,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !accessUrl) return;
    QRCode.toDataURL(accessUrl, {
      width: 640,
      margin: 2,
      color: { dark: '#111118', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [open, accessUrl]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!accessUrl) return;
    try {
      await navigator.clipboard.writeText(accessUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  // Generates a neat printable booth-entrance QR poster PNG
  const handleDownloadPoster = async () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 900, 1160);
    grad.addColorStop(0, '#171128');
    grad.addColorStop(1, '#0b0b12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 1160);

    // Accent border
    ctx.strokeStyle = 'rgba(255, 77, 141, 0.55)';
    ctx.lineWidth = 8;
    ctx.strokeRect(28, 28, 844, 1104);

    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff85b3';
    ctx.font = '800 28px "Outfit", sans-serif';
    ctx.fillText('TABLET & MOBILE PHOTO BOOTH', 450, 110);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px "Outfit", "Noto Sans KR", sans-serif';
    ctx.fillText('4CUT LIFE', 450, 195);

    ctx.fillStyle = '#d4d4d8';
    ctx.font = '700 30px "Noto Sans KR", sans-serif';
    ctx.fillText('QR을 스캔해 인생 4컷 포토부스에 접속하세요!', 450, 260);

    // White QR card
    const cardX = 175;
    const cardY = 320;
    const cardSize = 550;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardSize, cardSize, 36);
    ctx.fill();

    const qrImg = new Image();
    await new Promise<void>((resolve, reject) => {
      qrImg.onload = () => resolve();
      qrImg.onerror = () => reject();
      qrImg.src = qrDataUrl;
    });
    ctx.drawImage(qrImg, cardX + 35, cardY + 35, cardSize - 70, cardSize - 70);

    // URL & Footer
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '600 24px monospace';
    ctx.fillText(accessUrl, 450, 950);

    ctx.fillStyle = '#f472b6';
    ctx.font = '800 26px "Noto Sans KR", sans-serif';
    ctx.fillText('10컷 촬영 · 베스트 4컷 · 움직이는 4컷 & 메이킹 영상', 450, 1020);

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = '4cut-life-access-qr-poster.png';
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-[#14141e] border border-white/15 shadow-2xl overflow-hidden text-white"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-base leading-tight">포토부스 접속 QR</h2>
              <p className="text-[11px] text-zinc-400">{storageLabel}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/8 hover:bg-white/15 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-xs font-bold">
            <Smartphone className="w-3.5 h-3.5" />
            태블릿 · 스마트폰 카메라로 스캔해 바로 접속
          </div>

          <div className="p-4 rounded-3xl bg-white shadow-2xl shadow-pink-500/20">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="포토부스 접속 QR 코드"
                className="w-56 h-56 sm:w-64 sm:h-64 block"
              />
            ) : (
              <div className="w-56 h-56 flex items-center justify-center text-zinc-500 text-sm">
                QR 생성 중...
              </div>
            )}
          </div>

          <div className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-black/50 border border-white/10 text-xs font-mono text-zinc-300">
            <span className="truncate flex-1 text-left">{accessUrl}</span>
            <button
              type="button"
              onClick={handleCopy}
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

          <button
            type="button"
            onClick={handleDownloadPoster}
            disabled={!qrDataUrl}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-violet-600 hover:brightness-110 font-black text-sm shadow-lg shadow-pink-500/25 active:scale-[0.98] transition"
          >
            <Download className="w-4 h-4" />
            접속 QR 포스터 이미지 저장 (부스 안내판용)
          </button>
        </div>
      </div>
    </div>
  );
};
