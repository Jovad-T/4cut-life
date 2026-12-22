import { upload } from '@vercel/blob/client';
import type {
  CustomLogoLayoutMode,
  RegisteredBrandLogo,
  ServerInfo,
  SessionManifest,
} from '../types/booth';

function normalizeMimeType(mime: string | undefined, fallback: string): string {
  if (!mime) return fallback;
  return mime.split(';')[0].trim().toLowerCase() || fallback;
}

function generateClientSessionId(): string {
  const now = new Date();
  const ymd = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(16).slice(2, 8);
  return `4cut-${ymd}-${rand}`;
}

function getFileExtension(name: string, fallback = '.png'): string {
  const idx = name.lastIndexOf('.');
  if (idx === -1) return fallback;
  const ext = name.slice(idx).toLowerCase().replace(/[^a-z0-9.]/g, '');
  return ext || fallback;
}

export interface CreateSessionParams {
  serverInfo: ServerInfo | null;
  photoBlob: Blob;
  liveVideoResult: { blob: Blob; extension: string } | null;
  timelapseResult: { blob: Blob; extension: string } | null;
  metadata: Record<string, unknown>;
  customShareBaseUrl?: string;
}

export async function createSharedSession({
  serverInfo,
  photoBlob,
  liveVideoResult,
  timelapseResult,
  metadata,
  customShareBaseUrl,
}: CreateSessionParams): Promise<SessionManifest> {
  if (serverInfo?.storageProvider === 'vercel-blob') {
    const sessionId = generateClientSessionId();
    const filesPayload: Record<
      string,
      {
        filename: string;
        mimeType: string;
        size: number;
        url: string;
        downloadUrl: string;
      }
    > = {};

    const uploadTasks: Array<Promise<void>> = [];

    const enqueueUpload = (key: string, blob: Blob, filename: string, fallbackMime: string) => {
      const contentType = normalizeMimeType(blob.type, fallbackMime);
      const pathname = `sessions/${sessionId}/${filename}`;
      uploadTasks.push(
        upload(pathname, blob, {
          access: 'public',
          handleUploadUrl: '/api/blob-upload',
          contentType,
          multipart: blob.size > 4_000_000,
        }).then((result) => {
          filesPayload[key] = {
            filename,
            mimeType: contentType,
            size: blob.size,
            url: result.url,
            downloadUrl:
              result.downloadUrl ||
              `${result.url}${result.url.includes('?') ? '&' : '?'}download=1`,
          };
        })
      );
    };

    enqueueUpload('photo', photoBlob, '4cut-photo.jpg', 'image/jpeg');
    if (liveVideoResult) {
      enqueueUpload(
        'liveVideo',
        liveVideoResult.blob,
        `4cut-live${liveVideoResult.extension}`,
        liveVideoResult.extension === '.mp4' ? 'video/mp4' : 'video/webm'
      );
    }
    if (timelapseResult) {
      enqueueUpload(
        'timelapseVideo',
        timelapseResult.blob,
        `4cut-making${timelapseResult.extension}`,
        timelapseResult.extension === '.mp4' ? 'video/mp4' : 'video/webm'
      );
    }

    await Promise.all(uploadTasks);

    const res = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        metadata,
        files: filesPayload,
        customShareBaseUrl: customShareBaseUrl?.trim() || undefined,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || '세션 저장에 실패했습니다.');
    }
    return await res.json();
  }

  // Local Express server multipart upload
  const formData = new FormData();
  formData.append('photo', photoBlob, '4cut-photo.jpg');
  if (liveVideoResult) {
    formData.append('liveVideo', liveVideoResult.blob, `4cut-live${liveVideoResult.extension}`);
  }
  if (timelapseResult) {
    formData.append(
      'timelapseVideo',
      timelapseResult.blob,
      `4cut-making${timelapseResult.extension}`
    );
  }
  formData.append('metadata', JSON.stringify(metadata));
  if (customShareBaseUrl?.trim()) {
    formData.append('customShareBaseUrl', customShareBaseUrl.trim());
  }

  const res = await fetch('/api/sessions', {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || '업로드 실패');
  }
  return await res.json();
}

export async function uploadAndRegisterBrandLogo(
  serverInfo: ServerInfo | null,
  file: File,
  options: {
    name: string;
    caption: string;
    layoutMode: CustomLogoLayoutMode;
    circleBadge: boolean;
  }
): Promise<RegisteredBrandLogo> {
  if (serverInfo?.storageProvider === 'vercel-blob') {
    const id = `logo-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    const ext = getFileExtension(file.name, '.png');
    const contentType = normalizeMimeType(file.type, 'image/png');

    const blobResult = await upload(`logos/${id}${ext}`, file, {
      access: 'public',
      handleUploadUrl: '/api/blob-upload',
      contentType,
    });

    const res = await fetch('/api/logos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        name: options.name,
        caption: options.caption,
        imageUrl: blobResult.url,
        layoutMode: options.layoutMode,
        circleBadge: options.circleBadge,
      }),
    });
    if (!res.ok) throw new Error('서버 로고 등록 실패');
    const data: { logo: RegisteredBrandLogo } = await res.json();
    return data.logo;
  }

  // Local Express server multipart upload
  const formData = new FormData();
  formData.append('image', file);
  formData.append('name', options.name);
  formData.append('caption', options.caption);
  formData.append('layoutMode', options.layoutMode);
  formData.append('circleBadge', String(options.circleBadge));

  const res = await fetch('/api/logos', {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error('서버 로고 등록 실패');
  const data: { logo: RegisteredBrandLogo } = await res.json();
  return data.logo;
}
