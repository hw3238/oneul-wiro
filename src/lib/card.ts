import type { Letter } from './types';
import { MOOD_META } from './types';

export type CardRatio = '4:5' | '9:16';

const SIZE: Record<CardRatio, { w: number; h: number }> = {
  '4:5': { w: 1080, h: 1350 },
  '9:16': { w: 1080, h: 1620 },
};

/** 글자 단위 줄바꿈 (한국어) — 닫는 문장부호가 줄 첫머리에 오지 않도록 */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  text.split('\n').forEach((paragraph) => {
    const p = paragraph.trim();
    if (!p) return;
    let line = '';
    for (let i = 0; i < p.length; i += 1) {
      const ch = p[i];
      const candidate = line + ch;
      if (measure(candidate) > maxWidth && line.length > 0) {
        if (/[.,!?~…」』)\]]/.test(ch)) {
          lines.push(candidate);
          line = '';
          continue;
        }
        lines.push(line);
        line = ch === ' ' ? '' : ch;
      } else {
        line = candidate;
      }
    }
    if (line.trim()) lines.push(line.trimEnd());
  });

  // 마지막 줄에 한두 글자만 남는 '외톨이 줄'을 줄인다
  for (let i = 1; i < lines.length; i += 1) {
    while (lines[i].length > 0 && lines[i].length < 4 && lines[i - 1].length > 8) {
      const prev = lines[i - 1];
      const moved = prev.slice(-1);
      const cand = prev.slice(0, -1);
      if (measure(cand) > maxWidth) break;
      lines[i - 1] = cand.trimEnd();
      lines[i] = moved + lines[i];
    }
  }
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.72);
  ctx.bezierCurveTo(cx - s * 1.5, cy - s * 0.15, cx - s * 0.62, cy - s * 1.12, cx, cy - s * 0.42);
  ctx.bezierCurveTo(cx + s * 0.62, cy - s * 1.12, cx + s * 1.5, cy - s * 0.15, cx, cy + s * 0.72);
  ctx.closePath();
  ctx.fill();
}

function grainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 180;
  tile.height = 180;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const img = tctx.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + Math.random() * 110;
    img.data[i] = v;
    img.data[i + 1] = v * 0.92;
    img.data[i + 2] = v * 0.82;
    img.data[i + 3] = 14;
  }
  tctx.putImageData(img, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}

export async function ensureFonts(): Promise<void> {
  if (document.fonts && document.fonts.load) {
    try {
      await Promise.all([document.fonts.load('46px "Wiro Serif"'), document.fonts.load('28px "Wiro Sans"')]);
      await document.fonts.ready;
    } catch {
      /* 폰트를 못 불러와도 기본 글꼴로 그린다 */
    }
  }
}

export type CardOptions = {
  letter: Letter;
  content: string;
  ratio: CardRatio;
  dateText: string;
};

