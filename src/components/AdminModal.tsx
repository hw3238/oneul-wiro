import { useState } from 'react';
import { ADMIN_EMAIL } from '../lib/api';
import { Lock } from './Icons';
import { Modal } from './ui';

export function AdminModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (email: string, password: string) => Promise<void>;
}) {
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await onSubmit(email, password);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했어요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="관리자 로그인" onClose={onClose} testId="admin-modal">
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="admin-email">이메일</label>
          <input
            id="admin-email"
            type="email"
            inputMode="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            data-testid="admin-email"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="admin-password">비밀번호</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호를 입력해 주세요"
            data-testid="admin-password"
            required
          />
        </div>
        {error && (
          <div className="form-error" data-testid="admin-error">
            {error}
          </div>
        )}
        <button type="submit" className="btn-primary" disabled={busy || !password} data-testid="admin-submit">
          <Lock />
          <span>{busy ? '확인하는 중…' : '로그인'}</span>
        </button>
        <p className="modal-note">
          관리자로 로그인하면 벽의 글과 댓글을 숨기거나 복구하고, ‘오늘의 위로 벽 🤍’ 이름으로 공식 답글을 남길 수 있어요.
          일반 사용자는 로그인 없이 그대로 이용할 수 있어요.
        </p>
      </form>
    </Modal>
  );
}
