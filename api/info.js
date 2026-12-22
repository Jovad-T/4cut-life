export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const baseUrl = process.env.PUBLIC_BASE_URL
    ? process.env.PUBLIC_BASE_URL.replace(/\/$/, '')
    : host
      ? `${proto}://${host}`
      : '';

  const blobConfigured = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  return res.status(200).json({
    ok: true,
    port: 443,
    storageProvider: blobConfigured ? 'vercel-blob' : 'vercel-unconfigured',
    blobConfigured,
    lanInterfaces: [],
    recommendedShareBaseUrl: baseUrl,
    publicBaseUrlEnv: process.env.PUBLIC_BASE_URL || null,
  });
}
