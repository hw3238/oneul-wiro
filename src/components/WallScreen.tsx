import { useMemo, useState } from 'react';
import type { Comment, Post } from '../lib/types';
import { MOODS, MOOD_META, type Mood } from '../lib/types';
import { normalizeMood } from '../lib/engine';
import { Heart, Leaf, Threads, WallIcon } from './Icons';
import { MoodIcon } from './ui';

const ROT = ['-1.2deg', '0.8deg', '-0.6deg', '1.1deg', '-0.9deg', '0.5deg'];

export function WallScreen({
  posts,
  comments,
  hearts,
  state,
  admin,
  onOpen,
  onHeart,
  onWrite,
  onRetry,
}: {
  posts: Post[];
  comments: Comment[];
  hearts: Record<string, number>;
  state: 'loading' | 'idle' | 'error';
  admin: boolean;
  onOpen: (post: Post) => void;
  onHeart: (post: Post) => void;
  onWrite: () => void;
  onRetry: () => void;
}) {
  const [filter, setFilter] = useState<'전체' | Mood>('전체');

  const visible = useMemo(() => {
    const list = filter === '전체' ? posts : posts.filter((p) => normalizeMood(p.mood) === filter);
    return list;
  }, [posts, filter]);

  const commentCount = useMemo(() => {
    const map = new Map<string, number>();
    comments.forEach((c) => {
      if (c.is_hidden) return;
      map.set(c.post_id, (map.get(c.post_id) ?? 0) + 1);
    });
    return map;
  }, [comments]);

  return (
    <div className="screen">
      <div className="wall-head">
        <div>
          <h2>오늘의 벽</h2>
          <p>서로의 하루가 머무는 곳이에요</p>
        </div>
        <span className="count" data-testid="wall-count">
          {posts.filter((p) => !p.is_hidden).length}개의 마음
        </span>
      </div>

      <div className="filter-row" role="tablist" aria-label="감정별로 보기">
        <button
          type="button"
          className={`filter-chip${filter === '전체' ? ' sel' : ''}`}
          onClick={() => setFilter('전체')}
          role="tab"
          aria-selected={filter === '전체'}
          data-testid="filter-all"
        >
          전체
        </button>
        {MOODS.map((m) => (
          <button
            key={m}
            type="button"
            className={`filter-chip${filter === m ? ' sel' : ''}`}
            onClick={() => setFilter(m)}
            role="tab"
            aria-selected={filter === m}
            data-testid={`filter-${m}`}
          >
            {m}
          </button>
        ))}
      </div>

      {state === 'loading' && (
        <div className="empty-wall">
          <Leaf />
          <div>벽에 붙은 마음들을 읽고 있어요…</div>
        </div>
      )}

      {state === 'error' && (
        <div className="empty-wall" data-testid="wall-error">
          <Leaf />
          <div>지금은 벽이 잠깐 쉬고 있어요. 인터넷 연결을 확인한 뒤 다시 불러와 주세요.</div>
          <button type="button" className="btn-line" onClick={onRetry} style={{ marginTop: 14 }}>
            다시 불러오기
          </button>
        </div>
      )}

      {state === 'idle' && visible.length === 0 && (
        <div className="empty-wall" data-testid="wall-empty">
          <WallIcon />
          <div>
            아직 벽이 조용해요.
            <br />
            첫 마음을 남겨볼까요?
          </div>
          <button type="button" className="btn-line" onClick={onWrite} style={{ marginTop: 14 }}>
            첫 글 남기기
          </button>
        </div>
      )}

      {state !== 'error' && visible.length > 0 && (
        <div className="note-grid" data-testid="wall-grid">
          {visible.map((p, i) => {
            const mood = normalizeMood(p.mood);
            const meta = MOOD_META[mood];
            const hearted = Boolean(hearts[p.id]);
            const count = commentCount.get(p.id) ?? 0;
            return (
              <button
                key={p.id}
                type="button"
                className={`note${p.is_hidden ? ' hidden-note' : ''}`}
                style={{
                  background: `linear-gradient(168deg, ${meta.note} 0%, ${meta.noteSoft} 100%)`,
                  transform: `rotate(${ROT[i % ROT.length]})`,
                }}
                onClick={() => onOpen(p)}
                data-testid="wall-note"
                aria-label={`${mood} 마음 읽기`}
              >
                {i % 3 === 0 && <span className="tape" aria-hidden />}
                {p.is_hidden && <span className="hidden-badge">숨김됨</span>}
                <div className="note-text">{p.content.length > 160 ? `${p.content.slice(0, 158)}…` : p.content}</div>
                <div className="note-foot">
                  <span className="note-tag">
                    <MoodIcon mood={mood} />
                    {mood}
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    className={`note-heart${hearted ? ' done' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!hearted) onHeart(p);
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && !hearted) {
                        e.stopPropagation();
                        onHeart(p);
                      }
                    }}
                    aria-label={hearted ? `토닥 ${p.hearts}개` : '토닥 눌러주기'}
                    data-testid="note-heart"
                  >
                    <Heart filled={hearted} />
                    {p.hearts.toLocaleString()}
                  </span>
                </div>
                {count > 0 && (
                  <div style={{ marginTop: 6, fontSize: 10, color: 'var(--ink-faint)' }}>토닥토닥 {count}</div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {admin && (
        <div className="admin-banner" style={{ marginTop: 16 }}>
          <WallIcon />
          <span className="grow">관리자 모드로 보고 있어요. 숨김 처리된 글도 함께 보여요.</span>
        </div>
      )}

      <a className="threads-cta" href="https://www.threads.net/@oneul_wiro" target="_blank" rel="noreferrer">
        <span className="tc-icon">
          <Threads />
        </span>
        <span className="tc-body">
          <strong>스레드에서도 위로를 만나요</strong>
          <span>@oneul_wiro · 매일 한 줄의 위로</span>
        </span>
      </a>
    </div>
  );
}
