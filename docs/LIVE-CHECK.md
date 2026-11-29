# 오늘의 위로 벽 — 검증 기록 (2026-11-29)

## 배포

| 항목 | 값 |
| --- | --- |
| 웹 (GitHub Pages) | https://hw3238.github.io/oneul-wiro/ — HTTP 200 확인 |
| 저장소 | https://github.com/hw3238/oneul-wiro (main: 소스, gh-pages: 배포본) |
| APK (웹 내려받기) | https://hw3238.github.io/oneul-wiro/releases/oneul-wiro.apk |
| APK (로컬) | `/workspace/downloads/oneul-wiro.apk` (7,345,944 bytes) |
| APK 패키지 / 라벨 | `com.hw3238.oneulwiro` / `오늘의 위로 벽`, debug 서명(SHA-256 `0e93e822…cc4474a`) |
| 버전 정보 | https://hw3238.github.io/oneul-wiro/version.json |

## 테스트 결과

### 1) 단위 테스트 — 31 passed (`npm run test`)

- 위로 엔진: 감정 6종 전부 완성(제목·인사·인용·공감 2문단·정상화·허락·돌봄·마무리·한 줄), 같은 입력=같은 편지(해시 결정성), 다른 글=다른 편지, 본문 인용, 긴 글 자르기, 주제 11종 감지, 위험 신호(109 안내), 감정 정규화, 시간대 인사, 문단 무결성
- 저장소: 익명 토큰 유지, 기록 저장/갱신/중복 방지/정렬/원격 병합/삭제/전체 교체, 하트 수 기억, BGM 설정 저장, 날짜 키
- 스텁 API: 기본 글, 글 작성·내 글 조회, 하트 +1, 댓글, 관리자만 숨김·공식답글 가능, 일반 사용자에게 숨김 글 비노출, 잘못된 비밀번호·타 계정 거절
- 카드 조판: 폭 줄바꿈, 문단 유지, 빈 문단 제거, 외톨이 줄 방지, 닫는 부호 처리

### 2) E2E (스텁 DB) — 51/51 통과 (`npm run e2e`)

로그인 없이 시작 · 감정 칩 6종 · BGM(피아노/빗소리/모닥불 전환 시 AudioContext running) · 편지 생성(7문단) · 카드 1080×1350·1080×1620 PNG · 벽에 남기기(DB 1건) · 익명 토큰 · 감정 필터 · 하트 +1 및 중복 방지 · 토닥토닥 댓글 · 1분 숨 고르기 단계 전환 · 종이비행기(DB 저장 없음·로컬 기록만) · 달력(기록·연속일·상세 모달) · 관리자 로그인 실패/성공 · 숨김 처리·복구·공식 답글 배지 · 일반 사용자 숨김 글 제외 · 390px 오버플로 0 · 콘솔 에러 0

### 3) 실연동 (실제 Supabase) — 11/11 통과

로컬 실모드(`npm run build:local && npm run live`)와 배포본(`LIVE_URL=https://hw3238.github.io/oneul-wiro/ npm run live`) 양쪽에서 확인.

- 글 작성 → DB 행 생성, 편지·한 줄 저장, 익명 토큰 저장
- `increment_wiro_heart` RPC 반영(0 → 1)
- 댓글 저장
- 새 브라우저 컨텍스트(다른 기기)에서도 같은 글이 보임
- 달력에 내 기록 표시
- 관리자 로그인 모달 · 이메일 기본값 `have323807@gmail.com`
- 콘솔 에러 0

### 4) 배포본 읽기 전용 확인 — 7/7 통과 (`node scripts/live-shots.mjs`)

첫 화면 렌더 · 편지 생성 · 카드 1080×1350 · 공개 글 조회 · 숨 고르기 · 390px 오버플로 0 · 콘솔 에러 0. DB 쓰기 없음.

## 관리자 로그인

앱 **내 마음 → 관리자** → 이메일 `have323807@gmail.com` (기본값) + 기존에 쓰던 Supabase Auth 비밀번호.
로그인하면 벽에서 숨김/복구, 공식 답글(`오늘의 위로 벽 🤍`) 작성이 가능하며, 숨김 글은 관리자에게만 반투명 + '숨김됨' 배지로 보입니다.
스텁(테스트) 빌드의 관리자 비밀번호는 `wirowiro-admin` 이며 실제 계정과 무관합니다.

## 남은 정리 (관리자 권한 필요)

실연동 검증에서 쌓인 QA 행입니다. 일반 사용자(anon)는 삭제 권한이 없어 아래 SQL 을 Supabase SQL Editor 에서 실행하면 한 번에 정리됩니다.

```sql
delete from public.wiro_comments
 where post_id in (select id from public.wiro_posts where client_token like 'qa-live%');
delete from public.wiro_posts where client_token like 'qa-live%';
```

- QA 글 4건(client_token `qa-live-…`)과 QA 댓글 3건
- 개별 id: `85dc8e4a-5e9a-4917-a311-1316406d02e5`, `02b08e1c-d524-4c8a-832f-9ec1eadf08de`, `674169fc-04cf-4392-b84f-9591267f3b53`, `c14c0d2b-37dd-401a-8184-fbb8327ec300`
- 모든 QA 글 내용은 `[QA]` 로 시작하며 `client_token` 이 `qa-live…` 로 시작합니다.

## 스크린샷

`docs/screens/`

- 스텁 빌드(E2E): `01-write.png` `02-letter.png` `03-card.png` `04-wall.png` `05-sheet.png` `06-breath.png` `07-calendar.png` `08-my.png` `09-admin-sheet.png`
- 배포본: `live-00-write.png` `live-01-letter.png` `live-02-card.png` `live-03-wall.png`
