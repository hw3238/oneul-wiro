# 🤍 오늘의 위로 벽 · @oneul_wiro

> 오늘도 버텨낸 너를 위한 작은 벽.
> 마음을 적으면 따뜻한 위로 편지와 카드가 찾아오고, 그 마음은 익명의 벽에 남아 서로를 토닥여요.

- **웹 (GitHub Pages)**: https://hw3238.github.io/oneul-wiro/
- **Android APK**: [`/releases/oneul-wiro.apk`](https://hw3238.github.io/oneul-wiro/releases/oneul-wiro.apk) · 패키지 `com.hw3238.oneulwiro`
- **스레드**: https://www.threads.net/@oneul_wiro
- **스택**: Vite + React 18 + TypeScript + Supabase (익명 DB) + Capacitor 6 (Android)
- **외부 음원 없음**: 배경음 3종은 Web Audio API 로 100% 합성 (오프라인·APK 동작)

## 핵심 기능

| 기능 | 설명 |
| --- | --- |
| 마음 적기 | 첫 화면에서 바로 쓰는 큰 글쓰기 카드 + 감정 칩 6종(지침·불안·막막함·서운함·외로움·그냥) |
| AI 위로 편지 | 감정·키워드 11종 주제를 읽는 다층 공감 엔진. 인사 → 인용 → 공감 → 정상화 → 허락 → 돌봄 → 마무리 7단 구성, 오프라인에서도 동작 |
| 위로 카드 | Canvas 1080×1350 / 1080×1620 PNG, 워터마크 `@oneul_wiro · 오늘의 위로 벽` |
| 감정 비우기 | 종이비행기 애니메이션으로 하늘로 날리기 — **DB 저장 없음** |
| 1분 숨 고르기 | 4초 들이마시기 · 4초 멈추기 · 6초 내쉬기 원형 호흡 + 타이머 |
| 오늘의 벽 | 익명 글 모아보기, 감정 필터, 공감 하트(`increment_wiro_heart`), '토닥토닥' 댓글, 중복 하트 방지 |
| 내 마음 달력 | 월별 기분 색 달력, 연속 기록, 감정 분포, 그날의 편지 다시 보기 |
| 관리자 모드 | `have323807@gmail.com` 로그인 → 숨김/복구, 공식 답글(`오늘의 위로 벽 🤍`) |
| 앱 업데이트 | 실행할 때마다 `releases/version.json` 을 조용히 확인 — 새 APK 는 상단 배너에서 '바로 업데이트', 웹은 '지금 적용하기' 한 번으로 새 배포 반영. '내 마음' 탭에 현재 버전 표시 + 수동 확인 |
| 배경음 | 잔잔한 피아노(아르페지오+리버브) / 창밖 빗소리(핑크노이즈+빗방울) / 따뜻한 모닥불(브라운노이즈+크래클), 페이드 인·아웃 |

## 실행

```bash
npm install
npm run dev          # http://127.0.0.1:5183
npm run build        # 운영 빌드 (base=/oneul-wiro/)
npm run test         # 단위 테스트 (엔진·저장소·스텁 API·카드 조판)
npm run build:e2e && npm run e2e   # Playwright E2E (스텁 Supabase)
npm run build:local && npm run live  # 실제 Supabase 연동 검증 (로컬 dist-local)
LIVE_URL=https://hw3238.github.io/oneul-wiro/ npm run live   # 배포본 검증
npm run live:update  # 배포본 업데이트 기능 읽기 전용 확인 (DB 쓰기 없음)
```

> 이 환경의 Playwright 는 `LD_LIBRARY_PATH=/workspace/.deps/root/usr/lib/x86_64-linux-gnu:/workspace/.deps/root/lib/x86_64-linux-gnu` 가 필요합니다.

## 구조

```
src/
  lib/    engine.ts(위로 엔진) api.ts(실 DB) stub.ts(테스트용 가짜 DB) api-types.ts
          card.ts(Canvas 카드) audio.ts(BGM 합성) storage.ts(로컬 기록) config.ts
          version.ts(앱 버전 단일 출처) updater.ts(새 버전 확인·판단)
  components/ WriteScreen LetterScreen CardModal WallScreen PostSheet CalendarScreen
              MyScreen BreathModal AdminModal PlaneOverlay Header BottomNav ui Icons
android/  Capacitor Android 프로젝트 (applicationId com.hw3238.oneulwiro)
docs/screens/  E2E·라이브 검증 스크린샷
supabase/schema.sql  테이블·RPC·RLS 정책 원본
```

## 데이터

- **익명**: 회원가입 없음. 브라우저마다 `wiro:token`(익명 토큰)만 생성해 내 기록을 구분합니다.
- `public.wiro_posts` — content, mood, ai_letter, ai_quote, hearts, is_hidden, client_token
- `public.wiro_comments` — post_id, content, author_label, is_admin_reply, is_hidden
- RPC `increment_wiro_heart(p_post_id)` — 하트 +1 (숨김 글 제외)
- RLS: 숨김 글은 관리자만 조회·수정, 일반 사용자는 insert/select 만

## 버전 · 업데이트

앱은 켜질 때마다 `releases/version.json` 을 캐시 우회(`?t=`)로 한 번 조회하고, 실패하면 조용히 넘어갑니다.

| 위치 | 값 |
| --- | --- |
| `src/lib/version.ts` | `APP_VERSION` · `APP_VERSION_CODE` (앱이 비교하는 기준) |
| `package.json` | `version` |
| `android/app/build.gradle` | `versionCode` (정수, 스토어/설치 비교 기준) · `versionName` |
| `releases/version.json` | `version` · `versionCode` · `apkUrl` · `releaseNotes` · `updatedAt` |

- **APK**: 서버 `versionCode` 가 앱보다 크면 상단 배너 `새로운 버전(vX.X.X)이 준비되었어요` + **바로 업데이트** → APK 주소를 열어 다운로드·설치.
- **웹**: 배포된 `version` 이 지금 로드된 버전보다 새로우면 `새로워진 버전이 있어요 · 지금 적용하기` → `location.reload()`.
- **내 마음 → 앱 정보**: 현재 버전(`vX.X.X`) 표시와 **업데이트 확인** 버튼으로 언제든 직접 확인.
- 새 버전을 낼 때는 위 네 곳의 버전을 함께 올리고 `release-notes.txt` 를 고친 뒤 `bash scripts/deploy.sh` 를 실행합니다(`version.json` 은 배포 스크립트가 build.gradle 값으로 만듭니다).

## 관리자

앱 하단 **내 마음 → 관리자** 에서 `have323807@gmail.com` 계정으로 로그인하면 됩니다(비밀번호는 기존에 쓰던 Supabase Auth 비밀번호).
로그인 후에는 벽에서 숨김 처리·복구, 공식 답글 작성이 가능하고, 숨김 글은 반투명 + '숨김됨' 배지로 관리자에게만 보입니다.

## 테스트 현황

- 단위 테스트 **44 passed** (`npm run test`) — 버전 비교·업데이트 판단·캐시 우회 조회 13개 포함
- E2E **68/68 통과** (`npm run e2e`) — 로그인 없이 시작, 편지·카드(두 규격)·벽·하트·댓글·호흡·종이비행기·달력·관리자 숨김/복구/공식답글, 웹 즉시 업데이트 배너·수동 확인·APK 업데이트 배너와 다운로드, 390px 오버플로 0, 콘솔 에러 0
- 실연동 **11/11 통과** (`npm run live`) — 실제 Supabase insert / RPC / 댓글 / 다른 컨텍스트 조회
- 배포본 읽기 전용 확인 **7/7 통과** (`node scripts/live-shots.mjs`)
- APK: `assembleDebug` 성공, 디버그 서명 검증, `com.hw3238.oneulwiro` · 라벨 `오늘의 위로 벽`

### 테스트용 관리자 비밀번호(스텁 모드 전용)

E2E 는 실제 Supabase 를 건드리지 않도록 스텁 DB 를 쓰며, 스텁 관리자 비밀번호는 `wirowiro-admin` 입니다.
실제 관리자 계정 비밀번호와는 무관합니다.
