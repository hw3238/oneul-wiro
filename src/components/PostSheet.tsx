import { useState } from 'react';
import type { Comment, Post } from '../lib/types';
import { MOOD_META, type Mood } from '../lib/types';
import { normalizeMood } from '../lib/engine';
import { Heart, Lock, Send } from './Icons';
import { MoodIcon, Sheet } from './ui';

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  const diff = Math.max(0, Date.now() - t);
  const min = Math.floor(diff / 60000);
  if (min < 1) return '방금 전';
  if (min < 60) return `${min}분 전`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d === 1) return '어제';
  if (d < 7) return `${d}일 전`;
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function PostSheet({
  post,
  comments,
  admin,
  hearted,
  busy,
  onClose,
  onHeart,
  onComment,
  onHidePost,
  onHideComment,
}: {
  post: Post;
  comments: Comment[];
  admin: boolean;
  hearted: boolean;
  busy: boolean;
  onClose: () => void;
  onHeart: () => void;
  onComment: (text: string, adminReply: boolean) => void;
  onHidePost: (hidden: boolean) => void;
  onHideComment: (id: string, hidden: boolean) => void;
}) {
  const [text, setText] = useState('');
  const [adminReply, setAdminReply] = useState(false);
  const mood = normalizeMood(post.mood) as Mood;
  const meta = MOOD_META[mood];
  const ordered = [...comments].sort((a, b) => (a.created_at < b.created_at ? -1 : 1));

  return (
    <Sheet title="벽에 남겨진 마음" onClose={onClose} testId="post-sheet">
      <div className="post-full" style={{ background: `linear-gradient(180deg, ${meta.note}, ${meta.noteSoft})` }}>
        <div className="pf-meta">
          <MoodIcon mood={mood} />
          <span>{mood}</span>
          <span>·</span>
          <span>{timeAgo(post.created_at)}</span>
          {post.is_hidden && <span className="hidden-badge" style={{ position: 'static' }}>숨김됨</span>}
        </div>
        <div className="pf-text">{post.content}</div>
        <div className="pf-actions">
          <button
            type="button"
            className={`heart-btn${hearted ? ' on' : ''}`}
            onClick={onHeart}
            disabled={hearted || busy}
            aria-pressed={hearted}
            data-testid="post-heart"
          >
            <Heart filled={hearted} />
            <span>토닥 {post.hearts.toLocaleString()}</span>
          </button>
          <span style={{ fontSize: 11, color: 'var(--ink-faint)' }}>댓글 {ordered.filter((c) => !c.is_hidden || admin).length}</span>
        </div>
      </div>

      {admin && (
        <div className="admin-tools" data-testid="admin-post-tools">
          <span className="label">관리자 · 이 글 관리</span>
          <button
            type="button"
            className={`tool-btn${post.is_hidden ? '' : ' danger'}`}
            onClick={() => onHidePost(!post.is_hidden)}
            data-testid="toggle-post-hidden"
          >
            {post.is_hidden ? '숨김 해제하기' : '숨김 처리하기'}
          </button>
        </div>
      )}

      <div className="comment-list" data-testid="comment-list">
        {ordered.length === 0 && (
          <div className="comment-empty" data-testid="comment-empty">
            아직 토닥토닥이 없어요. 첫 마음을 건네볼까요?
          </div>
        )}
        {ordered.map((c) => (
          <div
            key={c.id}
            className={`comment${c.is_admin_reply ? ' admin' : ''}${c.is_hidden ? ' hidden-comment' : ''}`}
            data-testid="comment-item"
          >
            <div className="c-head">
              {c.is_admin_reply ? <span className="badge">오늘의 위로 벽 🤍</span> : <span>{c.author_label || '따뜻한 이웃'}</span>}
              <span>{timeAgo(c.created_at)}</span>
              {c.is_hidden && <span>· 숨김됨</span>}
              {admin && (
                <button
                  type="button"
                  onClick={() => onHideComment(c.id, !c.is_hidden)}
                  style={{ marginLeft: 'auto', fontSize: 10, color: '#8a6a54', textDecoration: 'underline' }}
                  data-testid="toggle-comment-hidden"
                >
                  {c.is_hidden ? '숨김 해제' : '숨김'}
                </button>
              )}
            </div>
            <div>{c.content}</div>
          </div>
        ))}
      </div>

      <form
        className="comment-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || busy) return;
          onComment(text.trim(), adminReply);
          setText('');
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 400))}
          placeholder={adminReply ? '공식 답글을 남겨보세요' : '토닥토닥, 짧은 위로를 남겨보세요'}
          aria-label="응원 댓글"
          data-testid="comment-input"
        />
        <button type="submit" disabled={!text.trim() || busy} aria-label="댓글 남기기" data-testid="comment-send">
          <Send />
        </button>
      </form>

      {admin && (
        <button
          type="button"
          className="btn-line"
          onClick={() => setAdminReply((v) => !v)}
          aria-pressed={adminReply}
          style={{ marginTop: 10, width: '100%' }}
          data-testid="admin-reply-toggle"
        >
          <Lock />
          {adminReply ? '공식 답글로 남기는 중 (오늘의 위로 벽 🤍)' : '관리자 공식 답글로 남기기'}
        </button>
      )}
    </Sheet>
  );
}
