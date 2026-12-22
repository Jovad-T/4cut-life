import { del, list } from '@vercel/blob';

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
      const { blobs } = await list({ prefix: `sessions/${id}/metadata.json`, limit: 5 });
      const metaBlob = blobs.find((b) => b.pathname === `sessions/${id}/metadata.json`);
      if (!metaBlob) {
        return res.status(404).json({ error: '세션을 찾을 수 없습니다.' });
      }
      const response = await fetch(metaBlob.url);
      if (!response.ok) {
        return res.status(404).json({ error: '세션을 불러올 수 없습니다.' });
      }
      const manifest = await response.json();
      return res.status(200).json(manifest);
    } catch (err) {
      console.error('[GET /api/sessions/:id] Error:', err);
      return res.status(500).json({ error: '세션 조회 중 오류가 발생했습니다.' });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const { blobs } = await list({ prefix: `sessions/${id}/`, limit: 50 });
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
