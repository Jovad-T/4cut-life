import React, { useEffect, useState } from 'react';
import { History, QrCode, Trash2, X } from 'lucide-react';
import type { SessionManifest } from '../types/booth';

interface GalleryModalProps {
  open: boolean;
  onClose: () => void;
  onSelectSession: (session: SessionManifest) => void;
}

export const GalleryModal: React.FC<GalleryModalProps> = ({
  open,
  onClose,
  onSelectSession,
}) => {
  const [sessions, setSessions] = useState<SessionManifest[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch('/api/sessions?limit=24')
      .then((r) => r.json())
      .then((data) => setSessions(data.sessions || []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [open]);

  const handleDelete = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    try {
      await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
      setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-3xl bg-[#14141d] border border-white/15 shadow-2xl overflow-hidden text-white flex flex-col max-h-[82vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-pink-400" />
            <h2 className="font-black text-lg">최근 촬영함 (QR 다시 열기)</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/8 hover:bg-white/15 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="py-16 text-center text-sm text-zinc-400">불러오는 중...</div>
          ) : sessions.length === 0 ? (
            <div className="py-16 text-center text-sm text-zinc-400">
              아직 저장된 4컷 촬영 기록이 없습니다.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {sessions.map((item) => (
                <div
                  key={item.sessionId}
                  onClick={() => {
                    onSelectSession({
                      ...item,
                      sharePath: `/share/${item.sessionId}`,
                    });
                    onClose();
                  }}
                  className="group relative rounded-2xl bg-white/[0.05] border border-white/10 hover:border-pink-400/50 overflow-hidden cursor-pointer transition"
                >
                  <div className="aspect-[3/4] bg-black/50 flex items-center justify-center p-2">
                    {item.files?.photo?.url ? (
                      <img
                        src={item.files.photo.url}
                        alt={item.sessionId}
                        className="w-full h-full object-contain rounded"
                      />
                    ) : (
                      <span className="text-xs text-zinc-500">미리보기 없음</span>
                    )}
                  </div>
                  <div className="p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">
                        {item.metadata?.caption || '4CUT LIFE'}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {new Date(item.createdAt).toLocaleString('ko-KR')}
                      </div>
                    </div>
                    <QrCode className="w-4 h-4 text-pink-300 shrink-0" />
                  </div>
                  <button
                    onClick={(e) => handleDelete(e, item.sessionId)}
                    title="삭제"
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-zinc-300 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
