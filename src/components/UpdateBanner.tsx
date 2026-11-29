import type { UpdateInfo } from '../lib/updater';
import { Close, Download, Sparkle } from './Icons';

/**
 * 새 버전 안내 배너.
 * - APK: '바로 업데이트' → APK 주소를 열어 다운로드·설치로 이어진다.
 * - 웹: '지금 적용하기' → 새로고침 한 번으로 배포본을 바로 반영한다.
 */
export function UpdateBanner({
  info,
  onApply,
  onClose,
}: {
  info: UpdateInfo;
  onApply: () => void;
  onClose: () => void;
}) {
  const apk = info.kind === 'apk';
  return (
    <div className={`update-banner${apk ? ' apk' : ' web'}`} role="status" aria-live="polite" data-testid="update-banner">
      <span className="ub-mark" aria-hidden>
        <Sparkle />
      </span>
      <div className="ub-copy">
        <p className="ub-title" data-testid="update-banner-title">
          {apk ? `새로운 버전(v${info.version})이 준비되었어요` : '새로워진 버전이 있어요'}
        </p>
        <p className="ub-sub" data-testid="update-banner-sub">
          {apk
            ? info.releaseNotes || '업데이트하면 더 부드럽게 마음을 남길 수 있어요'
            : '지금 적용하면 새 화면으로 바로 이어져요'}
        </p>
      </div>
      <button type="button" className="ub-close" onClick={onClose} aria-label="업데이트 알림 닫기" data-testid="update-banner-close">
        <Close />
      </button>
      {apk ? (
        <a
          className="ub-go"
          href={info.apkUrl}
          onClick={onApply}
          data-testid="update-banner-apply"
          data-apk-url={info.apkUrl}
        >
          <Download />
          바로 업데이트
        </a>
      ) : (
        <button type="button" className="ub-go" onClick={onApply} data-testid="update-banner-apply">
          지금 적용하기
        </button>
      )}
    </div>
  );
}
