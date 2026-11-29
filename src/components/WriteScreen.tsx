import { MOODS, MOOD_META } from '../lib/types';
import { Flower, Heart, Pen, Plane, Wind, WallIcon, Sparkle } from './Icons';
import { MoodIcon } from './ui';

export function WriteScreen({
  text,
  onText,
  mood,
  onMood,
  onSubmit,
  onFly,
  onBreath,
  onWall,
  busy,
}: {
  text: string;
  onText: (v: string) => void;
  mood: string;
  onMood: (m: string) => void;
  onSubmit: () => void;
  onFly: () => void;
  onBreath: () => void;
  onWall: () => void;
  busy: boolean;
}) {
  const empty = text.trim().length === 0;
  return (
    <div className="screen">
      <div className="hero">
        <h1>오늘 어떤 하루였나요?</h1>
        <p>편하게 털어놓아도 괜찮아요.</p>
      </div>

      <div className="write-card">
        <div className="sticker" aria-hidden>
          <Heart filled />
        </div>
        <label htmlFor="wiro-input" className="sr-only" style={{ position: 'absolute', left: -9999 }}>
          오늘의 마음
        </label>
        <textarea
          id="wiro-input"
          data-testid="wiro-input"
          value={text}
          maxLength={1000}
          onChange={(e) => onText(e.target.value)}
          placeholder="오늘의 이야기를 적어보세요…"
          aria-label="오늘의 마음 적기"
        />
        <div className="write-meta">
          <span>여기 적은 글은 익명으로 남아요</span>
          <span className={`count${text.length > 900 ? ' warn' : ''}`}>{text.length} / 1000</span>
        </div>
      </div>

      <div className="orn">
        <Flower />
        <span>지금 내 마음에 가장 가까운 감정은?</span>
        <Flower />
      </div>

      <div className="mood-row" role="group" aria-label="오늘의 기분 선택">
        {MOODS.map((m) => {
          const sel = mood === m;
          const meta = MOOD_META[m];
          return (
            <button
              key={m}
              type="button"
              className={`mood-chip${sel ? ' sel' : ''}`}
              style={
                sel
                  ? { background: `linear-gradient(165deg, ${meta.fg} 0%, ${shade(meta.fg, -0.12)} 100%)`, color: '#fffdf8' }
                  : { background: meta.bg, color: meta.fg, borderColor: `${meta.fg}33` }
              }
              aria-pressed={sel}
              onClick={() => onMood(m)}
              data-testid={`mood-${m}`}
            >
              <MoodIcon mood={m} />
              <span>{m}</span>
            </button>
          );
        })}
      </div>

      <div style={{ marginTop: 18 }}>
        <button
          type="button"
          className="btn-primary"
          onClick={onSubmit}
          disabled={empty || busy}
          data-testid="receive-comfort"
        >
          <Heart filled />
          <span>오늘의 위로 받기</span>
        </button>
      </div>

      <div style={{ textAlign: 'center', marginTop: 6 }}>
        <button type="button" className="btn-quiet" onClick={onFly} disabled={empty} data-testid="fly-away">
          <Plane />
          벽에 남기지 않고 하늘로 날려 보내기
        </button>
      </div>

      <div className="quick-row">
        <button type="button" className="quick-card" onClick={onBreath} data-testid="open-breath">
          <span className="qc-top">
            <Wind />
            1분 숨 고르기
          </span>
          <span className="qc-sub">4초 들이쉬고 6초 내쉬는 호흡</span>
        </button>
        <button type="button" className="quick-card" onClick={onWall} data-testid="open-wall">
          <span className="qc-top">
            <WallIcon />
            오늘의 벽
          </span>
          <span className="qc-sub">서로의 하루가 머무는 곳</span>
        </button>
      </div>

      <div className="quick-row" style={{ marginTop: 10 }}>
        <div className="quick-card" style={{ cursor: 'default' }}>
          <span className="qc-top">
            <Pen />
            이렇게 남겨요
          </span>
          <span className="qc-sub">적은 글에 따뜻한 위로 편지와 카드가 함께 와요</span>
        </div>
        <div className="quick-card" style={{ cursor: 'default' }}>
          <span className="qc-top">
            <Sparkle />
            익명이에요
          </span>
          <span className="qc-sub">이름도, 가입도 없이 마음만 남기면 돼요</span>
        </div>
      </div>

      <p className="foot-quote">
        오늘도 버텨낸 당신에게
        <br />
        작은 위로 한 조각을 건네요.
        <br />
        <a href="https://www.threads.net/@oneul_wiro" target="_blank" rel="noreferrer">
          스레드 @oneul_wiro
        </a>
      </p>
    </div>
  );
}

function shade(hex: string, amount: number): string {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * (1 + amount))));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * (1 + amount))));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * (1 + amount))));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
