/**
 * 《오늘의 위로 벽》 E2E — 스텁 Supabase 빌드(dist-e2e)로 전체 흐름을 검증한다.
 *   npm run build:e2e && node scripts/e2e.mjs
 *
 * 검증 항목
 *   1) 회원가입 없이 바로 쓰기 화면
 *   2) 기분 칩 6종 · BGM 컨트롤(실제 오디오 그래프 동작)
 *   3) 위로 편지 생성(제목·본문·한 줄)
 *   4) 1080×1350 / 1080×1620 위로 카드 PNG 생성
 *   5) 벽에 남기기 → 익명 글 저장
 *   6) 벽 목록·필터·토닥 하트(중복 방지)·토닥토닥 댓글
 *   7) 1분 숨 고르기 호흡 단계 진행
 *   8) 종이비행기로 날리기 → DB 저장 없음, 로컬 기록만
 *   9) 마음 달력(기록·연속일·감정 분포·상세 모달)
 *  10) 관리자 로그인 실패/성공, 숨김 처리·복구, 공식 답글 배지
 *  11) 숨긴 글이 일반 사용자 화면에서 사라짐
 *  12) 390px 가로 오버플로 0 · 콘솔 에러 0
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = 4183;
const BASE = `http://127.0.0.1:${PORT}/`;
const SHOTS = path.join(ROOT, 'docs', 'screens');
const ADMIN_EMAIL = 'have323807@gmail.com';
const ADMIN_PW = 'wirowiro-admin';

mkdirSync(SHOTS, { recursive: true });

if (!existsSync(path.join(ROOT, 'dist-e2e', 'index.html'))) {
  console.error('!! dist-e2e 가 없습니다. 먼저 `npm run build:e2e` 를 실행하세요.');
  process.exit(1);
}

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist-e2e'], {
  cwd: ROOT,
  stdio: 'ignore',
});

const results = [];
const failures = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  if (!ok) failures.push(`${name} ${detail}`);
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}


/** 문서용 스크린샷 — fullPage 에서 sticky 헤더가 중간에 반복되지 않도록 잠시 고정 해제 */
async function shot(page, file, full = true) {
  const restore = await page.evaluate((isFull) => {
    if (!isFull) return false;
    const bar = document.querySelector('.topbar');
    if (!bar) return false;
    const prev = bar.style.position;
    bar.style.position = 'static';
    const nav = document.querySelector('.bottom-nav');
    if (nav) nav.style.position = 'absolute';
    return true;
  }, full);
  await page.screenshot({ path: file, fullPage: full });
  if (restore) {
    await page.evaluate(() => {
      const bar = document.querySelector('.topbar');
      if (bar) bar.style.position = '';
      const nav = document.querySelector('.bottom-nav');
      if (nav) nav.style.position = '';
    });
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await wait(900);
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  });
  const consoleErrors = [];
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));

  const step = (n) => console.log(`\n▶ ${n} (${new Date().toISOString().slice(11, 19)})`);

  step('1 첫 화면 (회원가입 없음)');
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="wiro-input"]');
  check('첫 화면에 글쓰기 카드', await page.locator('[data-testid="wiro-input"]').isVisible());
  check('로그인·가입 요구 없음', (await page.locator('input[type="password"]').count()) === 0);
  check('감정 칩 6종', (await page.locator('[data-testid^="mood-"]').count()) === 6);
  check('하단 탭 4개', (await page.locator('.nav-item').count()) === 4);
  check('@oneul_wiro 표기', (await page.locator('text=@oneul_wiro').count()) >= 1);
  await shot(page, path.join(SHOTS, '01-write.png'));

  step('2 BGM (Web Audio 합성)');
  await page.click('[data-testid="bgm-toggle"]');
  await wait(700);
  let status = await page.evaluate(() => window.__wiro?.bgm?.status);
  check('BGM 켜짐 · AudioContext running', status?.on === true && status?.ctx === 'running', JSON.stringify(status));
  await page.click('[data-testid="bgm-open"]');
  await page.waitForSelector('[data-testid="bgm-mode-rain"]');
  await page.click('[data-testid="bgm-mode-rain"]');
  await wait(900);
  status = await page.evaluate(() => window.__wiro?.bgm?.status);
  check('빗소리 모드로 전환', status?.mode === 'rain' && status?.ctx === 'running', JSON.stringify(status));
  await page.click('[data-testid="bgm-open"]');
  await page.click('[data-testid="bgm-mode-fire"]');
  await wait(800);
  status = await page.evaluate(() => window.__wiro?.bgm?.status);
  check('모닥불 모드로 전환', status?.mode === 'fire' && status?.on === true, JSON.stringify(status));
  await page.click('[data-testid="bgm-open"]');
  await page.click('[data-testid="bgm-mode-piano"]');
  await wait(700);
  check('피아노 모드 복귀', (await page.evaluate(() => window.__wiro?.bgm?.status?.mode)) === 'piano');

  step('3 위로 편지 생성');
  const story =
    '오늘 회사에서 실수했는데 아무도 뭐라 하지 않았지만 하루 종일 마음이 무거웠어요. 퇴근길에 혼자 걷는데 갑자기 눈물이 날 것 같았어요.';
  await page.fill('[data-testid="wiro-input"]', story);
  await page.click('[data-testid="mood-서운함"]');
  check('기분 칩 선택 표시', (await page.getAttribute('[data-testid="mood-서운함"]', 'aria-pressed')) === 'true');
  await page.click('[data-testid="receive-comfort"]');
  await page.waitForSelector('[data-testid="letter"]');
  const title = (await page.locator('.letter-title').innerText()).trim();
  check('편지 제목', title.length >= 4, title);
  const paras = await page.locator('.letter-body p').count();
  check('다층 본문 문단', paras >= 6, `${paras}문단`);
  check('본문에 사용자 문장 인용', (await page.locator('.letter-body').innerText()).includes('퇴근길'));
  const quote = (await page.locator('.letter-quote .q-text').innerText()).trim();
  check('한 줄 위로', quote.length > 8, quote);
  check('워터마크 서명', (await page.locator('.letter-sign').innerText()).includes('오늘의 위로 벽'));
  await wait(700);
  await shot(page, path.join(SHOTS, '02-letter.png'));

  step('4 위로 카드 PNG');
  await page.click('[data-testid="open-card"]');
  await page.waitForSelector('[data-testid="card-image"]', { timeout: 30000 });
  const size45 = await page.evaluate(() => {
    const img = document.querySelector('[data-testid="card-image"]');
    return { w: img.naturalWidth, h: img.naturalHeight, len: img.src.length };
  });
  check('1080×1350 카드 생성', size45.w === 1080 && size45.h === 1350, JSON.stringify({ w: size45.w, h: size45.h }));
  check('카드 PNG 용량 충분', size45.len > 50000, `${Math.round(size45.len / 1024)}KB(base64)`);
  await page.click('[data-testid="ratio-9:16"]');
  await page.waitForFunction(
    () => {
      const img = document.querySelector('[data-testid="card-image"]');
      return Boolean(img && img.naturalHeight === 1620);
    },
    null,
    { timeout: 30000 },
  );
  const size916 = await page.evaluate(() => {
    const img = document.querySelector('[data-testid="card-image"]');
    return { w: img.naturalWidth, h: img.naturalHeight };
  });
  check('1080×1620 스토리 카드', size916.w === 1080 && size916.h === 1620, JSON.stringify(size916));
  await shot(page, path.join(SHOTS, '03-card.png'), false);
  await page.click('[data-testid="close-modal"]');
  await wait(400);

  step('5 벽에 남기기');
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('wiro:stub:db')).posts.length);
  await page.click('[data-testid="post-to-wall"]');
  await page.waitForSelector('[data-testid="posted-open-wall"]');
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('wiro:stub:db')).posts.length);
  check('DB에 익명 글 1건 저장', after === before + 1, `${before} → ${after}`);
  const stored = await page.evaluate(() => {
    const db = JSON.parse(localStorage.getItem('wiro:stub:db'));
    return db.posts[0];
  });
  check('저장된 글에 편지·한 줄 포함', stored.ai_letter.includes('퇴근길') && stored.ai_quote.length > 5);
  check('익명 토큰 저장', typeof stored.client_token === 'string' && stored.client_token.startsWith('wiro-'), stored.client_token);
  await page.click('[data-testid="posted-open-wall"]');
  await page.waitForSelector('[data-testid="wall-grid"]');
  check('벽에 내 글 표시', (await page.locator('[data-testid="wall-note"]').count()) === after);
  await page.waitForSelector('[data-testid="toast"]', { state: 'detached', timeout: 8000 }).catch(() => {});
  await shot(page, path.join(SHOTS, '04-wall.png'));

  step('6 벽 · 토닥 · 댓글');
  await page.click('[data-testid="filter-서운함"]');
  await wait(300);
  const filtered = await page.locator('[data-testid="wall-note"]').count();
  check('감정 필터 동작', filtered >= 1 && filtered < after, `${filtered}개`);
  await page.click('[data-testid="filter-all"]');
  await wait(300);
  const firstHeart = page.locator('[data-testid="note-heart"]').first();
  const heartBefore = parseInt((await firstHeart.innerText()).replace(/[^0-9]/g, ''), 10);
  await firstHeart.click();
  await wait(600);
  const heartAfterText = await page.locator('[data-testid="note-heart"]').first().innerText();
  const heartAfter = parseInt(heartAfterText.replace(/[^0-9]/g, ''), 10);
  check('토닥 하트 +1 (RPC)', heartAfter === heartBefore + 1, `${heartBefore} → ${heartAfter}`);
  await page.locator('[data-testid="note-heart"]').first().click();
  await wait(400);
  const heartTwice = parseInt((await page.locator('[data-testid="note-heart"]').first().innerText()).replace(/[^0-9]/g, ''), 10);
  check('같은 글 중복 토닥 방지', heartTwice === heartAfter, `${heartTwice}`);

  await page.locator('[data-testid="wall-note"]').first().click();
  await page.waitForSelector('[data-testid="post-sheet"]');
  await page.fill('[data-testid="comment-input"]', '오늘 하루도 정말 고생 많았어요 🤍');
  await page.click('[data-testid="comment-send"]');
  await page.waitForSelector('text=오늘 하루도 정말 고생 많았어요 🤍');
  const commentCount = await page.locator('[data-testid="comment-item"]').count();
  check('토닥토닥 댓글 등록', commentCount >= 1, `${commentCount}개`);
  check('일반 사용자에게 관리자 도구 숨김', (await page.locator('[data-testid="admin-post-tools"]').count()) === 0);
  await shot(page, path.join(SHOTS, '05-sheet.png'), false);
  await page.click('[data-testid="close-sheet"]');
  await wait(300);

  step('7 1분 숨 고르기');
  await page.click('[data-testid="nav-write"]');
  await wait(300);
  await page.click('[data-testid="open-breath"]');
  await page.waitForSelector('[data-testid="breath-circle"]');
  const phase1 = await page.locator('[data-testid="breath-phase"]').innerText();
  await wait(4600);
  const phase2 = await page.locator('[data-testid="breath-phase"]').innerText();
  check('호흡 단계가 바뀐다', phase1 !== phase2, `${phase1} → ${phase2}`);
  const scale = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="breath-circle"]');
    return el ? getComputedStyle(el).transform : '';
  });
  check('원형 호흡 애니메이션', scale !== 'none' && scale !== '', scale.slice(0, 28));
  await shot(page, path.join(SHOTS, '06-breath.png'), false);
  await page.click('[data-testid="breath-close"]');
  await wait(300);

  step('8 종이비행기로 날리기');
  await page.fill('[data-testid="wiro-input"]', '남기고 싶지 않은 마음이에요. 그냥 사라졌으면 좋겠어요.');
  await page.click('[data-testid="mood-막막함"]');
  const beforeFly = await page.evaluate(() => JSON.parse(localStorage.getItem('wiro:stub:db')).posts.length);
  await page.click('[data-testid="fly-away"]');
  await page.waitForSelector('[data-testid="plane-overlay"]');
  check('종이비행기 애니메이션', await page.locator('[data-testid="plane-overlay"]').isVisible());
  await page.waitForSelector('[data-testid="plane-overlay"]', { state: 'detached', timeout: 8000 });
  const afterFly = await page.evaluate(() => JSON.parse(localStorage.getItem('wiro:stub:db')).posts.length);
  check('날린 마음은 DB에 저장되지 않음', afterFly === beforeFly, `${beforeFly} → ${afterFly}`);
  const flownRecord = await page.evaluate(() => {
    const records = JSON.parse(localStorage.getItem('wiro:records') ?? '[]');
    return records.find((r) => r.flown);
  });
  check('로컬 기록에 날림 표시', Boolean(flownRecord) && flownRecord.content === '');

  step('9 마음 달력');
  await page.click('[data-testid="nav-calendar"]');
  await page.waitForSelector('[data-testid="calendar-grid"]');
  check('달력 그리드', (await page.locator('.cal-cell:not(.empty)').count()) >= 28);
  check('기록 있는 날 표시', (await page.locator('.cal-cell .dot').count()) >= 1);
  check('연속 기록 통계', parseInt(await page.locator('[data-testid="stat-streak"]').innerText(), 10) >= 1);
  const dayRecords = await page.locator('[data-testid="day-record"]').count();
  check('오늘의 기록 목록', dayRecords >= 1, `${dayRecords}개`);
  await page.waitForSelector('[data-testid="toast"]', { state: 'detached', timeout: 8000 }).catch(() => {});
  await shot(page, path.join(SHOTS, '07-calendar.png'));
  await page.locator('[data-testid="day-record"]').first().click();
  await page.waitForSelector('[data-testid="record-modal"]');
  check('기록 상세 모달', await page.locator('[data-testid="record-modal"]').isVisible());
  await shot(page, path.join(SHOTS, '07b-record-modal.png'), false);
  await page.click('[data-testid="close-modal"]');
  await wait(300);

  step('10 관리자 로그인');
  await page.click('[data-testid="nav-my"]');
  await wait(400);
  await shot(page, path.join(SHOTS, '08-my.png'));
  await page.click('[data-testid="open-admin"]');
  await page.waitForSelector('[data-testid="admin-modal"]');
  check('관리자 이메일 기본값', (await page.inputValue('[data-testid="admin-email"]')) === ADMIN_EMAIL);
  await page.fill('[data-testid="admin-password"]', 'wrong-password');
  await page.click('[data-testid="admin-submit"]');
  await page.waitForSelector('[data-testid="admin-error"]');
  check('잘못된 비밀번호 거절', (await page.locator('[data-testid="admin-error"]').innerText()).includes('맞지 않아요'));
  await page.fill('[data-testid="admin-password"]', ADMIN_PW);
  await page.click('[data-testid="admin-submit"]');
  await page.waitForSelector('[data-testid="admin-banner"]');
  check('관리자 로그인 성공', (await page.locator('[data-testid="admin-banner"]').innerText()).includes('관리자'));

  step('11 숨김 처리 · 복구 · 공식 답글');
  await page.click('[data-testid="nav-wall"]');
  await page.waitForSelector('[data-testid="wall-grid"]');
  await page.locator('[data-testid="wall-note"]').first().click();
  await page.waitForSelector('[data-testid="admin-post-tools"]');
  check('관리자 도구 노출', await page.locator('[data-testid="toggle-post-hidden"]').isVisible());
  await page.click('[data-testid="toggle-post-hidden"]');
  await page.waitForSelector('text=숨김됨');
  check('숨김 처리', (await page.locator('[data-testid="toggle-post-hidden"]').innerText()).includes('숨김 해제'));

  await page.click('[data-testid="admin-reply-toggle"]');
  await page.fill('[data-testid="comment-input"]', '오늘 하루도 정말 수고했어요. 여기서는 다 꺼내도 괜찮아요.');
  await page.click('[data-testid="comment-send"]');
  await page.waitForSelector('.comment.admin .badge');
  check('공식 답글 배지 (오늘의 위로 벽 🤍)', (await page.locator('.comment.admin .badge').last().innerText()).includes('오늘의 위로 벽'));
  await shot(page, path.join(SHOTS, '09-admin-sheet.png'), false);
  await page.click('[data-testid="close-sheet"]');
  await wait(400);

  const adminNotes = await page.locator('[data-testid="wall-note"]').count();
  check('관리자에게는 숨긴 글도 보임', adminNotes === after, `${adminNotes}개`);

  // 관리자 로그아웃 후 일반 사용자 뷰에서 숨긴 글이 사라져야 한다
  await page.click('[data-testid="nav-my"]');
  await page.waitForSelector('[data-testid="admin-logout"]');
  await page.click('[data-testid="admin-logout"]');
  await page.waitForSelector('[data-testid="open-admin"]');
  await page.click('[data-testid="nav-wall"]');
  await wait(800);
  const visibleNotes = await page.locator('[data-testid="wall-note"]').count();
  check('일반 사용자 화면에서 숨긴 글 제외', visibleNotes === after - 1, `${visibleNotes} / ${after}`);

  step('12 숨김 해제 복구 확인');
  await page.click('[data-testid="nav-my"]');
  await page.click('[data-testid="open-admin"]');
  await page.fill('[data-testid="admin-password"]', ADMIN_PW);
  await page.click('[data-testid="admin-submit"]');
  await page.waitForSelector('[data-testid="admin-banner"]');
  await page.click('[data-testid="nav-wall"]');
  await wait(700);
  await page.locator('[data-testid="wall-note"].hidden-note').first().click();
  await page.waitForSelector('[data-testid="toggle-post-hidden"]');
  await page.click('[data-testid="toggle-post-hidden"]');
  await page.waitForSelector('text=글을 다시 보이게 했어요.');
  await page.click('[data-testid="close-sheet"]');
  await wait(800);
  await page.click('[data-testid="nav-my"]');
  await page.click('[data-testid="admin-logout"]');
  await wait(600);
  await page.click('[data-testid="nav-wall"]');
  await wait(700);
  check('숨김 해제 후 다시 보임', (await page.locator('[data-testid="wall-note"]').count()) === after);

  step('13 390px 오버플로 · 콘솔');
  for (const tab of ['write', 'wall', 'calendar', 'my']) {
    await page.click(`[data-testid="nav-${tab}"]`);
    await wait(400);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    check(`${tab} 탭 390px 오버플로 0`, overflow.scrollWidth <= overflow.clientWidth + 1, JSON.stringify(overflow));
  }
  check('콘솔 에러 0', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  await browser.close();

  console.log(`\n결과: ${results.filter((r) => r.ok).length}/${results.length} 통과`);
  if (failures.length) {
    console.log('\n실패:');
    failures.forEach((f) => console.log(' - ' + f));
    process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error('E2E 예외:', e);
    process.exitCode = 1;
  })
  .finally(() => {
    server.kill();
  });
