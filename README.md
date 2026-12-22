# 4CUT LIFE — 태블릿 인생네컷 포토부스 웹앱 (PWA)

태블릿(iPad / 갤럭시탭)에서 **10컷 연속 촬영 → 베스트 4컷 선택 → 프레임·필터·스티커 꾸미기 → QR 코드 즉시 배포**까지 한 번에 진행할 수 있는 인생네컷 포토부스 앱입니다.

완성 시 다음 **3가지 디지털 파일**이 자동으로 묶여 하나의 QR 모바일 페이지로 배포됩니다:
1. **고화질 4컷 인생 사진 (PNG)**
2. **움직이는 4컷 프레임 영상 (Live 4-Cut)** — 선택한 4컷의 촬영 직전 라이브 클립을 프레임 안에 동시 합성
3. **전체 촬영 메이킹 타임랩스 영상** — 10컷 촬영 과정을 레트로 캠코더 HUD와 함께 배속 영상으로 자동 생성

---

## 빠른 시작

```bash
npm install
npm run build
npm start
```

- 서버가 실행되면 터미널에 표시되는 LAN 주소(`http://<내부IP>:4000`)로 태블릿 브라우저에서 접속하세요.
- 개발 모드(프론트엔드 HMR + API 서버 동시 실행):
  ```bash
  npm run dev
  ```

> **태블릿 카메라 권한 참고 (iPad / Android Chrome)**  
> 브라우저는 보안상 `localhost` 또는 `HTTPS` 환경에서만 웹캠(`getUserMedia`) 접근을 허용합니다.  
> 다른 PC에서 서버를 띄우고 태블릿에서 접속할 때는 **Cloudflare Tunnel (`cloudflared tunnel --url http://localhost:4000`)** 또는 **ngrok**으로 HTTPS 주소를 열면 태블릿 카메라와 외부 LTE/5G QR 다운로드가 모두 한 번에 동작합니다.  
> 카메라가 없거나 빠르게 테스트하고 싶을 때는 홈 화면의 **"카메라 없이 데모 체험"** 버튼을 사용하세요.

---

## 태블릿 전체화면 (PWA 키오스크 모드)
- **iPad (Safari)**: 공유 버튼 → **홈 화면에 추가** → 아이콘으로 실행하면 주소창 없는 풀스크린 앱으로 작동합니다.
- **갤럭시탭 (Chrome)**: 메뉴(⋮) → **홈 화면에 추가 / 앱 설치** 또는 홈 화면 우측 상단 전체화면 버튼 클릭.

---

## Vercel + Vercel Blob 원클릭 배포 (추천)

이 프로젝트는 **Vercel Serverless API(`/api/*`) + Vercel Blob 클라이언트 직접 업로드**를 기본 지원합니다.
4.5MB 서버리스 용량 제한 없이 고화질 4컷 사진·움직이는 4컷·메이킹 타임랩스와 학교 교표를 클라우드에 저장하고, 자동 HTTPS로 아이패드·갤럭시탭 카메라와 외부 LTE/5G QR 다운로드를 즉시 사용할 수 있습니다.

1. GitHub 저장소를 **Vercel**에서 `Import` → `Deploy`
2. Vercel 프로젝트 상단 **Storage** 탭 → **Create Database** → **Blob** 생성 후 프로젝트에 **Connect** (`BLOB_READ_WRITE_TOKEN` 자동 연결)
3. **Deployments** 탭에서 **Redeploy** 1회 클릭 → 배포 완료!

---

## 추후 커스텀 클라우드 스토리지 연동 방법 (자체 서버 운영 시)

`server/storage/` 아래에 `StorageProvider` 추상화 계층이 구현되어 있어, 코드 구조 변경 없이 환경변수만으로 로컬 Wi-Fi 저장소에서 클라우드(Supabase Storage / S3 / R2 등)로 전환할 수 있습니다.

```bash
STORAGE_PROVIDER=cloud
CLOUD_STORAGE_ENDPOINT=https://<project>.supabase.co
CLOUD_STORAGE_BUCKET=4cut-life
CLOUD_STORAGE_API_KEY=<service-role-key>
CLOUD_PUBLIC_BASE_URL=https://<project>.supabase.co/storage/v1/object/public/4cut-life
PUBLIC_BASE_URL=https://your-booth-domain.com
```
