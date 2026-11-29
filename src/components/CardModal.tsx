import { useEffect, useState } from 'react';
import type { Letter } from '../lib/types';
import { renderCard, saveCardImage, type CardRatio } from '../lib/card';
import { Download, Share } from './Icons';
import { Modal } from './ui';

export function CardModal({
  letter,
  dateText,
  onClose,
  notify,
}: {
  letter: Letter;
  dateText: string;
  onClose: () => void;
  notify: (msg: string) => void;
}) {
  const [ratio, setRatio] = useState<CardRatio>('4:5');
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    setDataUrl('');
    setError('');
    renderCard({ letter, content: '', ratio, dateText })
      .then((url) => {
        if (alive) setDataUrl(url);
      })
      .catch(() => {
        if (alive) setError('카드를 만드는 중 문제가 생겼어요. 다시 시도해 주세요.');
      });
    return () => {
      alive = false;
    };
  }, [letter, ratio, dateText]);

  const save = async () => {
    if (!dataUrl || saving) return;
    setSaving(true);
    try {
      const how = await saveCardImage(dataUrl, `oneul-wiro-${ratio.replace(':', 'x')}.png`);
      notify(how === 'shared' ? '공유 창을 열었어요. 사진첩에 저장해 보세요 🤍' : '위로 카드를 저장했어요 🤍');
    } catch {
      notify('저장이 잘 안 됐어요. 이미지를 길게 눌러 저장해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="나만의 위로 카드" onClose={onClose} testId="card-modal">
      <div className="ratio-row" role="group" aria-label="카드 비율">
        {(['4:5', '9:16'] as CardRatio[]).map((r) => (
          <button
            key={r}
            type="button"
            className={`ratio-chip${ratio === r ? ' sel' : ''}`}
            onClick={() => setRatio(r)}
            aria-pressed={ratio === r}
            data-testid={`ratio-${r}`}
          >
            {r === '4:5' ? '정사각 (4:5)' : '스토리 (9:16)'}
          </button>
        ))}
      </div>

      <div className="card-preview" data-testid="card-preview">
        {dataUrl ? (
          <img src={dataUrl} alt="위로 카드 미리보기" data-testid="card-image" />
        ) : error ? (
          <div className="card-loading">{error}</div>
        ) : (
          <div className="card-loading">위로 카드를 그리는 중…</div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
        <button type="button" className="btn-soft" onClick={save} disabled={!dataUrl || saving} data-testid="save-card">
          <Download />
          이미지 저장
        </button>
        <button type="button" className="btn-primary" onClick={save} disabled={!dataUrl || saving} data-testid="share-card">
          <Share />
          <span>공유하기</span>
        </button>
      </div>

      <p className="modal-note">
        1080 × {ratio === '4:5' ? '1350' : '1620'} 고화질 PNG 로 만들어져요. 아래쪽에 <b>@oneul_wiro</b> 표시가 함께 남아
        스레드에서 만난 사람들이 다시 이 벽을 찾아올 수 있어요.
      </p>
    </Modal>
  );
}
