import crypto from 'node:crypto';
import { del, list, put } from '@vercel/blob';
import QRCode from 'qrcode';

const SESSION_TTL_MINUTES = Math.max(5, Number(process.env.SESSION_TTL_MINUTES || 30));
const SESSION_TTL_MS = SESSION_TTL_MINUTES * 60 * 1000;
const CLEANUP_INTERVAL_MS = 3 * 60 * 1000; // throttle list() cleanup to at most once every 3 minutes
let lastCleanupAt = 0;

function parseBody(req) {
  if (!req.body) return {};
  return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
}

function getBaseUrl(req, customShareBaseUrl) {
  if (customShareBaseUrl) return String(customShareBaseUrl).replace(/\/$/, '');
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return host ? `${proto}://${host}` : '';
}

function generateSessionId() {
  const now = new Date();
  const ymd = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = crypto.randomBytes(3).toString('hex');
  return `4cut-${ymd}-${rand}`;
}

/**
 * Deletes session blobs older than SESSION_TTL_MINUTES (default 30 min).
 * Never touches `logos/` (registered school emblems stay permanent).
 * Throttled to minimize Vercel Blob `list()` Advanced Operations.
 */
async function maybeCleanupExpiredSessions(force = false) {
  const now = Date.now();
  if (!force && now - lastCleanupAt < CLEANUP_INTERVAL_MS) return 0;
  lastCleanupAt = now;

  try {
    const cutoff = now - SESSION_TTL_MS;
    const { blobs } = await list({ prefix: 'sessions/', limit: 500 });
    const expiredUrls = blobs
      .filter((b) => new Date(b.uploadedAt).getTime() < cutoff)
      .map((b) => b.url);

    if (expiredUrls.length > 0) {
      await del(expiredUrls);
    }
    return expiredUrls.length;
  } catch (err) {
    console.warn('[AutoCleanup] Warning:', err);
    return 0;
  }
}

export default async function handler(req, res) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    if (req.method === 'GET') {
      return res.status(200).json({ sessions: [], blobConfigured: false });
    }
    return res.status(503).json({
      error: 'Vercel Blob 스토리지가 아직 연결되지 않았습니다.',
    });
  }

  if (req.method === 'GET') {
    try {
      const limit = Math.min(Number(req.query?.limit) || 30, 100);
      const now = Date.now();
      const cutoff = now - SESSION_TTL_MS;
      const { blobs } = await list({ prefix: 'sessions/', limit: 500 });

      // Opportunistically delete expired session files (0 ops for del!)
      const expiredUrls = blobs
        .filter((b) => new Date(b.uploadedAt).getTime() < cutoff)
        .map((b) => b.url);
      if (expiredUrls.length > 0) {
        lastCleanupAt = now;
        await del(expiredUrls).catch(() => {});
      }

      const metaBlobs = blobs
        .filter(
          (b) =>
            b.pathname.endsWith('/metadata.json') &&
            new Date(b.uploadedAt).getTime() >= cutoff
        )
        .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
        .slice(0, limit);

      const sessions = (
        await Promise.all(
          metaBlobs.map(async (blob) => {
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

      sessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return res.status(200).json({ sessions, ttlMinutes: SESSION_TTL_MINUTES });
    } catch (err) {
      console.error('[GET /api/sessions] Error:', err);
      return res.status(500).json({ error: '세션 목록을 불러올 수 없습니다.' });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = parseBody(req);
      const sessionId = String(body.sessionId || generateSessionId()).replace(/[^a-zA-Z0-9_-]/g, '');
      const files = body.files || {};

      if (!files.photo && !files.liveVideo && !files.timelapseVideo) {
        return res.status(400).json({ error: '최소 1개 이상의 파일 정보가 필요합니다.' });
      }

      const normalizedFiles = {};
      for (const key of ['photo', 'liveVideo', 'timelapseVideo']) {
        const info = files[key];
        if (!info || !info.url) continue;
        normalizedFiles[key] = {
          filename: info.filename || `${sessionId}-${key}`,
          mimeType: info.mimeType || 'application/octet-stream',
          size: Number(info.size) || 0,
          url: info.url,
          downloadUrl: info.downloadUrl || `${info.url}${info.url.includes('?') ? '&' : '?'}download=1`,
        };
      }

      const now = Date.now();
      const manifest = {
        sessionId,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
        ttlMinutes: SESSION_TTL_MINUTES,
        storage: 'vercel-blob',
        metadata: body.metadata || {},
        files: normalizedFiles,
      };

      await put(`sessions/${sessionId}/metadata.json`, JSON.stringify(manifest, null, 2), {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
        cacheControlMaxAge: 60,
      });

      // Run throttled 30-minute auto-cleanup so storage stays tiny even with 500+ students
      await maybeCleanupExpiredSessions(false);

      const sharePath = `/share/${sessionId}`;
      const baseUrl = getBaseUrl(req, body.customShareBaseUrl);
      const shareUrl = `${baseUrl}${sharePath}`;
      const qrDataUrl = await QRCode.toDataURL(shareUrl, {
        width: 512,
        margin: 2,
        color: { dark: '#111118', light: '#ffffff' },
      });

      return res.status(201).json({
        ...manifest,
        sharePath,
        shareUrl,
        qrDataUrl,
      });
    } catch (err) {
      console.error('[POST /api/sessions] Error:', err);
      return res.status(500).json({
        error: err instanceof Error ? err.message : '세션 저장에 실패했습니다.',
      });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
