import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LocalStorageProvider } from './LocalStorageProvider.js';
import { CloudStorageProvider } from './CloudStorageProvider.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createStorageProvider() {
  const mode = (process.env.STORAGE_PROVIDER || 'local').toLowerCase();
  if (mode === 'cloud') {
    return new CloudStorageProvider();
  }
  const uploadsDir = process.env.LOCAL_UPLOAD_DIR || path.resolve(__dirname, '../uploads');
  return new LocalStorageProvider(uploadsDir);
}
