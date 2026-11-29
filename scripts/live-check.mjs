/**
 * 실제 Supabase 연동 검증 — 일반 사용자 흐름(작성·하트 RPC·댓글·재조회).
 *   node scripts/live-check.mjs              # 로컬 dist 빌드를 띄워 검증
 *   LIVE_URL=https://hw3238.github.io/oneul-wiro/ node scripts/live-check.mjs   # 배포본 검증
 *
 * QA 행은 client_token 'qa-live-...' 로 남는다. 관리자만 삭제할 수 있으므로
 * 결과 마지막에 정리용 SQL 을 출력한다(보고서에 그대로 옮겨 적는다).
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs', 'screens');
const PORT = 4186;
const SUPABASE_URL = 'https://tqizfektekneuuoyxobp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_S7P3QAMsvZxS5fFLURA0Tg_NrtptwWV';
const QA_TOKEN = `qa-live-${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)}`;

const EXTERNAL = process.env.LIVE_URL ?? '';
const BASE = EXTERNAL || `http://127.0.0.1:${PORT}/`;

mkdirSync(SHOTS, { recursive: true });

let server = null;
if (!EXTERNAL) {
  if (!existsSync(path.join(ROOT, 'dist-local', 'index.html'))) {
    console.error('dist-local 이 없습니다. 먼저 `npm run build:local` 을 실행하세요.');
    process.exit(1);
  }
  server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist-local'], {
    cwd: ROOT,
    stdio: 'ignore',
  });
}

const results = [];
const failures = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  if (!ok) failures.push(`${name} ${detail}`);
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const step = (n) => console.log(`\n▶ ${n} (${new Date().toISOString().slice(11, 19)})`);

async function rest(pathname) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathname}`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

async function main() {
  if (!EXTERNAL) await wait(900);
  console.log(`대상: ${BASE}`);

  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  });
  const errors = [];
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  step('1 첫 화면 · 실 DB 연결');
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  // QA 행을 식별할 수 있도록 토큰을 미리 고정한다
  await page.evaluate((token) => localStorage.setItem('wiro:token', token), QA_TOKEN);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="wiro-input"]', { timeout: 30000 });
  check('라이브 첫 화면 렌더', await page.locator('[data-testid="wiro-input"]').isVisible());
  await page.click('[data-testid="nav-wall"]');
  await wait(2500);
  const wallState = await page.locator('[data-testid="wall-error"]').count();
  check('실제 wiro_posts 조회 성공', wallState === 0);

  step('2 실제 DB 쓰기 (편지 → 벽)');
  await page.click('[data-testid="nav-write"]');
  await page.fill(
    '[data-testid="wiro-input"]',
    `[QA] 오늘 아무 일도 없었는데 마음이 이상하게 무거웠어요. 그냥 그런 날이었어요. (${QA_TOKEN})`,
  );
  await page.click('[data-testid="mood-그냥"]');
  await page.click('[data-testid="receive-comfort"]');
  await page.waitForSelector('[data-testid="letter"]');
  check('편지 생성', (await page.locator('.letter-title').count()) === 1);
  await page.click('[data-testid="post-to-wall"]');
  await page.waitForSelector('[data-testid="posted-open-wall"]', { timeout: 30000 });
  check('벽에 남기기 성공', true);

  let rows = await rest(`wiro_posts?select=id,hearts,client_token,is_hidden&client_token=eq.${QA_TOKEN}`);
  check('DB에 행 생성 확인', Array.isArray(rows.body) && rows.body.length >= 1, JSON.stringify(rows.body));
  const post = Array.isArray(rows.body) ? rows.body[0] : null;
  const postId = post?.id ?? '';

  step('3 하트 RPC · 댓글');
  await page.click('[data-testid="posted-open-wall"]');
  await page.waitForSelector('[data-testid="wall-grid"]', { timeout: 30000 });
  // 목록 새로고침이 끝나 내 글이 실제로 붙을 때까지 기다린다
  const myNote = page.locator('[data-testid="wall-note"]', { hasText: QA_TOKEN }).first();
  await myNote.waitFor({ timeout: 20000 });
  await myNote.locator('[data-testid="note-heart"]').click();
  await wait(2500);
  rows = await rest(`wiro_posts?select=hearts,client_token&id=eq.${postId}`);
  check('increment_wiro_heart RPC 반영', rows.body?.[0]?.hearts === 1, JSON.stringify(rows.body));
  await page.locator('[data-testid="wall-note"]').first().click();
  await page.waitForSelector('[data-testid="post-sheet"]');
  await page.fill('[data-testid="comment-input"]', '[QA] 오늘도 수고했어요 🤍');
  await page.click('[data-testid="comment-send"]');
  await wait(2500);
  const comments = await rest(`wiro_comments?select=id,content,post_id&post_id=eq.${postId}`);
  check('댓글 저장 확인', Array.isArray(comments.body) && comments.body.length >= 1, JSON.stringify(comments.body));
  await page.screenshot({ path: path.join(SHOTS, 'live-01-sheet.png') });
  await page.click('[data-testid="close-sheet"]');
  await wait(500);

  step('4 다른 기기(새 컨텍스트)에서 보이는지');
  const guest = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  const gp = await guest.newPage();
  await gp.goto(BASE, { waitUntil: 'networkidle' });
  await gp.waitForSelector('[data-testid="wiro-input"]');
  await gp.click('[data-testid="nav-wall"]');
  await gp.waitForSelector('[data-testid="wall-grid"]', { timeout: 30000 });
  const seen = await gp.locator('[data-testid="wall-note"]').first().innerText();
  check('익명 사용자에게도 같은 글이 보임', seen.includes('이상하게 무거웠어요') || seen.includes('QA'));
  await gp.screenshot({ path: path.join(SHOTS, 'live-02-wall.png'), fullPage: true });
  await guest.close();

  step('5 달력 동기화');
  await page.click('[data-testid="nav-calendar"]');
  await page.waitForSelector('[data-testid="calendar-grid"]');
  await wait(2000);
  check('달력에 기록 표시', (await page.locator('[data-testid="day-record"]').count()) >= 1);
  await page.screenshot({ path: path.join(SHOTS, 'live-03-calendar.png'), fullPage: true });

  step('6 관리자 로그인 화면(비밀번호 없이 진입만 확인)');
  await page.click('[data-testid="nav-my"]');
  await page.click('[data-testid="open-admin"]');
  await page.waitForSelector('[data-testid="admin-modal"]');
  check('관리자 로그인 모달 · 이메일 기본값', (await page.inputValue('[data-testid="admin-email"]')) === 'have323807@gmail.com');
  await page.click('[data-testid="close-modal"]');

  check('콘솔 에러 0', errors.filter((e) => !/favicon|manifest/i.test(e)).length === 0, errors.slice(0, 3).join(' | '));

  await browser.close();

  console.log(`\n결과: ${results.filter((r) => r.ok).length}/${results.length} 통과`);
  if (postId) {
    console.log('\n[정리용 SQL]  -- QA 행 삭제(관리자 권한/SQL Editor)');
    console.log(`delete from public.wiro_comments where post_id in (select id from public.wiro_posts where client_token like 'qa-live%');`);
    console.log(`delete from public.wiro_posts where client_token like 'qa-live%';`);
    console.log(`-- QA post id: ${postId}`);
    console.log(`-- QA client_token: ${QA_TOKEN}`);
  }
  if (failures.length) {
    console.log('\n실패:');
    failures.forEach((f) => console.log(' - ' + f));
    process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error('LIVE 예외:', e.message);
    process.exitCode = 1;
  })
  .finally(() => {
    if (server) server.kill();
  });
