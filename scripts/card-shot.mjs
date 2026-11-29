/** 카드 PNG 원본 크기 확인용 — 스텁 빌드에서 카드를 만들고 파일로 저장한다 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '.tmp');
const PORT = 4192;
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
  await wait(700);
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
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.fill(
    '[data-testid="wiro-input"]',
    '오늘 회사에서 실수했는데 아무도 뭐라 하지 않았지만 하루 종일 마음이 무거웠어요. 퇴근길에 혼자 걷는데 갑자기 눈물이 날 것 같았어요.',
  );
  await page.click('[data-testid="mood-서운함"]');
  await page.click('[data-testid="receive-comfort"]');
  await page.waitForSelector('[data-testid="letter"]');
  await page.click('[data-testid="open-card"]');
  await page.waitForSelector('[data-testid="card-image"]', { timeout: 30000 });
  for (const ratio of ['4:5', '9:16']) {
    await page.click(`[data-testid="ratio-${ratio}"]`);
    await page.waitForFunction(
      () => {
        const img = document.querySelector('[data-testid="card-image"]');
        return Boolean(img && (img.getAttribute('src') || '').length > 5000);
      },
      null,
      { timeout: 20000 },
    ).catch(() => {});
    await wait(1800);
    const src = await page.getAttribute('[data-testid="card-image"]', 'src');
    const b64 = (src ?? '').split(',')[1] ?? '';
    const file = path.join(OUT, `card-${ratio.replace(':', 'x')}.png`);
    writeFileSync(file, Buffer.from(b64, 'base64'));
    console.log(file, Math.round(b64.length / 1024) + 'KB');
  }
  await browser.close();
}

main()
  .catch((e) => {
    console.error('실패', e.message);
    process.exitCode = 1;
  })
  .finally(() => server.kill());
