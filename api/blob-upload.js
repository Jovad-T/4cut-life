import { handleUpload } from '@vercel/blob/client';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({
      error: 'Vercel Blob 스토리지가 연결되지 않았습니다. Vercel 프로젝트의 Storage에서 Blob을 생성·연결한 뒤 Redeploy 해주세요.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const safePath = String(pathname || '');
        if (!safePath.startsWith('sessions/') && !safePath.startsWith('logos/')) {
          throw new Error('허용되지 않은 업로드 경로입니다.');
        }

        return {
          allowedContentTypes: [
            'image/png',
            'image/jpeg',
            'image/webp',
            'image/svg+xml',
            'video/webm',
            'video/mp4',
            'application/octet-stream',
          ],
          maximumSizeInBytes: 60 * 1024 * 1024, // up to 60MB per video/image
          addRandomSuffix: false,
          allowOverwrite: true,
        };
      },
      onUploadCompleted: async () => {
        // Metadata is persisted explicitly via POST /api/sessions or POST /api/logos
      },
    });

    return res.status(200).json(jsonResponse);
  } catch (err) {
    console.error('[POST /api/blob-upload] Error:', err);
    return res.status(400).json({
      error: err instanceof Error ? err.message : '업로드 토큰 생성에 실패했습니다.',
    });
  }
}
