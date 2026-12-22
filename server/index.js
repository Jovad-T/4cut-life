import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import multer from 'multer';
import QRCode from 'qrcode';
import { createStorageProvider } from './storage/index.js';
import { renderFallbackShareHtml } from './sharePage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);
const SESSION_TTL_MINUTES = Math.max(5, Number(process.env.SESSION_TTL_MINUTES || 30));
const app = express();
const storage = createStorageProvider();

// Local auto-cleanup every 5 minutes for sessions older than SESSION_TTL_MINUTES (default 30 min)
if (typeof storage.cleanupExpiredSessions === 'function') {
  setInterval(() => {
    storage.cleanupExpiredSessions(SESSION_TTL_MINUTES).catch(() => {});
  }, 5 * 60 * 1000).unref();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 80 * 1024 * 1024, // up to 80MB per file for HD videos
  },
});

app.use(cors());
app.use(express.json({ limit: '4mb' }));

function getLanIPv4Addresses() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, list] of Object.entries(interfaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal) {
        const lower = name.toLowerCase();
        const isVirtual =
          lower.includes('vethernet') ||
          lower.includes('wsl') ||
          lower.includes('docker') ||
          lower.includes('vmware') ||
          lower.includes('virtualbox') ||
          lower.includes('loopback');
        candidates.push({
          name,
          address: info.address,
          priority: isVirtual ? 2 : lower.includes('wi-fi') || lower.includes('wlan') || lower.includes('en0') ? 0 : 1,
        });
      }
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  return candidates;
}

function getRecommendedBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  }
  const lanList = getLanIPv4Addresses();
  if (lanList.length > 0) {
    return `http://${lanList[0].address}:${PORT}`;
  }
  const host = req?.get('host') || `localhost:${PORT}`;
  const protocol = req?.protocol || 'http';
  return `${protocol}://${host}`;
}

function generateSessionId() {
  const now = new Date();
  const ymd = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = crypto.randomBytes(3).toString('hex');
  return `4cut-${ymd}-${rand}`;
}

// Serve uploaded local files with range support (needed for mobile video playback)
const uploadsDir = process.env.LOCAL_UPLOAD_DIR || path.resolve(__dirname, 'uploads');
const logosDir = path.join(uploadsDir, '_logos');
const logosIndexPath = path.join(logosDir, 'logos.json');
fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(logosDir, { recursive: true });

