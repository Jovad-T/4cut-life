import crypto from 'node:crypto';
import { list, put } from '@vercel/blob';

function parseBody(req) {
  if (!req.body) return {};
  return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
}

export default async function handler(req, res) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    if (req.method === 'GET') {
      return res.status(200).json({ logos: [], blobConfigured: false });
    }
    return res.status(503).json({ error: 'Vercel Blob 스토리지가 연결되지 않았습니다.' });
  }

  if (req.method === 'GET') {
    try {
      const { blobs } = await list({ prefix: 'logos/meta/', limit: 100 });
      const logos = (
        await Promise.all(
          blobs.map(async (blob) => {
            try {
              const r = await fetch(blob.url);
              if (!r.ok) return null;
              return await r.json();
            } catch {
              return null;
            }
          })
        )
      ).filter(Boolean);

      logos.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return res.status(200).json({ logos });
    } catch (err) {
      console.error('[GET /api/logos] Error:', err);
      return res.status(500).json({ error: '등록된 로고 목록을 불러오지 못했습니다.' });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = parseBody(req);
      if (!body.imageUrl) {
        return res.status(400).json({ error: '교표 이미지 URL이 필요합니다.' });
      }

      const id = String(
        body.id || `logo-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`
      ).replace(/[^a-zA-Z0-9_-]/g, '');
      const name = String(body.name || '학교 교표').trim().slice(0, 32) || '학교 교표';
      const caption = String(body.caption || name).trim().slice(0, 36) || name;
      const layoutMode = body.layoutMode === 'image-only' ? 'image-only' : 'emblem-text';
      const circleBadge = body.circleBadge !== false;

      const record = {
        id,
        name,
        caption,
        imageUrl: String(body.imageUrl),
        layoutMode,
        circleBadge,
        createdAt: new Date().toISOString(),
      };

      await put(`logos/meta/${id}.json`, JSON.stringify(record, null, 2), {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
        cacheControlMaxAge: 60,
      });

      return res.status(201).json({ logo: record });
    } catch (err) {
      console.error('[POST /api/logos] Error:', err);
      return res.status(500).json({ error: '교표 등록 중 오류가 발생했습니다.' });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
