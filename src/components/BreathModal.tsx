import { useEffect, useRef, useState } from 'react';
import { Wind } from './Icons';
import { Modal } from './ui';

const CYCLE = 14; // 4 + 4 + 6
const TOTAL = 60;

function phaseAt(t: number): { name: string; remain: number; scale: number } {
  const pos = t % CYCLE;
  if (pos < 4) {
    return { name: '들이마시기', remain: Math.ceil(4 - pos), scale: 1 + 0.32 * (pos / 4) };
  }
  if (pos < 8) {
    return { name: '잠깐 멈추기', remain: Math.ceil(8 - pos), scale: 1.32 };
  }
  const p = (pos - 8) / 6;
  return { name: '천천히 내쉬기', remain: Math.ceil(CYCLE - pos), scale: 1.32 - 0.48 * p };
}

export function BreathModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);
  const startRef = useRef(Date.now());
  const pausedRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const e = (Date.now() - startRef.current) / 1000 + pausedRef.current;
      setElapsed(e);
      if (e >= TOTAL) {
        setRunning(false);
        onDone();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [running, onDone]);

  const toggle = () => {
    if (running) {
      pausedRef.current = elapsed;
      setRunning(false);
    } else {
      startRef.current = Date.now();
      if (elapsed >= TOTAL) setElapsed(0);
      setRunning(true);
    }
  };

  const phase = phaseAt(elapsed);
  const cycles = Math.floor(elapsed / CYCLE) + 1;
  const finished = elapsed >= TOTAL;

  return (
    <Modal title="1분 숨 고르기" onClose={onClose} testId="breath-modal">
      <div className="breath-stage">
        <div
          className="breath-circle"
          style={{ transform: `scale(${finished ? 1 : phase.scale})`, transitionDuration: '0.25s' }}
          data-testid="breath-circle"
        >
          <div className="breath-inner">
            <div className="breath-phase" data-testid="breath-phase">
              {finished ? '다 했어요' : phase.name}
            </div>
            <div className="breath-sec">{finished ? '수고했어요 🤍' : `${phase.remain}초`}</div>
          </div>
        </div>
        <div className="breath-count">
          {finished ? '1분이 지났어요' : `${Math.min(TOTAL, Math.ceil(elapsed))}초 / 60초 · ${cycles}번째 호흡`}
        </div>
        <p className="breath-note">
          4초 들이마시고, 4초 멈추고, 6초 천천히 내쉬어요.
          <br />
          지금 이 순간만 생각해도 충분해요.
        </p>
        <div style={{ display: 'flex', gap: 10, width: '100%', marginTop: 18 }}>
          <button type="button" className="btn-soft" onClick={toggle} data-testid="breath-toggle">
            <Wind />
            {finished ? '다시 하기' : running ? '잠깐 멈추기' : '이어서 하기'}
          </button>
          <button type="button" className="btn-primary" onClick={onClose} data-testid="breath-close">
            <span>마음 접기</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
