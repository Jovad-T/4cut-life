import { del, head, list } from '@vercel/blob';

const SESSION_TTL_MINUTES = Math.max(5, Number(process.env.SESSION_TTL_MINUTES || 30));
const SESSION_TTL_MS = SESSION_TTL_MINUTES * 60 * 1000;

export default async function handler(req, res) {
  const id = String(req.query?.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!id) {
    return res.status(400).json({ error: '잘못된 세션 ID입니다.' });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Vercel Blob 스토리지가 연결되지 않았습니다.' });
  }

  if (req.method === 'GET') {
    try {
      // Use `head()` (Simple Operation) instead of `list()` (Advanced Operation) to preserve quota!
      let metaBlob;
      try {
        metaBlob = await head(`sessions/${id}/metadata.json`);
      } catch {
        return res.status(404).json({ error: '촬영 후 30분이 지나 자동 삭제되었거나 존재하지 않는 링크입니다.' });
      }

      const response = await fetch(metaBlob.url);
      if (!response.ok) {
        return res.status(404).json({ error: '세션을 불러올 수 없습니다.' });
      }
      const manifest = await response.json();

      // Check 30-minute expiration
      const createdMs = new Date(manifest.createdAt || metaBlob.uploadedAt).getTime();
      const expiresMs = manifest.expiresAt
        ? new Date(manifest.expiresAt).getTime()
        : createdMs + SESSION_TTL_MS;

      if (Date.now() > expiresMs) {
        // Clean up expired session files directly using manifest URLs (no list() needed!)
        const urlsToDelete = [metaBlob.url];
        for (const key of ['photo', 'liveVideo', 'timelapseVideo']) {
          const fileUrl = manifest.files?.[key]?.url;
          if (fileUrl) urlsToDelete.push(fileUrl);
        }
        await del(urlsToDelete).catch(() => {});
        return res.status(410).json({
          error: `촬영 후 ${SESSION_TTL_MINUTES}분이 지나 자동 삭제된 4컷 링크입니다.`,
        });
      }

      return res.status(200).json(manifest);
    } catch (err) {
      console.error('[GET /api/sessions/:id] Error:', err);
      return res.status(500).json({ error: '세션 조회 중 오류가 발생했습니다.' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const { blobs } = await list({ prefix: `sessions/${id}/`, limit: 20 });
      if (blobs.length > 0) {
        await del(blobs.map((b) => b.url));
      }
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('[DELETE /api/sessions/:id] Error:', err);
      return res.status(500).json({ error: '세션 삭제에 실패했습니다.' });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
