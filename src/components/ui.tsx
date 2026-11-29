import { useEffect, type ReactNode } from 'react';
import { MOOD_META, type Mood } from '../lib/types';
import { Cloud, Close, Cup, Fog, Leaf, Moon, Sun } from './Icons';

const MOOD_ICONS = { leaf: Leaf, cloud: Cloud, fog: Fog, cup: Cup, moon: Moon, sun: Sun };

export function MoodIcon({ mood, className }: { mood: Mood; className?: string }) {
  const meta = MOOD_META[mood] ?? MOOD_META['그냥'];
  const Icon = MOOD_ICONS[meta.icon];
  return <Icon className={className} />;
}

export function Overlay({
  children,
  onClose,
  center = false,
  testId,
}: {
  children: ReactNode;
  onClose: () => void;
  center?: boolean;
  testId?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className={`ov${center ? ' center' : ''}`} role="presentation" onClick={onClose} data-testid={testId}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
        {children}
      </div>
    </div>
  );
}

export function Sheet({
  title,
  onClose,
  children,
  testId,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <Overlay onClose={onClose} testId={testId ? `${testId}-overlay` : undefined}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} data-testid={testId}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <span className="sheet-title">{title}</span>
          <button className="close-x" onClick={onClose} aria-label="닫기" data-testid="close-sheet">
            <Close />
          </button>
        </div>
        {children}
      </div>
    </Overlay>
  );
}

export function Modal({
  title,
  onClose,
  children,
  testId,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <Overlay onClose={onClose} center testId={testId ? `${testId}-overlay` : undefined}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={title} data-testid={testId}>
        <div className="sheet-head">
          <span className="sheet-title">{title}</span>
          <button className="close-x" onClick={onClose} aria-label="닫기" data-testid="close-modal">
            <Close />
          </button>
        </div>
        {children}
      </div>
    </Overlay>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="toast" role="status" aria-live="polite" data-testid="toast">
      {message}
    </div>
  );
}
