/**
 * 배포본 읽기 전용 확인 — 업데이트 기능 (DB 쓰기 없음)
 *   node scripts/live-update-check.mjs
 */
import { chromium } from 'playwright';
import path from 'node:path';

const URL = 'https://hw3238.github.io/oneul-wiro/';
const SHOTS = path.resolve('.', 'docs', 'screens');
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'ko-KR',
  timezoneId: 'Asia/Seoul',
});
const page = await context.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

const info = await page.request.get(`${URL}releases/version.json`);
const versionJson = await info.json();
check('releases/version.json 200', info.status() === 200, `HTTP ${info.status()}`);
check('배포 버전 1.0.1 · code 2', versionJson.version === '1.0.1' && versionJson.versionCode === 2, JSON.stringify({ v: versionJson.version, c: versionJson.versionCode }));
check('필수 필드(apkUrl·releaseNotes·updatedAt)', Boolean(versionJson.apkUrl && versionJson.releaseNotes && versionJson.updatedAt));

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForSelector('[data-testid="wiro-input"]', { timeout: 30000 });
await page.waitForTimeout(1200);
check('최신 배포본에서는 업데이트 배너 없음', (await page.locator('[data-testid="update-banner"]').count()) === 0);

await page.screenshot({ path: path.join(SHOTS, '13-live-write.png') });

await page.click('[data-testid="nav-my"]');
await page.waitForSelector('[data-testid="app-version"]');
const shown = (await page.locator('[data-testid="app-version"]').innerText()).trim();
check('내 마음 탭에 v1.0.1 표시', shown === 'v1.0.1', shown);

await page.click('[data-testid="check-update"]');
await page.waitForFunction(
  () => document.querySelector('[data-testid="check-update-state"]')?.textContent?.includes('최신'),
  null,
  { timeout: 20000 },
);
check('수동 업데이트 확인 → 최신 안내', (await page.locator('[data-testid="check-update-state"]').innerText()).includes('최신'));
await page.waitForSelector('[data-testid="toast"]', { state: 'detached', timeout: 8000 }).catch(() => {});
await page.screenshot({ path: path.join(SHOTS, '14-live-my.png'), fullPage: true });

const overflow = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
}));
check('390px 오버플로 0', overflow.scrollWidth <= overflow.clientWidth + 1, JSON.stringify(overflow));
check('콘솔 에러 0', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
console.log(`\n결과: ${results.filter((r) => r.ok).length}/${results.length} 통과`);
if (results.some((r) => !r.ok)) process.exitCode = 1;
