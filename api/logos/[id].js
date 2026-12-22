import { del, list } from '@vercel/blob';

export default async function handler(req, res) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Vercel Blob 스토리지가 연결되지 않았습니다.' });
  }

  const id = String(req.query?.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!id) {
    return res.status(400).json({ error: '잘못된 로고 ID입니다.' });
  }

  try {
    const urlsToDelete = [];
    const { blobs } = await list({ prefix: `logos/meta/${id}.json`, limit: 5 });
    const metaBlob = blobs.find((b) => b.pathname === `logos/meta/${id}.json`);

    if (metaBlob) {
      urlsToDelete.push(metaBlob.url);
      try {
        const r = await fetch(metaBlob.url);
        if (r.ok) {
          const data = await r.json();
          if (data?.imageUrl && String(data.imageUrl).includes('blob.vercel-storage.com')) {
            urlsToDelete.push(data.imageUrl);
          }
        }
      } catch {
        // ignore metadata fetch failure during delete
      }
    }

    if (urlsToDelete.length > 0) {
      await del(urlsToDelete);
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/logos/:id] Error:', err);
    return res.status(500).json({ error: '로고 삭제 중 오류가 발생했습니다.' });
  }
}