async function readRegisteredLogos() {
  try {
    const raw = await fs.promises.readFile(logosIndexPath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeRegisteredLogos(logos) {
  await fs.promises.mkdir(logosDir, { recursive: true });
  await fs.promises.writeFile(logosIndexPath, JSON.stringify(logos, null, 2), 'utf-8');
}

app.use('/uploads', express.static(uploadsDir, {
  setHeaders(res) {
    res.setHeader('Cache-Control', 'public, max-age=86400');
  },
}));

// Registered school emblems / custom brand logos API
app.get('/api/logos', async (_req, res) => {
  try {
    const logos = await readRegisteredLogos();
    res.json({ logos });
  } catch (err) {
    console.error('[GET /api/logos] Error:', err);
    res.status(500).json({ error: '등록된 로고 목록을 불러오지 못했습니다.' });
  }
});

app.post('/api/logos', upload.single('image'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: '교표 또는 로고 이미지 파일이 필요합니다.' });
    }

    const name = String(req.body?.name || '학교 교표').trim().slice(0, 32) || '학교 교표';
    const caption = String(req.body?.caption || name).trim().slice(0, 36) || name;
    const layoutMode = req.body?.layoutMode === 'image-only' ? 'image-only' : 'emblem-text';
    const circleBadge = req.body?.circleBadge !== 'false';

    const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^a-z0-9.]/g, '') || '.png';
    const id = `logo-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const filename = `${id}${ext}`;
    await fs.promises.mkdir(logosDir, { recursive: true });
    await fs.promises.writeFile(path.join(logosDir, filename), file.buffer);

    const record = {
      id,
      name,
      caption,
      imageUrl: `/uploads/_logos/${filename}`,
      filename,
      layoutMode,
      circleBadge,
      createdAt: new Date().toISOString(),
    };

    const existing = await readRegisteredLogos();
    existing.unshift(record);
    await writeRegisteredLogos(existing);

    res.status(201).json({ logo: record });
  } catch (err) {
    console.error('[POST /api/logos] Error:', err);
    res.status(500).json({ error: '교표 등록 중 오류가 발생했습니다.' });
  }
});

app.delete('/api/logos/:id', async (req, res) => {
  try {
    const existing = await readRegisteredLogos();
    const target = existing.find((item) => item.id === req.params.id);
    if (!target) {
      return res.status(404).json({ error: '등록된 로고를 찾을 수 없습니다.' });
    }
    const next = existing.filter((item) => item.id !== req.params.id);
    await writeRegisteredLogos(next);
    if (target.filename) {
      await fs.promises.rm(path.join(logosDir, target.filename), { force: true }).catch(() => {});
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/logos/:id] Error:', err);
    res.status(500).json({ error: '로고 삭제 중 오류가 발생했습니다.' });
  }
});

// Server info endpoint for tablet QR configuration
app.get('/api/info', (req, res) => {
  const lanList = getLanIPv4Addresses();
  res.json({
    ok: true,
    port: PORT,
    storageProvider: storage.name,
    lanInterfaces: lanList,
    recommendedShareBaseUrl: getRecommendedBaseUrl(req),
    publicBaseUrlEnv: process.env.PUBLIC_BASE_URL || null,
  });
});

// Create a new shared photo + videos session
app.post(
  '/api/sessions',
  upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'liveVideo', maxCount: 1 },
    { name: 'timelapseVideo', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const filesMap = req.files || {};
      const photo = filesMap.photo?.[0];
      const liveVideo = filesMap.liveVideo?.[0];
      const timelapseVideo = filesMap.timelapseVideo?.[0];

      if (!photo && !liveVideo && !timelapseVideo) {
        return res.status(400).json({ error: '최소 1개 이상의 사진 또는 영상 파일이 필요합니다.' });
      }

      let metadata = {};
      if (req.body?.metadata) {
        try {
          metadata = JSON.parse(req.body.metadata);
        } catch {
          metadata = {};
        }
      }

      const sessionId = generateSessionId();
      const manifest = await storage.saveSession(
        sessionId,
        { photo, liveVideo, timelapseVideo },
        metadata
      );

      const sharePath = `/share/${sessionId}`;
      const baseUrl = (req.body?.customShareBaseUrl || getRecommendedBaseUrl(req)).replace(/\/$/, '');
      const shareUrl = `${baseUrl}${sharePath}`;
      const qrDataUrl = await QRCode.toDataURL(shareUrl, {
        width: 512,
        margin: 2,
        color: {
          dark: '#111118',
          light: '#ffffff',
        },
      });

      res.status(201).json({
        ...manifest,
        sharePath,
        shareUrl,
        qrDataUrl,
      });
    } catch (err) {
      console.error('[POST /api/sessions] Error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : '세션 저장에 실패했습니다.' });
    }
  }
);

// List recent sessions (for kiosk gallery / admin view)
app.get('/api/sessions', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const sessions = await storage.listSessions(limit);
    res.json({ sessions });
  } catch (err) {
    console.error('[GET /api/sessions] Error:', err);
    res.status(500).json({ error: '세션 목록을 불러올 수 없습니다.' });
  }
});

// Get single session manifest
app.get('/api/sessions/:id', async (req, res) => {
  try {
    const session = await storage.getSession(req.params.id);
    if (!session) {
      return res.status(404).json({ error: '세션을 찾을 수 없습니다.' });
    }
    res.json(session);
  } catch (err) {
    console.error('[GET /api/sessions/:id] Error:', err);
    res.status(500).json({ error: '세션 조회 중 오류가 발생했습니다.' });
  }
});

// Direct attachment download endpoint
app.get('/api/sessions/:id/download/:fileKey', async (req, res) => {
  try {
    const target = await storage.resolveDownload(req.params.id, req.params.fileKey);
    if (!target) {
      return res.status(404).json({ error: '파일을 찾을 수 없습니다.' });
    }
    if (target.redirectUrl) {
      return res.redirect(target.redirectUrl);
    }
    res.download(target.filePath, target.filename);
  } catch (err) {
    console.error('[GET /api/sessions/:id/download/:fileKey] Error:', err);
    res.status(500).json({ error: '다운로드 처리 중 오류가 발생했습니다.' });
  }
});

// Delete a session
app.delete('/api/sessions/:id', async (req, res) => {
  try {
    const ok = await storage.deleteSession(req.params.id);
    res.json({ ok });
  } catch (err) {
    console.error('[DELETE /api/sessions/:id] Error:', err);
    res.status(500).json({ error: '삭제에 실패했습니다.' });
  }
});

// Production built frontend serving + fallback mobile share page
const distDir = path.resolve(__dirname, '../dist');
const distIndex = path.join(distDir, 'index.html');

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
}

app.get('/share/:id', async (req, res) => {
  if (fs.existsSync(distIndex)) {
    return res.sendFile(distIndex);
  }
  const session = await storage.getSession(req.params.id);
  if (!session) {
    return res.status(404).send('<h1>만료되었거나 존재하지 않는 4컷 링크입니다.</h1>');
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(renderFallbackShareHtml(session));
});

app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  if (fs.existsSync(distIndex)) {
    return res.sendFile(distIndex);
  }
  res.status(200).send(
    '4CUT LIFE API Server is running. Start the frontend with `npm run dev` or build with `npm run build`.'
  );
});

app.listen(PORT, '0.0.0.0', () => {
  const lanList = getLanIPv4Addresses();
  console.log(`\n✨ 4CUT LIFE Server running on http://localhost:${PORT}`);
  if (lanList.length > 0) {
    console.log(`📱 Tablet / Mobile LAN URL: http://${lanList[0].address}:${PORT}`);
  }
  console.log(`💾 Storage Provider: ${storage.name}\n`);
});
