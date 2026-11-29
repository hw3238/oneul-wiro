import { useEffect, useRef } from 'react';
import type { Letter } from '../lib/types';
import { letterParagraphs } from '../lib/engine';
import { ChevronLeft, Download, Heart, Plane, Threads, WallIcon } from './Icons';

export function LetterScreen({
  letter,
  dateText,
  posted,
  busy,
  onBack,
  onCard,
  onPost,
  onFly,
  onWall,
}: {
  letter: Letter;
  dateText: string;
  posted: boolean;
  busy: boolean;
  onBack: () => void;
  onCard: () => void;
  onPost: () => void;
  onFly: () => void;
  onWall: () => void;
}) {
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView({ block: 'start' });
    window.scrollTo({ top: 0 });
  }, []);

  const paragraphs = letterParagraphs(letter);

  return (
    <div className="letter-wrap" ref={top}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0 14px' }}>
        <button type="button" className="btn-line" onClick={onBack} data-testid="letter-back">
          <ChevronLeft />
          뒤로
        </button>
        <span style={{ fontSize: 11, letterSpacing: '0.16em', color: 'var(--ink-faint)' }}>오늘의 위로</span>
      </div>

      <article className="letter-paper" data-testid="letter">
        <div className="letter-stamp">
          <Heart filled />
        </div>
        <h2 className="letter-title">{letter.title}</h2>
        <div className="letter-date">{dateText}</div>
        <div className="letter-rule" />
        <div className="letter-body">
          <p style={{ color: '#7a5f4b' }}>{letter.greeting}</p>
          {paragraphs
            .filter((p) => !p.startsWith('혹시 지금 많이 위험한'))
            .map((p, i) => (
              <p key={i} style={{ animationDelay: `${0.12 + i * 0.09}s` }}>
                {p}
              </p>
            ))}
        </div>

        <div className="letter-quote">
          <div className="q-label">오늘의 한 줄</div>
          <div className="q-text">“{letter.quote}”</div>
        </div>

        <div className="letter-sign">— 오늘의 위로 벽 🤍</div>
      </article>

      {letter.crisis && (
        <div className="crisis-card" data-testid="crisis-card">
          <strong>혼자 견디지 않아도 괜찮아요</strong>
          지금 많이 힘들다면, 언제든 이야기를 들어주는 사람들이 있어요.
          <br />
          자살예방상담 <a href="tel:109">109</a> · 정신건강상담 <a href="tel:15770199">1577-0199</a> (24시간)
          <br />
          당신은 지금 이 순간에도 충분히 소중한 사람이에요.
        </div>
      )}

      <div className="letter-actions">
        <div className="action-row">
          <button type="button" className="btn-soft" onClick={onCard} data-testid="open-card">
            <Download />
            위로 카드
          </button>
          <a className="btn-soft" href="https://www.threads.net/@oneul_wiro" target="_blank" rel="noreferrer">
            <Threads />
            스레드
          </a>
        </div>

        {posted ? (
          <button type="button" className="posted-note" onClick={onWall} data-testid="posted-open-wall">
            <Heart filled />
            벽에 남았어요. 다른 사람들의 위로를 만나러 갈까요?
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={onPost} disabled={busy} data-testid="post-to-wall">
            <WallIcon />
            <span>{busy ? '벽에 남기는 중…' : '익명으로 벽에 남기기'}</span>
          </button>
        )}

        {!posted && (
          <button type="button" className="btn-quiet" onClick={onFly} data-testid="letter-fly">
            <Plane />
            남기지 않고 하늘로 날려 보내기
          </button>
        )}
      </div>

      <p className="foot-quote" style={{ marginTop: 18 }}>
        이 편지는 오늘의 위로 벽이 마음으로 쓴 글귀예요.
        <br />
        힘든 날엔 언제든 다시 찾아와요.
      </p>
    </div>
  );
}
