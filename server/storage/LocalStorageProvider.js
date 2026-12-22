import fs from 'node:fs/promises';
import path from 'node:path';
import { StorageProvider } from './StorageProvider.js';

function sanitizeExt(originalname = '', fallback = '.bin') {
  const ext = path.extname(originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
  return ext || fallback;
}

export class LocalStorageProvider extends StorageProvider {
  constructor(baseDir) {
    super();
    this.baseDir = baseDir;
  }

  get name() {
    return 'local';
  }

  async ensureBaseDir() {
    await fs.mkdir(this.baseDir, { recursive: true });
  }

  sessionDir(sessionId) {
    const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '');
    return path.join(this.baseDir, safeId);
  }

  async saveSession(sessionId, files, metadata) {
    await this.ensureBaseDir();
    const dir = this.sessionDir(sessionId);
    await fs.mkdir(dir, { recursive: true });

    const savedFiles = {};

    const entries = [
      { key: 'photo', file: files.photo, prefix: '4cut-photo', fallbackExt: '.png' },
      { key: 'liveVideo', file: files.liveVideo, prefix: '4cut-live', fallbackExt: '.webm' },
      { key: 'timelapseVideo', file: files.timelapseVideo, prefix: '4cut-making', fallbackExt: '.webm' },
    ];

    for (const item of entries) {
      if (!item.file) continue;
      const ext = sanitizeExt(item.file.originalname, item.fallbackExt);
      const filename = `${item.prefix}${ext}`;
      const targetPath = path.join(dir, filename);
      await fs.writeFile(targetPath, item.file.buffer);
      savedFiles[item.key] = {
        filename,
        mimeType: item.file.mimetype || 'application/octet-stream',
        size: item.file.size ?? item.file.buffer.length,
        url: `/uploads/${sessionId}/${filename}`,
        downloadUrl: `/api/sessions/${sessionId}/download/${item.key}`,
      };
    }

    const manifest = {
      sessionId,
      createdAt: new Date().toISOString(),
      storage: this.name,
      metadata: metadata || {},
      files: savedFiles,
    };

    await fs.writeFile(
      path.join(dir, 'metadata.json'),
      JSON.stringify(manifest, null, 2),
      'utf-8'
    );

    return manifest;
  }

  async getSession(sessionId) {
    const metaPath = path.join(this.sessionDir(sessionId), 'metadata.json');
    try {
      const raw = await fs.readFile(metaPath, 'utf-8');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  async listSessions(limit = 30) {
    await this.ensureBaseDir();
    const entries = await fs.readdir(this.baseDir, { withFileTypes: true });
    const sessions = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const session = await this.getSession(entry.name);
      if (session) sessions.push(session);
    }

    sessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return sessions.slice(0, limit);
  }

  async deleteSession(sessionId) {
    const dir = this.sessionDir(sessionId);
    try {
      await fs.rm(dir, { recursive: true, force: true });
      return true;
    } catch {
      return false;
    }
  }

  async resolveDownload(sessionId, fileKey) {
    const session = await this.getSession(sessionId);
    if (!session || !session.files || !session.files[fileKey]) return null;
    const info = session.files[fileKey];
    const filePath = path.join(this.sessionDir(sessionId), info.filename);
    return {
      filePath,
      filename: `${sessionId}-${info.filename}`,
      mimeType: info.mimeType,
    };
  }
}
