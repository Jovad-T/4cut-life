import { StorageProvider } from './StorageProvider.js';

/**
 * CloudStorageProvider template (Supabase Storage / AWS S3 / Cloudflare R2 / Firebase Storage).
 *
 * To activate later:
 * 1. Set environment variable `STORAGE_PROVIDER=cloud`
 * 2. Configure provider credentials (e.g. SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_BUCKET)
 * 3. Implement upload/fetch calls inside the methods below.
 */
export class CloudStorageProvider extends StorageProvider {
  constructor(config = {}) {
    super();
    this.config = {
      endpoint: config.endpoint || process.env.CLOUD_STORAGE_ENDPOINT || '',
      bucket: config.bucket || process.env.CLOUD_STORAGE_BUCKET || '4cut-life',
      apiKey: config.apiKey || process.env.CLOUD_STORAGE_API_KEY || '',
      publicBaseUrl: config.publicBaseUrl || process.env.CLOUD_PUBLIC_BASE_URL || '',
    };
  }

  get name() {
    return 'cloud';
  }

  async saveSession(sessionId, files, metadata) {
    if (!this.config.endpoint || !this.config.apiKey) {
      throw new Error(
        'CloudStorageProvider is selected but CLOUD_STORAGE_ENDPOINT / CLOUD_STORAGE_API_KEY are not configured.'
      );
    }

    // Example Supabase Storage REST upload implementation:
    // POST `${this.config.endpoint}/storage/v1/object/${this.config.bucket}/${sessionId}/${filename}`
    // with header `Authorization: Bearer ${this.config.apiKey}`
    const savedFiles = {};
    const entries = [
      { key: 'photo', file: files.photo, prefix: '4cut-photo.png' },
      { key: 'liveVideo', file: files.liveVideo, prefix: '4cut-live.webm' },
      { key: 'timelapseVideo', file: files.timelapseVideo, prefix: '4cut-making.webm' },
    ];

    for (const item of entries) {
      if (!item.file) continue;
      const objectPath = `${sessionId}/${item.prefix}`;
      const uploadUrl = `${this.config.endpoint.replace(/\/$/, '')}/storage/v1/object/${this.config.bucket}/${objectPath}`;
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': item.file.mimetype || 'application/octet-stream',
          'x-upsert': 'true',
        },
        body: item.file.buffer,
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Cloud upload failed for ${item.key}: ${res.status} ${text}`);
      }

      const publicUrl = `${this.config.publicBaseUrl.replace(/\/$/, '')}/${objectPath}`;
      savedFiles[item.key] = {
        filename: item.prefix,
        mimeType: item.file.mimetype || 'application/octet-stream',
        size: item.file.size ?? item.file.buffer.length,
        url: publicUrl,
        downloadUrl: publicUrl,
      };
    }

    const manifest = {
      sessionId,
      createdAt: new Date().toISOString(),
      storage: this.name,
      metadata: metadata || {},
      files: savedFiles,
    };

    const metaUrl = `${this.config.endpoint.replace(/\/$/, '')}/storage/v1/object/${this.config.bucket}/${sessionId}/metadata.json`;
    await fetch(metaUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true',
      },
      body: JSON.stringify(manifest),
    });

    return manifest;
  }

  async getSession(sessionId) {
    if (!this.config.publicBaseUrl) return null;
    try {
      const res = await fetch(
        `${this.config.publicBaseUrl.replace(/\/$/, '')}/${sessionId}/metadata.json`
      );
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async listSessions() {
    return [];
  }

  async deleteSession() {
    return false;
  }

  async resolveDownload(sessionId, fileKey) {
    const session = await this.getSession(sessionId);
    if (!session || !session.files || !session.files[fileKey]) return null;
    const info = session.files[fileKey];
    return {
      redirectUrl: info.url,
      filename: `${sessionId}-${info.filename}`,
      mimeType: info.mimeType,
    };
  }
}