export async function renderCard(opts: CardOptions): Promise<string> {
  await ensureFonts();
  const { w, h } = SIZE[opts.ratio];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');

  const meta = MOOD_META[opts.letter.mood] ?? MOOD_META['그냥'];

  // 배경 — 크림 종이 + 위에서 내려오는 햇살
  const bg = ctx.createLinearGradient(0, 0, w * 0.35, h);
  bg.addColorStop(0, '#FFF9F0');
  bg.addColorStop(0.45, '#FDF3E4');
  bg.addColorStop(1, '#F8E7D5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.18, -h * 0.05, 60, w * 0.18, -h * 0.05, w * 1.05);
  glow.addColorStop(0, 'rgba(255,244,222,0.95)');
  glow.addColorStop(0.55, 'rgba(255,240,218,0.35)');
  glow.addColorStop(1, 'rgba(255,240,218,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const bottomWarm = ctx.createLinearGradient(0, h * 0.55, 0, h);
  bottomWarm.addColorStop(0, 'rgba(244,206,178,0)');
  bottomWarm.addColorStop(1, 'rgba(240,196,166,0.42)');
  ctx.fillStyle = bottomWarm;
  ctx.fillRect(0, 0, w, h);

  const grain = grainPattern(ctx);
  if (grain) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 안쪽 프레임
  ctx.strokeStyle = 'rgba(198,152,112,0.30)';
  ctx.lineWidth = 2;
  roundRect(ctx, 52, 52, w - 104, h - 104, 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.lineWidth = 1;
  roundRect(ctx, 60, 60, w - 120, h - 120, 22);
  ctx.stroke();

  // 하트 스탬프
  ctx.save();
  ctx.shadowColor = 'rgba(206,120,86,0.30)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = opts.letter.crisis ? '#E79F8E' : '#EFA88A';
  heart(ctx, w / 2, 158, 58);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  heart(ctx, w / 2, 158, 58);
  ctx.stroke();

  // 제목
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6B4E3D';
  ctx.font = '600 47px "Wiro Serif"';
  ctx.fillText(opts.letter.title, w / 2, 268);

  ctx.strokeStyle = 'rgba(206,158,124,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 36, 300);
  ctx.lineTo(w / 2 + 36, 300);
  ctx.stroke();

  // 카드에는 편지의 핵심 문장만 담는다 (길면 카드가 답답해진다)
  const rich = opts.ratio === '9:16';
  const body = [
    opts.letter.reflection,
    opts.letter.empathy[0] ?? '',
    rich ? opts.letter.normalize : '',
    opts.letter.closing,
  ].filter((line) => Boolean(line && line.trim()) && !line.startsWith('혹시 지금 많이 위험한'));
  const quote = opts.letter.quote;
  const maxWidth = w - 250;

  // 인사말
  ctx.fillStyle = 'rgba(126, 99, 78, 0.9)';
  ctx.font = '28px "Wiro Serif"';
  ctx.textAlign = 'center';
  ctx.fillText(opts.letter.greeting, w / 2, 352);

  // 본문이 카드에 맞도록 글자 크기를 줄여가며 계산
  let font = 40;
  let lines: string[] = [];
  let lineHeight = 0;
  const bodyTop = 412;
  const footerTop = h - 186;
  const boxY = footerTop - 206;
  const bodyBottom = boxY - 34;

  for (; font >= 28; font -= 2) {
    ctx.font = `${font}px "Wiro Serif"`;
    lineHeight = Math.round(font * (rich ? 1.95 : 1.86));
    lines = [];
    body.forEach((paragraph, idx) => {
      const wrapped = wrapText(paragraph, maxWidth, (s) => ctx.measureText(s).width);
      if (idx > 0) lines.push('');
      lines.push(...wrapped);
    });
    if (bodyTop + lines.length * lineHeight <= bodyBottom) break;
  }

  ctx.fillStyle = '#4E3A2E';
  ctx.font = `${font}px "Wiro Serif"`;
  ctx.textAlign = 'center';
  const fitLines = Math.max(1, Math.floor((bodyBottom - bodyTop) / lineHeight));
  const drawLines = lines.length > fitLines ? lines.slice(0, fitLines) : lines;
  const totalHeight = drawLines.length * lineHeight;
  let y = bodyTop + Math.max(0, (bodyBottom - bodyTop - totalHeight) / 2);
  drawLines.forEach((line) => {
    if (line) ctx.fillText(line, w / 2, y);
    y += lineHeight;
  });

  ctx.save();
  ctx.fillStyle = 'rgba(255,252,244,0.72)';
  roundRect(ctx, 120, boxY, w - 240, 168, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(214,168,132,0.42)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 120, boxY, w - 240, 168, 26);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = meta.fg;
  ctx.font = '22px "Wiro Sans"';
  ctx.fillText('오늘의 한 줄', w / 2, boxY + 46);

  let qFont = 33;
  let qLines: string[] = [];
  for (; qFont >= 22; qFont -= 2) {
    ctx.font = `${qFont}px "Wiro Serif"`;
    qLines = wrapText(`“${quote}”`, w - 340, (s) => ctx.measureText(s).width);
    if (qLines.length <= 2) break;
  }
  ctx.fillStyle = '#5C4536';
  ctx.font = `${qFont}px "Wiro Serif"`;
  const qStart = boxY + 100;
  qLines.slice(0, 2).forEach((line, i) => ctx.fillText(line, w / 2, qStart + i * (qFont * 1.55)));

  // 푸터
  ctx.strokeStyle = 'rgba(198,152,112,0.35)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, footerTop + 6);
  ctx.lineTo(w - 150, footerTop + 6);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#8A6A54';
  ctx.font = '500 27px "Wiro Sans"';
  ctx.fillText('@oneul_wiro · 오늘의 위로 벽', w / 2, footerTop + 66);
  ctx.fillStyle = 'rgba(138,106,84,0.72)';
  ctx.font = '23px "Wiro Sans"';
  ctx.fillText(opts.dateText, w / 2, footerTop + 104);

  return canvas.toDataURL('image/png');
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(',');
  const mime = /:(.*?);/.exec(head)?.[1] ?? 'image/png';
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** 저장 또는 공유 — 웹은 다운로드, 앱은 공유 시트(사진첩 저장 가능) */
export async function saveCardImage(dataUrl: string, filename: string): Promise<'shared' | 'downloaded'> {
  const isNative = typeof window !== 'undefined' && Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  if (isNative) {
    try {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');
      const base64 = dataUrl.split(',')[1];
      const saved = await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.Cache,
      });
      await Share.share({ title: '오늘의 위로 카드', text: '오늘도 버텨낸 나에게 🤍', url: saved.uri, dialogTitle: '위로 카드 저장' });
      return 'shared';
    } catch {
      /* 공유가 막히면 아래 다운로드로 */
    }
  }
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'downloaded';
}
