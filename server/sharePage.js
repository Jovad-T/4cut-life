function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderFallbackShareHtml(session) {
  const title = escapeHtml(session.metadata?.caption || '4CUT LIFE');
  const frameName = escapeHtml(session.metadata?.frameName || '인생네컷');
  const dateText = escapeHtml(
    session.metadata?.dateLabel ||
      new Date(session.createdAt).toLocaleString('ko-KR')
  );
  const photo = session.files?.photo;
  const liveVideo = session.files?.liveVideo;
  const timelapseVideo = session.files?.timelapseVideo;

  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <title>${title} — 4CUT LIFE 다운로드</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
      background: radial-gradient(circle at top, #1f1635 0%, #0b0b12 58%);
      color: #fff;
      min-height: 100vh;
      padding: 20px 16px 48px;
    }
    .container { max-width: 460px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
    .badge {
      display: inline-flex; align-items: center; gap: 6px;
      background: rgba(255, 77, 141, 0.18); border: 1px solid rgba(255, 77, 141, 0.4);
      color: #ff85b3; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 700;
    }
    .header { text-align: center; padding: 10px 0 4px; }
    .header h1 { font-size: 24px; font-weight: 900; margin-top: 10px; letter-spacing: -0.02em; }
    .header p { font-size: 13px; color: #a1a1aa; margin-top: 4px; }
    .card {
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 24px;
      padding: 16px;
      backdrop-filter: blur(12px);
    }
    .card-title { font-size: 15px; font-weight: 800; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; }
    .card-sub { font-size: 12px; color: #a1a1aa; font-weight: 500; }
    .media-box {
      width: 100%; border-radius: 16px; overflow: hidden; background: #000;
      display: flex; justify-content: center; align-items: center;
    }
    .media-box img, .media-box video { width: 100%; max-height: 540px; object-fit: contain; display: block; }
    .btn {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      width: 100%; margin-top: 12px; padding: 14px 16px; border-radius: 14px;
      font-weight: 800; font-size: 15px; text-decoration: none; border: none; cursor: pointer;
      color: #fff;
    }
    .btn-primary { background: linear-gradient(135deg, #ff4d8d, #8b5cf6); }
    .btn-secondary { background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.18); }
    .tip { text-align: center; font-size: 12px; color: #9ca3af; line-height: 1.5; padding: 4px 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <span class="badge">✨ 4CUT LIFE DIGITAL PACK</span>
      <h1>${title}</h1>
      <p>${frameName} · ${dateText}</p>
    </div>

    ${photo ? `
    <div class="card">
      <div class="card-title">📸 4컷 인생 사진 <span class="card-sub">고화질 PNG</span></div>
      <div class="media-box"><img src="${escapeHtml(photo.url)}" alt="4컷 사진" /></div>
      <a class="btn btn-primary" href="${escapeHtml(photo.downloadUrl)}" download>사진 저장하기</a>
    </div>` : ''}

    ${liveVideo ? `
    <div class="card">
      <div class="card-title">🎬 움직이는 4컷 영상 <span class="card-sub">라이브 프레임</span></div>
      <div class="media-box"><video src="${escapeHtml(liveVideo.url)}" controls playsinline autoplay muted loop></video></div>
      <a class="btn btn-secondary" href="${escapeHtml(liveVideo.downloadUrl)}" download>움직이는 4컷 저장하기</a>
    </div>` : ''}

    ${timelapseVideo ? `
    <div class="card">
      <div class="card-title">⏱️ 촬영 메이킹 타임랩스 <span class="card-sub">비하인드 영상</span></div>
      <div class="media-box"><video src="${escapeHtml(timelapseVideo.url)}" controls playsinline muted loop></video></div>
      <a class="btn btn-secondary" href="${escapeHtml(timelapseVideo.downloadUrl)}" download>메이킹 영상 저장하기</a>
    </div>` : ''}

    <p class="tip">아이폰(Safari)에서는 다운로드 후 '파일' 앱 또는 이미지를 길게 눌러 사진첩에 저장할 수 있습니다.</p>
  </div>
</body>
</html>`;
}
