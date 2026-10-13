# 국제새명성교회 홈페이지

**복음을 누리는 교회** — 평택 고덕국제신도시. VOUS Church 스타일(시네마틱 · 다크 · 에디토리얼 · 영상 우선)의 원페이지 홈페이지입니다.

## 구성
- `public/index.html` — 페이지 본문 (내용 수정은 이 파일에서)
- `public/static/styles.css` — 디자인 (#035aac 단일 포인트 컬러 + 뉴트럴)
- `public/static/script.js` — 모바일 메뉴, 유튜브 클릭 재생, 스크롤 애니메이션
- `src/index.tsx` — Hono (Cloudflare Pages). 모든 경로에서 index.html 서빙, `/api/health`

## 섹션 순서
헤더 → 랜딩(배경 영상 · "복음을 누리다" · 국제새명성교회 · 주일 예배시간 바) → 영상(대표 1개 + 6개 + 재생목록 4개) → 처음 오시는 분(예배 시간 · Welcome SMS · 오시는 길 지도) → 예배 안내(5개) → 오리지널 → 샬롬나잇 → 교회 소개(Values 01–03) → 온라인 → 푸터

## 콘텐츠 수정 방법
- **랜딩 배경 영상**: `#landingBg` 의 `data-bg-yt`(유튜브 ID) 변경, 또는 `public/static/video/hero.mp4` 를 넣고 `data-bg-src="/static/video/hero.mp4"` 추가 (mp4가 우선)
- **유튜브 영상 교체**: `<div class="yt" data-yt="영상ID" data-title="제목">` 의 값만 바꾸면 됩니다 (썸네일 자동).
- **예배 사진**: `public/static/images/worship-sunday-am.jpg` 등 5개 파일을 넣고 각 `.worship-photo` 안 플레이스홀더를 `<img>`로 교체 (HTML 주석 참고). 스톡/AI 인물 사진은 사용하지 않습니다.
- **로고**: 헤더 `.brand` 안의 span을 `<img>`로 교체.

## 확인 필요 (게시 전)
- 주소 `경기도 평택시 고덕갈평10길 161`, 전화 `031-668-9182` — 이전 홈페이지(smschurch.net)에서 가져옴
- 이메일 — 미입력
- 강해 시리즈(수요: 야고보서 / 금요: 골로새서 / 새벽: 사무엘상), 예배 시간
  - 참고: 이전 홈페이지에는 "새벽기도 월–금 06:00 · 토 07:00"으로 되어 있어 원고(월·수·목·금 06:00)와 다름
- Welcome SMS 신청 링크 (현재 전화 연결)

## 개발
```bash
npm run build
pm2 start ecosystem.config.cjs   # http://localhost:3000
```

## 배포
- 플랫폼: Cloudflare Pages (Hono) — 아직 배포 전
- 최종 수정: 2026-10-13
