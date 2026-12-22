/**
 * Abstract StorageProvider interface.
 * Implement this class to plug in Supabase Storage, AWS S3, Firebase Storage,
 * Cloudflare R2, or any custom CDN without changing the API or UI.
 */
export class StorageProvider {
  get name() {
    return 'abstract';
  }

  /**
   * Persist uploaded media files and metadata for a photo booth session.
   * @param {string} sessionId
   * @param {{ photo?: Express.Multer.File, liveVideo?: Express.Multer.File, timelapseVideo?: Express.Multer.File }} files
   * @param {Record<string, unknown>} metadata
   * @returns {Promise<object>} Saved session manifest
   */
  async saveSession(sessionId, files, metadata) {
    throw new Error('saveSession() must be implemented by subclass');
  }

  /**
   * Retrieve a saved session manifest by ID.
   * @param {string} sessionId
   * @returns {Promise<object | null>}
   */
  async getSession(sessionId) {
    throw new Error('getSession() must be implemented by subclass');
  }

  /**
   * List recent saved sessions.
   * @param {number} limit
   * @returns {Promise<object[]>}
   */
  async listSessions(limit = 30) {
    throw new Error('listSessions() must be implemented by subclass');
  }

  /**
   * Delete a session and its files.
   * @param {string} sessionId
   * @returns {Promise<boolean>}
   */
  async deleteSession(sessionId) {
    throw new Error('deleteSession() must be implemented by subclass');
  }

  /**
   * Resolve a local file path for direct attachment download (optional for remote providers).
   * @param {string} sessionId
   * @param {string} fileKey
   * @returns {Promise<{ filePath?: string, redirectUrl?: string, filename: string, mimeType: string } | null>}
   */
  async resolveDownload(sessionId, fileKey) {
    throw new Error('resolveDownload() must be implemented by subclass');
  }
}
