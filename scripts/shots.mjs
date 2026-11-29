/**
 * 디자인 확인용 스크린샷 — 스텁 빌드(dist-e2e)를 띄워 주요 화면을 찍는다.
 *   node scripts/shots.mjs [출력폴더]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = process.argv[2] ? path.resolve(ROOT, process.argv[2]) : path.join(ROOT, 'docs', 'screens');
const PORT = 4190;
const BASE = `http://127.0.0.1:${PORT}/`;
mkdirSync(OUT, { recursive: true });

if (!existsSync(path.join(ROOT, 'dist-e2e', 'index.html'))) {
  console.error('dist-e2e 없음 — npm run build:e2e 먼저');
  process.exit(1);
}

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist-e2e'], {
  cwd: ROOT,
  stdio: 'ignore',
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await wait(800);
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
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="wiro-input"]');
  await wait(600);
  await page.screenshot({ path: path.join(OUT, '01-write.png'), fullPage: true });

  await page.fill(
    '[data-testid="wiro-input"]',
    '오늘 회사에서 실수했는데 아무도 뭐라 하지 않았지만 하루 종일 마음이 무거웠어요. 퇴근길에 혼자 걷는데 갑자기 눈물이 날 것 같았어요.',
  );
  await page.click('[data-testid="mood-서운함"]');
  await page.click('[data-testid="receive-comfort"]');
  await page.waitForSelector('[data-testid="letter"]');
  await wait(900);
  await page.screenshot({ path: path.join(OUT, '02-letter.png'), fullPage: true });

  await page.click('[data-testid="open-card"]');
  await page.waitForSelector('[data-testid="card-image"]', { timeout: 30000 });
  await wait(500);
  await page.screenshot({ path: path.join(OUT, '03-card.png') });
  await page.click('[data-testid="close-modal"]');
  await wait(400);

  await page.click('[data-testid="post-to-wall"]');
  await wait(900);
  await page.click('[data-testid="posted-open-wall"]');
  await wait(900);
  await page.screenshot({ path: path.join(OUT, '04-wall.png'), fullPage: true });

  await page.locator('[data-testid="wall-note"]').first().click();
  await wait(600);
  await page.screenshot({ path: path.join(OUT, '05-sheet.png') });
  await page.click('[data-testid="close-sheet"]');
  await wait(300);

  await page.click('[data-testid="nav-calendar"]');
  await wait(700);
  await page.screenshot({ path: path.join(OUT, '06-calendar.png'), fullPage: true });

  await page.click('[data-testid="nav-write"]');
  await wait(300);
  await page.click('[data-testid="open-breath"]');
  await wait(1500);
  await page.screenshot({ path: path.join(OUT, '07-breath.png') });
  await page.click('[data-testid="close-modal"]');
  await wait(300);

  await page.click('[data-testid="nav-my"]');
  await wait(600);
  await page.screenshot({ path: path.join(OUT, '08-my.png'), fullPage: true });

  console.log(errors.length ? `콘솔 에러 ${errors.length}: ${errors.slice(0, 3).join(' | ')}` : '콘솔 에러 0');
  await browser.close();
}

main()
  .catch((e) => {
    console.error('실패', e.message);
    process.exitCode = 1;
  })
  .finally(() => server.kill());
