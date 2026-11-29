import { useEffect } from 'react';
import { Plane } from './Icons';

export function PlaneOverlay({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 3600);
    return () => window.clearTimeout(id);
  }, [onDone]);

  return (
    <div className="plane-ov" data-testid="plane-overlay" role="status" aria-live="polite">
      <Plane className="plane-svg" strokeWidth={1.3} />
      <div className="plane-msg">
        마음을 하늘로 날려 보냈어요
        <div className="plane-sub">아무 곳에도 남지 않았어요. 이제 조금 가벼워지길 바라요.</div>
      </div>
    </div>
  );
}
