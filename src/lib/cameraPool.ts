/**
 * Keeps an approved MediaStream alive across photo booth sessions so iPadOS Safari
 * (especially in Home Screen PWA mode) does not re-prompt for camera permission
 * every time the next guest starts a new session.
 */

let cachedStream: MediaStream | null = null;
let cachedFacingMode: 'user' | 'environment' | null = null;

function isStreamLive(stream: MediaStream | null): boolean {
  if (!stream) return false;
  const tracks = stream.getVideoTracks();
  return tracks.length > 0 && tracks.every((t) => t.readyState === 'live');
}

export async function acquireCameraStream(
  facingMode: 'user' | 'environment'
): Promise<MediaStream> {
  // Reuse the already-approved stream if it is still live and matches facingMode!
  if (cachedFacingMode === facingMode && isStreamLive(cachedStream)) {
    return cachedStream!;
  }

  // Release any previous stream (e.g. when switching front <-> rear camera)
  releaseCameraStream();

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error(
      '이 브라우저에서는 카메라 접근이 지원되지 않습니다. HTTPS 또는 localhost에서 실행하거나 데모 카메라를 사용해 주세요.'
    );
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode,
      width: { ideal: 1280 },
      height: { ideal: 960 },
    },
    audio: false,
  });

  cachedStream = stream;
  cachedFacingMode = facingMode;
  return stream;
}

export function releaseCameraStream(): void {
  if (cachedStream) {
    cachedStream.getTracks().forEach((t) => t.stop());
    cachedStream = null;
    cachedFacingMode = null;
  }
}
