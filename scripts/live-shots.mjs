/**
 * 배포본 읽기 전용 확인 + 스크린샷 — DB에 아무것도 쓰지 않는다.
 *   LIVE_URL=https://hw3238.github.io/oneul-wiro/ node scripts/live-shots.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'docs', 'screens');
const URL = process.env.LIVE_URL ?? 'https://hw3238.github.io/oneul-wiro/';
mkdirSync(SHOTS, { recursive: true });

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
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

  console.log(`대상: ${URL}`);
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="wiro-input"]');
  check('배포본 첫 화면 렌더', await page.locator('[data-testid="wiro-input"]').isVisible());
  await wait(600);
  await page.screenshot({ path: path.join(SHOTS, 'live-00-write.png'), fullPage: true });

  // 편지 생성 → 카드 생성 (DB 쓰기 없음)
  await page.fill(
    '[data-testid="wiro-input"]',
    '오늘 퇴근길에 문득 아무도 모르는 것 같아서 마음이 가라앉았어요. 그래도 이 벽에 적어두고 나니 조금은 나아지네요.',
  );
  await page.click('[data-testid="mood-외로움"]');
  await page.click('[data-testid="receive-comfort"]');
  await page.waitForSelector('[data-testid="letter"]');
  check('배포본 위로 편지 생성', (await page.locator('.letter-title').count()) === 1);
  await wait(800);
  await page.screenshot({ path: path.join(SHOTS, 'live-01-letter.png'), fullPage: true });

  await page.click('[data-testid="open-card"]');
  await page.waitForSelector('[data-testid="card-image"]', { timeout: 30000 });
  const dims = await page.evaluate(() => {
    const img = document.querySelector('[data-testid="card-image"]');
    return { w: img.naturalWidth, h: img.naturalHeight };
  });
  check('배포본 카드 1080×1350', dims.w === 1080 && dims.h === 1350, JSON.stringify(dims));
  await page.screenshot({ path: path.join(SHOTS, 'live-02-card.png') });
  await page.click('[data-testid="close-modal"]');
  await wait(300);

  // 벽 읽기(공개 글 조회) + 호흡 모달
  await page.click('[data-testid="nav-wall"]');
  await wait(2500);
  check('배포본에서 공개 글 조회', (await page.locator('[data-testid="wall-error"]').count()) === 0);
  await page.screenshot({ path: path.join(SHOTS, 'live-03-wall.png'), fullPage: true });

  await page.click('[data-testid="nav-write"]');
  await page.click('[data-testid="open-breath"]');
  await wait(1200);
  check('1분 숨 고르기 동작', (await page.locator('[data-testid="breath-circle"]').count()) === 1);

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  check('390px 오버플로 0', overflow.scrollWidth <= overflow.clientWidth + 1, JSON.stringify(overflow));
  check('콘솔 에러 0', errors.filter((e) => !/favicon|manifest/i.test(e)).length === 0, errors.slice(0, 3).join(' | '));

  await browser.close();
  const okCount = results.filter((r) => r.ok).length;
  console.log(`\n결과: ${okCount}/${results.length} 통과`);
  if (okCount !== results.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error('실패', e.message);
  process.exitCode = 1;
});
