import { useEffect, useRef, useState } from 'react';
import { BGM_LABEL, type BgmMode } from '../lib/audio';
import { BrandMark, ChevronRight, Music } from './Icons';

const MODES: BgmMode[] = ['piano', 'rain', 'fire'];

export function BgmControl({
  on,
  mode,
  onToggle,
  onMode,
}: {
  on: boolean;
  mode: BgmMode;
  onToggle: () => void;
  onMode: (m: BgmMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent | TouchEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
    };
  }, [open]);

  return (
    <div ref={box} style={{ position: 'relative' }}>
      <div className={`bgm-pill${on ? ' on' : ''}`}>
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={on}
          aria-label={on ? '배경음 끄기' : '배경음 켜기'}
          data-testid="bgm-toggle"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Music />
          <span className="bgm-mode-label">{BGM_LABEL[mode]}</span>
          <span className={`state${on ? ' on' : ''}`}>{on ? 'ON' : 'OFF'}</span>
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="배경음 종류 고르기"
          aria-expanded={open}
          data-testid="bgm-open"
          style={{ display: 'grid', placeItems: 'center', marginLeft: -2 }}
        >
          <ChevronRight
            className="chev"
            strokeWidth={1.8}
          />
        </button>
      </div>

      {open && (
        <div className="bgm-pop" role="menu" aria-label="배경음 고르기" data-testid="bgm-pop">
          <div className="bgm-pop-title">
            <span>배경음</span>
            <button type="button" className="bgm-toggle" onClick={onToggle} aria-pressed={on}>
              <span className={`switch${on ? ' on' : ''}`} aria-hidden />
            </button>
          </div>
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              role="menuitemradio"
              aria-checked={mode === m}
              className={`bgm-opt${mode === m ? ' sel' : ''}`}
              onClick={() => {
                onMode(m);
                setOpen(false);
              }}
              data-testid={`bgm-mode-${m}`}
            >
              <span>{BGM_LABEL[m]}</span>
              <span className="dot" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Header({
  bgmOn,
  bgmMode,
  onToggleBgm,
  onMode,
  onBrand,
}: {
  bgmOn: boolean;
  bgmMode: BgmMode;
  onToggleBgm: () => void;
  onMode: (m: BgmMode) => void;
  onBrand: () => void;
}) {
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={onBrand} aria-label="오늘의 위로 벽 홈">
        <span className="brand-mark">
          <BrandMark />
        </span>
        <span className="brand-text">
          <span className="brand-name">오늘의 위로 벽</span>
          <span className="brand-sub">@oneul_wiro</span>
        </span>
      </button>
      <BgmControl on={bgmOn} mode={bgmMode} onToggle={onToggleBgm} onMode={onMode} />
    </header>
  );
}
